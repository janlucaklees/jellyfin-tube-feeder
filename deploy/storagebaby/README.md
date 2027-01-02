# Jellyfin Tube Feeder on StorageBaby

What runs: one pod, `tubefeeder`, at `tubefeeder.<host domain>` (home network only).

| Container           | Image                                       | Listens                                                |
| ------------------- | ------------------------------------------- | ------------------------------------------------------ |
| `tubefeeder-app`    | `ghcr.io/janlucaklees/jellyfin-tube-feeder` | 3000 — the pod's `container_port`                      |
| `tubefeeder-ollama` | `docker.io/ollama/ollama`                   | 127.0.0.1:11434, pod-internal, idle: only the way back |

- **Secrets:** `jellyfin_api_key` — a Jellyfin API key (Dashboard → API Keys). The app
  reports every new, edited or deleted song to `https://jellyfin.<host domain>` as a path
  under `config.jellyfin_library_path`, so Jellyfin shows it within seconds. Jellyfin's own
  folder watcher skips a library folder that was empty when Jellyfin started, which is how
  the first songs went unseen. The image is public.
- **AI:** the host's shared Ollama, `https://ai.home.klees.io` (StorageBaby's `ai` service).
  The key comes from the host's set `ai-keys` through `host_secrets`. Requests wait there
  while another service is being answered, for up to ten minutes; after that a song gets
  fallback tags flagged for checking. To go back to the pod's own Ollama, set
  `config.ollama_url` to `http://127.0.0.1:11434`.
- **Volumes:** `ollama` (pool) — the models of the pod's own Ollama.
- **Binds:** `/pool/shared/media/Music/Children` → `/music`, read-write, `owner: 0`. The app
  runs as root inside the container, which is `svc-tubefeeder` on the host; the role hands
  the folder to it once. Jellyfin reads it through the media tree's other-read bits, like
  everything else in `/pool/shared/media`.
- **Backup:** none. The songs are in the media tree, and the app's state is the MP3 tags.
- **Updates:** both images are pinned in their units to a version and a digest, and only a
  change there updates them; the digest decides, the version beside it is only a label. CI
  builds a fresh app image every week, because yt-dlp has to keep up with YouTube.
- **Memory:** the model is held by the `ai` service. The pod's own Ollama uses next to
  nothing while nobody asks it.
