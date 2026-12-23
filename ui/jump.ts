/** Scrolls a song's card into view and makes it blink once, so it is clear which one is meant. */
export const songAnchor = (videoId: string) => `song-${videoId}`;

export function jumpToSong(videoId: string): void {
  const card = document.getElementById(songAnchor(videoId));
  if (!card) return;
  card.scrollIntoView({ behavior: "smooth", block: "center" });
  card.classList.remove("flash");
  // Restarts the animation when the same card is jumped to twice.
  void card.offsetWidth;
  card.classList.add("flash");
}
