# Jellyfin Tube Feeder

Paste a YouTube or Spotify song link into a web page (it starts by itself); get properly tagged MP3s in
the Jellyfin music library. A local AI model (Ollama) works out artist, title, album and year from the video
info, the thumbnail cropped square becomes the cover. Every song stays editable from the
same page: change a tag and the file is retagged and moved to match.

Made for one-off uploads (kids' songs, small artists) that no music database knows.

**Spotify songs** are tagged from Spotify (artist, title, Spotify's album, year, cover), no AI.
The audio never comes from Spotify (its streams are DRM-protected): the app searches YouTube
Music's songs, then SoundCloud, and takes only an exact match: same title (case, punctuation
and "feat." parts ignored), Spotify's first artist, length within 3 s. No exact match, the job
fails and lists what it found, so a YouTube link can be pasted by hand. The details come from
the public song page's link-preview tags (Open Graph, `music:*`), no Spotify account or API key;
if Spotify drops one of them, the page's text goes to the AI instead. Single songs only, no
albums or playlists. Several artists become one tag, joined with ", ". A Spotify song has no
"ask the AI again" box: its tags are Spotify's, edited by hand.

## How it works

```
server/
  main.ts       wires everything, starts the server, makes Ollama pull the model
  web.ts        JSON API, server-sent events, the built UI
  pipeline.ts   one job at a time: fetch info → AI tags (or Spotify's) → download → write MP3 → place
  links.ts      which YouTube videos and Spotify songs a pasted text names (shared with the page)
  youtube.ts    yt-dlp: video info, audio + thumbnail
  spotify.ts    a Spotify song's details from its public page, the AI as fallback
  search.ts     yt-dlp: YouTube Music / SoundCloud search for a Spotify song's audio
  match.ts      when a found recording is exactly the Spotify song
  duplicates.ts when two songs are the same: same recording, or same artist and title
  tagger.ts     Ollama prompt + the code-side rules that keep junk out of the tags
  ollama.ts     one schema-constrained Ollama call
  mp3.ts        ffmpeg/ffprobe: write and read tags, cover, the app's own TXXX fields
  library.ts    Artist/Album/Artist - Title.mp3, safe names, moves, pruning
  songs.ts      in-memory index of the library, built by scanning it at start
  jellyfin.ts   reports changed songs to Jellyfin
ui/             SolidJS 2 page
bench/          model benchmark on real videos
deploy/storagebaby/   the StorageBaby service contract
```

**There is no database.** Each MP3 is its own record: besides the usual tags it carries
`TUBEFEEDER_VIDEO_ID` (for a Spotify song: its track id), `TUBEFEEDER_SOURCE_URL`, `TUBEFEEDER_ADDED`,
`TUBEFEEDER_FALLBACKS` and, for a Spotify song, `TUBEFEEDER_AUDIO_URL` (the recording it was
downloaded from) as ID3 TXXX frames. The song list is a scan of the library folder,
so copying the folder restores everything. Jobs in progress live in memory and are gone
after a restart. Only MP3s carrying `TUBEFEEDER_VIDEO_ID` are listed or touched.

**Duplicates** (`server/duplicates.ts`): a pasted song already in the library (same video,
same Spotify track, or a video that a Spotify song was downloaded from) gets no job; the page
says so and jumps to the song. A Spotify song whose found recording is already there stops
before downloading. Songs with the same artist and title (case, punctuation and "feat." parts
ignored) are both kept, but their cards warn and link to each other.

**Tag rules** (`server/tagger.ts`): the AI proposes; empty or placeholder answers
("Unknown", "N/A") fall back to YouTube's own music fields, then the channel name and raw
video title, and are flagged on the card for checking. The album is the song title unless
the video names a real album or a hint says otherwise.

## Local development

Everything runs in Docker through [mise](https://mise.jdx.dev), each checkout under its own
address through the machine's Traefik:

```sh
mise trust && mise run init   # commit hooks, node_modules (installed inside the container)
mise run start      # app and Ollama, prints http://<branch>.jellyfin-tube-feeder.localhost; songs land in ./music
mise run dev        # the same, with the UI reloading on every change
mise run check      # format, lint, type-check, licences, UI bundle
mise run test:smoke # the short test set; test:regression runs every test
mise run logs
mise run stop
```

`mise tasks` lists everything else. The first start makes the Ollama container download the
model (~7 GB) into `./.ollama`.

## Benchmark: is a model good enough?

```sh
mise run bench                     # the default model
mise run bench qwen3:4b            # any other Ollama model (pulled if missing)
mise run bench gemma4:e2b --download   # also time download + MP3 writing
```

Runs the videos in `bench/cases.json` through the real fetch + AI tagging and checks
artist and title against the expected answers. Add cases there whenever a song comes out
wrong. `gemma4:e2b` (default): 8/8, about 4 s per song on a laptop CPU.

## Configuration

| Env                     | Default                  |                                                                      |
| ----------------------- | ------------------------ | -------------------------------------------------------------------- |
| `LIBRARY_DIR`           | `/music`                 | where songs are written                                              |
| `OLLAMA_URL`            | `http://127.0.0.1:11434` |                                                                      |
| `OLLAMA_API_KEY`        | —                        | sent as a bearer token, for an Ollama shared behind a key check      |
| `MODEL`                 | `gemma4:e2b`             | any Ollama model with structured output                              |
| `PORT`                  | `3000`                   |                                                                      |
| `JELLYFIN_URL`          | —                        | e.g. `https://jellyfin.home.klees.io`                                |
| `JELLYFIN_API_KEY`      | —                        | without it, Jellyfin is not told about changes                       |
| `JELLYFIN_LIBRARY_PATH` | —                        | the library folder as Jellyfin sees it, e.g. `/media/Music/Children` |

With the three Jellyfin settings, every new, edited or deleted song is reported to
Jellyfin (`POST /Library/Media/Updated`), so it shows up within seconds. Jellyfin's own
folder watcher skips a library folder that was empty when Jellyfin started.

## Deployment

`deploy/storagebaby/` is the StorageBaby contract: a pod with the app at
`tubefeeder.home.klees.io`, writing to `/pool/shared/media/Music/Children`. It asks the host's
shared model at `ai.home.klees.io`; its own Ollama in the pod is the way back. A merge to
`master` runs the checks and every test (`.github/workflows/master.yml`), then moves the
branch `stable` there and publishes `ghcr.io/janlucaklees/jellyfin-tube-feeder` from it
(`image.yml`), and again every week from `stable`, so yt-dlp stays current. Each release adds
an image with its version as the tag (`1.2.3`), which no later build replaces. StorageBaby
runs the image pinned in `deploy/storagebaby/quadlet/`.

## License

Free for noncommercial use under the PolyForm Noncommercial License 1.0.0. For commercial
use, a separate licence is available on request: <email@janlucaklees.de>.
