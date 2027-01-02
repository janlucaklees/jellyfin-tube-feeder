# Jellyfin Tube Feeder

- First thing in a fresh clone or worktree: `mise trust && mise run init`.
- `mise tasks` lists the commands. Before a commit: `mise run check`.
- `README.md`: what the app does and how its code is laid out. `docs/superpowers/`: designs and plans.
- `docs/deviations.md`: where this project differs from the standard, and why.
- There is no database: every MP3's own tags are its record. Never change how they are
  written without a way for the songs already in the library.
- `deploy/storagebaby/` is what runs in production: StorageBaby reads it from `master` on every
  deploy tick, so a change there ships with the merge. The image in it is pinned by hand.
