---
created: 2026-12-31
from: 'set-up standard rollout, PR #6 (D24)'
---

# Test the Jellyfin report against a real Jellyfin container

What: replace the stand-in HTTP server in `server/jellyfin.test.ts` with the official Jellyfin image in the test stack (`compose.test.yml`), set up by script with an API key and a music library, so the report of changed songs (`POST /Library/Media/Updated`) is checked against the real thing.
Why: JLK's decision on D24, 2026-12-31; Jellyfin has a container, unlike YouTube and Spotify. A real AI model stays out of the tests: it makes them flaky.
Where: `server/jellyfin.ts`, `server/jellyfin.test.ts`, `compose.test.yml`, the R9 entry in `docs/deviations.md`.
