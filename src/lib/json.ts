/** One of our own files from the newsroom. */
export async function getJson(url: string, ms = 15000, most = 6e6): Promise<unknown> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.length > most) throw new Error('Too big');
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}
