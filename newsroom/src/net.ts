import { webLink } from '../../src/lib/address';

/** The body of an answer, up to a limit. A site that sends without end is cut off long before it can fill the memory. */
export async function bodyOf(res: Response, most: number): Promise<Buffer> {
  const stop = async () => { await res.body?.cancel().catch(() => {}); throw new Error('Too big'); };
  if (Number(res.headers.get('content-length') ?? 0) > most) return stop();
  const reader = res.body?.getReader(), parts: Uint8Array[] = [];
  for (let n = 0; reader;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    // Counted after unpacking, so a tiny file that unpacks into a giant one is cut off as well.
    if (n > most) { await reader.cancel().catch(() => {}); throw new Error('Too big'); }
    parts.push(value);
  }
  return Buffer.concat(parts);
}

/**
 * Reads a public page. Every step of a redirect is looked at: it may not lead into a private network, and it may not go from a
 * protected connection back to an open one, where somebody on the way could change the news.
 */
export async function getPublic(url: string, init: RequestInit = {}): Promise<Response> {
  let to = url;
  for (let step = 0; step < 7; step++) {
    if (!webLink(to)) throw new Error('Not a public address');
    const res = await fetch(to, { ...init, redirect: 'manual' });
    const next = res.status >= 301 && res.status <= 308 && res.status !== 304 ? res.headers.get('location') : null;
    if (!next) return res;
    await res.body?.cancel().catch(() => {});
    const goal = new URL(next, to).href;
    to = /^https:/i.test(to) ? goal.replace(/^http:/i, 'https:') : goal;
  }
  throw new Error('Too many redirects');
}

/** Text from other sites, before it goes into the public log. GitHub reads "::" at the start of a line and "##[" anywhere as an order. */
export const calm = (t: string) => t.replace(/\s+/g, ' ').replace(/##\[/g, '# [').replace(/^\s*::/, ': :');
