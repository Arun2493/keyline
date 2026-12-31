import { settings } from './settings';

/** Wikimedia asks every program to say who runs it. The page it names has our contact. */
const headers = { 'User-Agent': `${settings.app}Newsroom/1.0 (${settings.site}/support.html)` };
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** It also asks programs to go easy: one question at a time, about seven a second, and a break when it says so. */
let next = 0;
export async function polite(url: string): Promise<Response> {
  for (let tries = 0; ; tries++) {
    const start = Math.max(Date.now(), next);
    next = start + settings.wikiGap;
    if (start > Date.now()) await pause(start - Date.now());
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
    if ((res.status !== 429 && res.status !== 503) || tries >= 3) return res;
    const wait = Number(res.headers.get('retry-after') ?? NaN);
    next = Math.max(next, Date.now() + Math.min(20, Number.isFinite(wait) ? wait : 3 * (tries + 1)) * 1000);
  }
}

export async function wikimedia(base: string, params: Record<string, string>): Promise<any> {
  const res = await polite(`${base}?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...params })}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
export const chunks = <T>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
