/** The start page names the app file with a mark made from what is in it. Another mark there means that there is a newer app. */
const markIn = (page: string) => /app\.js\?v=([0-9a-f]+)/.exec(page)?.[1];

/** A page that stays open for days would stay the same app for days. Who comes back to it gets the newest one. */
export async function newest(): Promise<void> {
  try {
    const mine = markIn([...document.scripts].map((x) => x.src).join(' '));
    if (!mine) return;
    const r = await fetch('./', { cache: 'no-cache' }), now = r.ok ? markIn(await r.text()) : undefined;
    if (now && now !== mine && document.visibilityState === 'visible') window.location.reload();
  } catch { /* Without internet the app stays as it is. */ }
}
