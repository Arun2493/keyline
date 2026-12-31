import { PREVIEW } from '../config';

let fixed = 0;
/** The preview shows one edition, so its clock stands still. */
export const setPreviewClock = (iso: string) => { if (PREVIEW) fixed = Date.parse(iso) + 4 * 60000; };
export const now = () => fixed || Date.now();

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekday = (t: number) => DAYS[new Date(t).getDay()];
export const dayMonth = (t: number) => `${new Date(t).getDate()} ${MONTHS[new Date(t).getMonth()]}`;
/** "24 to 30 December", the last seven days. */
export const lastWeek = () => { const a = new Date(now() - 6 * 864e5), b = new Date(now()); return `${a.getMonth() === b.getMonth() ? a.getDate() : dayMonth(a.getTime())} to ${dayMonth(b.getTime())}`; };
export const shortDay = (t: number) => `${DAYS[new Date(t).getDay()].slice(0, 3)} ${new Date(t).getDate()}`;

export function ago(iso: string | undefined): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(t)) return '';
  const min = Math.max(0, Math.round((now() - t) / 60000));
  if (min < 2) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d} days ago`;
  return dayMonth(t);
}

/** "19:30" to the next moment the clock shows it. */
export function nextAt(clock: string, from: number, addDays = 0): Date {
  const [h, m] = clock.split(':').map(Number);
  const d = new Date(from);
  d.setHours(h, m, 0, 0);
  if (d.getTime() <= from) d.setDate(d.getDate() + 1);
  d.setDate(d.getDate() + addDays);
  return d;
}
