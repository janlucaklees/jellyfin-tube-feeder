# Duplicate detection — design (short)

## Intent

JLK does not want the same song twice in the library. Two cases: the very same recording
pasted again (also by another route: a Spotify link whose audio is a YouTube video already
there), and the same song uploaded to YouTube several times under different video ids.

## Goals / non-goals

- Goal (hard check): a link to a recording already in the library adds nothing and does
  nothing further; the page says "you already have this song" and jumps to it.
- Goal (soft check): once artist and title are known, a song with the same artist and title
  as another one is still added, but its card warns "looks like a duplicate" and links to the
  other song, so JLK can compare and delete one.
- Non-goal: deciding on its own which of two look-alikes to delete.
- Anti-goal: false alarms. The soft check is conservative.

## Design

1. **Recording identity.** A YouTube song is its video id. A Spotify song is its track id and,
   new, the recording it was downloaded from: `TUBEFEEDER_AUDIO_URL` in the MP3. That
   recording is known by its YouTube video id, or by its URL when it came from SoundCloud.
   Spotify songs added before this change have no such field; they are matched by track id
   only (no backfill: the match is not recorded anywhere).
2. **Hard check, three places.** When links are pasted, a link whose id is a song's id or a
   Spotify song's recording gets no job; the API answers with that song's id. When a queued
   job starts, the same check again (the song may have arrived meanwhile). For a Spotify link,
   once its recording is found and before it is downloaded: the job ends as "duplicate" and
   names the song it already is.
3. **Soft check, derived.** Not stored: computed from the library whenever the song list is
   served, so it disappears when a tag is edited or one of the songs is deleted. Two songs
   look alike when artist and title match after ignoring case, accents' encoding, spacing,
   punctuation and featured artists ("(feat. X)" in the title, "feat./ft. X" in the artist).
   Both songs point at each other. A song whose artist or title is empty after cleaning never
   matches.

## Calls left to the builder (made)

- "Ida" and "Ida, Paul" do not match: a second main artist may be another recording.
- "(Live)", "(Remix)", "Teil 2" are part of the title and do not match the plain title.
- The note "you already have this song" sits under the input (the page's status line) with
  one button per song to jump to; a job that turns out to be a duplicate later shows
  "Hast du schon" with a "Zum Lied" button.
