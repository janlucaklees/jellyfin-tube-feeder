/**
 * The orchestrator: turns pasted links into jobs and runs them one at a time,
 * a YouTube link through youtube → tagger → mp3 → library, a Spotify link through
 * spotify → search → mp3 → library. Jobs live in memory only; a restart forgets
 * them, the finished songs are on disk.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PathTags } from "./library";
import type { SongRecord } from "./mp3";
import type { Resolved } from "./tagger";
import { audioKey } from "./duplicates";
import { parseLinks, type Source } from "./links";
import type { Wanted } from "./match";
import type { SpotifyTrack } from "./spotify";
import type { VideoInfo } from "./youtube";

export type JobState = "queued" | "fetching" | "tagging" | "matching" | "downloading" | "writing" | "done" | "duplicate" | "failed";

export interface Job {
  id: string;
  url: string;
  /** The YouTube video id or Spotify track id. */
  videoId: string;
  source: Source;
  state: JobState;
  /** The video's title, once known. */
  title?: string;
  error?: string;
  /** Where the finished song landed. */
  songFile?: string;
  /** For a duplicate: the id of the song in the library it already is. */
  duplicateOf?: string;
}

export interface Enqueued {
  /** The jobs created or re-queued. */
  jobs: Job[];
  /** Ids of the songs in the library that pasted links already are; those got no job. */
  existing: string[];
}

export type PipelineEvent = { type: "job"; job: Job } | { type: "job-removed"; id: string } | { type: "song"; file: string };

export interface PipelineDeps {
  libraryDir: string;
  fetchInfo(url: string): Promise<VideoInfo>;
  resolveTags(info: VideoInfo): Promise<Resolved>;
  download(url: string, dir: string, opts?: { thumbnail?: boolean }): Promise<{ audio: string; cover: string | null }>;
  fetchTrack(id: string): Promise<SpotifyTrack>;
  /** The URL of a recording that exactly matches the Spotify song; throws when there is none. */
  findAudio(wanted: Wanted): Promise<string>;
  downloadCover(url: string | undefined, dir: string): Promise<string | null>;
  writeMp3(audio: string, cover: string | null, record: SongRecord, target: string): Promise<void>;
  place(libraryDir: string, file: string, tags: PathTags): Promise<string>;
  /**
   * The id of the song in the library that this video or Spotify track already is
   * (its own id, or the recording a Spotify song was downloaded from), if any.
   */
  findSong(id: string): string | undefined;
  now?(): string;
}

const ACTIVE: JobState[] = ["queued", "fetching", "tagging", "matching", "downloading", "writing"];

/** Thrown when a job turns out to be a song the library already has. */
class Duplicate extends Error {
  constructor(readonly songId: string) {
    super("already in the library");
  }
}

