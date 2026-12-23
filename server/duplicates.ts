/**
 * When two songs are the same: the hard check by the recording they were downloaded from,
 * the soft check by artist and title once those are known. Pure; the index and the
 * pipeline ask it.
 */
import { parseLinks } from "./links";
import { normalize, titleKey } from "./match";

/** A recording's identity: its YouTube video id, or for anything else (SoundCloud) its URL. */
export function audioKey(url: string): string {
  const [link] = parseLinks(url);
  return link?.source === "youtube" ? link.videoId : url.trim();
}

// "Ida feat. Paul", "Ida ft. Paul": the featured artist is not who the song is by.
// "Ida, Paul" or "Ida & Paul" stay as they are: two main artists may be another recording.
const ARTIST_FEATURING = /\s+(?:feat|ft|featuring)\b\.?.*$/i;

/**
 * Artist and title with case, spacing, punctuation and featured artists ignored, or null
 * when either is empty after that (such a song is never called a duplicate).
 */
export function songKey(song: { artist: string; title: string }): string | null {
  const artist = normalize(song.artist.replace(ARTIST_FEATURING, ""));
  const title = titleKey(song.title);
  return artist && title ? `${artist}\n${title}` : null;
}

/** For every song, the other songs that look like the same one, in list order. */
export function similarSongs(songs: { videoId: string; artist: string; title: string }[]): Map<string, string[]> {
  const byKey = new Map<string, string[]>();
  const keys = songs.map((song) => songKey(song));
  songs.forEach((song, i) => {
    const key = keys[i];
    if (key) byKey.set(key, [...(byKey.get(key) ?? []), song.videoId]);
  });
  return new Map(
    songs.map((song, i) => {
      const key = keys[i];
      return [song.videoId, key ? byKey.get(key)!.filter((id) => id !== song.videoId) : []];
    }),
  );
}
