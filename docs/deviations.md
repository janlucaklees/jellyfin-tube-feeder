# Deviations from the standard

**R4 Services in Docker.**
Instead: the published image runs as container root, and so does the pod's Ollama.
Locally every container runs as you.
Reason: on StorageBaby, rootless Podman maps container root to the unprivileged service user,
which owns the music folder in the media tree (`owner: 0` in
`deploy/storagebaby/service.yml`). Another user in the image would mean handing the library
over to a new owner on the server.
Ends: with JLK's decision that every container on his server runs as a normal user inside
the container; it is carried out separately, for this project too.
Approved: open

**R9 Tests in Docker.**
Instead: the tests run in Docker against the real ffmpeg, but Ollama, YouTube (yt-dlp),
Spotify and Jellyfin are stand-ins inside the tests.
Reason: a real AI model answers differently each time and would make the tests flaky.
YouTube and Spotify are services on the internet with no container that answers like them.
`mise run bench` runs the real YouTube fetch and the real model by hand. Jellyfin does have
a container; it is to-do T-001.
Ends: permanent for Ollama, YouTube and Spotify; for Jellyfin with T-001.
Approved: 2026-12-31
