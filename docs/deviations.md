# Deviations from the standard

**R4 Services in Docker.**
Instead: the published image runs as container root, and so does the pod's Ollama.
Locally every container runs as you.
Reason: on StorageBaby, rootless Podman maps container root to the unprivileged service user,
which owns the music folder in the media tree (`owner: 0` in
`deploy/storagebaby/service.yml`). Another user in the image would mean handing the library
over to a new owner on the server.
Ends: when the deployment hands the music folder and the models to a non-root user in the
container.
Approved: open

**R9 Tests in Docker.**
Instead: the tests run in Docker against the real ffmpeg, but Ollama, YouTube (yt-dlp),
Spotify and Jellyfin are stand-ins inside the tests.
Reason: YouTube, Spotify and Jellyfin are services on the internet or the home server, with
no container that answers like them; a real Ollama needs a 7 GB model per test run.
`mise run bench` runs the real fetch and the real model by hand.
Ends: permanent
Approved: open
