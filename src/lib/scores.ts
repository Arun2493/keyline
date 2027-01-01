import type { Match } from '../types';
import { now, weekday } from './time';

/** The sports in the order in which most people look for them. */
export const SPORT: Record<string, string> = { football: 'Football', cricket: 'Cricket', nfl: 'NFL', nba: 'NBA', nhl: 'NHL', cfb: 'College football', tennis: 'Tennis', rugby: 'Rugby', mlb: 'Baseball' };
const ORDER = Object.keys(SPORT);
/** Where a match can be followed while it is played. */
export const LIVE: { name: string; note: string; url: string }[] = [
  { name: 'BBC Sport', note: 'Football, cricket, tennis, rugby and more', url: 'https://www.bbc.com/sport/scores-fixtures' },
  { name: 'ESPN', note: 'NFL, NBA, NHL, baseball and football', url: 'https://www.espn.com/' },
  { name: 'ESPNcricinfo', note: 'Cricket, ball by ball', url: 'https://www.espncricinfo.com/live-cricket-score' },
  { name: 'Flashscore', note: 'Nearly every sport in the world', url: 'https://www.flashscore.com/' },
];
export const winner = (m: Match): 0 | 1 | -1 => (m.x === undefined || m.y === undefined ? 0 : m.x > m.y ? 0 : m.y > m.x ? 1 : -1);
export const dayOf = (iso: string) => { const t = Date.parse(iso), days = Math.round((new Date(now()).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : weekday(t); };

export interface Part { key: string; sport: string; title: string; list: Match[] }
/** By league, the most important first. The sport of the best match leads, and a league stays together. */
export function partsOf(list: Match[] | undefined, sport?: string): Part[] {
  const parts = new Map<string, Part>();
  for (const m of list ?? []) {
    if (sport && m.sport !== sport) continue;
    const title = m.league || SPORT[m.sport] || m.sport, key = `${m.sport} ${title}`, p = parts.get(key) ?? { key, sport: m.sport, title, list: [] };
    p.list.push(m);
    parts.set(key, p);
  }
  return [...parts.values()];
}
export const sportsIn = (list: Match[] | undefined) => [...new Set((list ?? []).map((m) => m.sport))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
/** One sport after the other, so that the first page is not all football. */
export function bestOf(list: Match[] | undefined, n: number): Match[] {
  const by = sportsIn(list).map((s) => (list ?? []).filter((m) => m.sport === s)), out: Match[] = [];
  const share = (i: number) => (i === 0 ? 3 : 2);
  for (let round = 0; out.length < n && round < 12; round++) by.forEach((l, i) => { const k = share(i); for (const m of l.slice(round * k, round * k + k)) if (out.length < n) out.push(m); });
  return out;
}