export function createPipeline(deps: PipelineDeps) {
  const jobs: Job[] = [];
  const listeners = new Set<(event: PipelineEvent) => void>();
  let running: Promise<void> | null = null;

  // A listener is an open page's stream; one that throws (closed tab) must not stop the queue.
  const emit = (event: PipelineEvent) =>
    listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (error) {
        console.error("A pipeline listener failed:", error);
      }
    });
  const update = (job: Job, patch: Partial<Job>) => {
    Object.assign(job, patch);
    emit({ type: "job", job });
  };

  async function run(job: Job): Promise<void> {
    let work: string | undefined;
    try {
      const existing = deps.findSong(job.videoId);
      if (existing) return update(job, { state: "duplicate", duplicateOf: existing });
      work = await mkdtemp(join(tmpdir(), "tubefeeder-"));
      update(job, { state: "fetching", error: undefined });
      const { tags, fallbacks, media, audioUrl } = job.source === "spotify" ? await fromSpotify(job, work) : await fromYoutube(job, work);
      update(job, { state: "writing" });
      const record: SongRecord = {
        ...tags,
        videoId: job.videoId,
        sourceUrl: job.url,
        ...(audioUrl ? { audioUrl } : {}),
        added: deps.now?.() ?? new Date().toISOString(),
        fallbacks,
      };
      const tagged = join(work, "song.mp3");
      await deps.writeMp3(media.audio, media.cover, record, tagged);
      const file = await deps.place(deps.libraryDir, tagged, tags);
      emit({ type: "song", file });
      update(job, { state: "done", songFile: file });
    } catch (error) {
      if (error instanceof Duplicate) return update(job, { state: "duplicate", duplicateOf: error.songId });
      const err = error as { stderr?: Buffer; message: string };
      update(job, { state: "failed", error: err.stderr?.toString().trim() || err.message });
    } finally {
      if (work) await rm(work, { recursive: true, force: true }).catch(() => {});
    }
  }

  type Prepared = Resolved & { media: { audio: string; cover: string | null }; audioUrl?: string };

  async function fromYoutube(job: Job, work: string): Promise<Prepared> {
    const info = await deps.fetchInfo(job.url);
    update(job, { state: "tagging", title: info.title });
    const resolved = await deps.resolveTags(info);
    update(job, { state: "downloading" });
    return { ...resolved, media: await deps.download(job.url, work) };
  }

  // Spotify knows the tags; only the audio has to come from somewhere else.
  async function fromSpotify(job: Job, work: string): Promise<Prepared> {
    const track = await deps.fetchTrack(job.videoId);
    update(job, { state: "matching", title: `${track.artist} – ${track.title}` });
    const audioUrl = await deps.findAudio(track);
    // Another link may have brought the same recording in already.
    const existing = deps.findSong(audioKey(audioUrl));
    if (existing) throw new Duplicate(existing);
    update(job, { state: "downloading" });
    const { audio } = await deps.download(audioUrl, work, { thumbnail: false });
    const cover = await deps.downloadCover(track.coverUrl, work);
    const { artist, title, album, year } = track;
    return { tags: { artist, title, album, ...(year ? { year } : {}) }, fallbacks: [], media: { audio, cover }, audioUrl };
  }

  function kick(): void {
    // With nothing queued the loop below would finish before `running` is even set,
    // leaving a promise there that nothing clears.
    if (running || !next()) return;
    running = (async () => {
      try {
        for (let job = next(); job; job = next()) await run(job);
      } finally {
        running = null;
      }
    })();
  }

  const next = () => jobs.find((job) => job.state === "queued");

  return {
    /**
     * Queues every new video linked in `text`. A link to a song the library already has
     * gets no job: its song is named in `existing` instead.
     */
    enqueue(text: string): Enqueued {
      const queued: Job[] = [];
      const known: string[] = [];
      for (const { videoId, url, source } of parseLinks(text)) {
        const song = deps.findSong(videoId);
        if (song) {
          if (!known.includes(song)) known.push(song);
          continue;
        }
        const existing = jobs.find((job) => job.videoId === videoId);
        // A job still at work is left alone; a finished one runs again (its song was deleted).
        if (existing && ACTIVE.includes(existing.state)) continue;
        const job = existing ?? { id: crypto.randomUUID(), url, videoId, source, state: "queued" as JobState };
        if (!existing) jobs.push(job);
        update(job, { state: "queued", error: undefined, duplicateOf: undefined });
        queued.push(job);
      }
      kick();
      return { jobs: queued, existing: known };
    },

    retry(id: string): void {
      const job = jobs.find((j) => j.id === id);
      if (job?.state !== "failed") return;
      update(job, { state: "queued", error: undefined });
      kick();
    },

    /** Removes a job that is no longer running. */
    dismiss(id: string): void {
      const index = jobs.findIndex((j) => j.id === id);
      if (index < 0 || ACTIVE.includes(jobs[index]!.state)) return;
      jobs.splice(index, 1);
      emit({ type: "job-removed", id });
    },

    jobs: (): Job[] => jobs.map((job) => ({ ...job })),

    on(listener: (event: PipelineEvent) => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Resolves once no job is queued or running. */
    async idle(): Promise<void> {
      while (running) await running;
    },
  };
}

export type Pipeline = ReturnType<typeof createPipeline>;
