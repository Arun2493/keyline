const key = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const DAY = 864e5;
/** Noon, so that a change of the clock does not skip a day. */
const noon = (t: number) => { const d = new Date(t); d.setHours(12, 0, 0, 0); return d.getTime(); };
export const withToday = (days: string[], at: number): string[] => { const k = key(at); return days[days.length - 1] === k ? days : [...days.filter((x) => x !== k), k]; };
/** The days on which the app was open, and those on which something was read, also from before the app kept the days. */
export const daysWith = (days: string[], read: number[]): string[] => [...new Set([...days, ...read.map(key)])];
/** How many days in a row, up to today. */
export function inARow(days: string[], at: number): number {
  const has = new Set(days);
  let n = 0;
  while (has.has(key(noon(at) - n * DAY))) n++;
  return n;
}
/** The last seven days, today at the end: was the app open? */
export const lastWeek = (days: string[], at: number): { at: number; on: boolean }[] => { const has = new Set(days); return [6, 5, 4, 3, 2, 1, 0].map((n) => { const t = noon(at) - n * DAY; return { at: t, on: has.has(key(t)) }; }); };
