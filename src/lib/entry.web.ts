/** A friend's link to the map game: "app/?play". */
export function sharedGame(): boolean {
  if (new URLSearchParams(window.location.search).get('play') === null) return false;
  window.history.replaceState(null, '', window.location.pathname);
  return true;
}
/** The story that a shared link asks for: "app/?s=" and its id. After that the address is clean again, so a new start opens the news. */
export function sharedStory(): string | undefined {
  const id = new URLSearchParams(window.location.search).get('s');
  if (id === null) return undefined;
  window.history.replaceState(null, '', window.location.pathname);
  return /^[a-z0-9]{4,40}$/i.test(id) ? id : undefined;
}
