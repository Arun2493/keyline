/** The story that a shared link asks for: "app/?s=" and its id. After that the address is clean again, so a new start opens the news. */
export function sharedStory(): string | undefined {
  const id = new URLSearchParams(window.location.search).get('s');
  if (id === null) return undefined;
  window.history.replaceState(null, '', window.location.pathname);
  return /^[a-z0-9]{4,40}$/i.test(id) ? id : undefined;
}
