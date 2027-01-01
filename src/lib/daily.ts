import type { Daily, Edition } from '../types';
import { now } from './time';

const two = (n: number) => String(n).padStart(2, '0');
/** What is good to know on the reader's own date. Shortly before the newsroom has tomorrow, the newest day stands in. */
export function dailyOf(e: Edition | undefined): Daily | undefined {
  const list = e?.daily ?? [], d = new Date(now()), day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  return list.find((x) => x.day === day) ?? (list.length && Math.abs(Date.parse(list[list.length - 1].day) - now()) < 3 * 864e5 ? list[list.length - 1] : undefined);
}
