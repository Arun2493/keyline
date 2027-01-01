import type { Match } from '../types';
import { dayMonth, now, weekday } from './time';

/** The sports in the order in which most people look for them. */
export const SPORT: Record<string, string> = { football: 'Football', cricket: 'Cricket', nfl: 'NFL', nba: 'NBA', nhl: 'NHL', cfb: 'College football', tennis: 'Tennis', f1: 'Formula 1', motogp: 'MotoGP', golf: 'Golf', rugby: 'Rugby', mlb: 'Baseball' };
const ORDER = Object.keys(SPORT);
/** Where a match can be followed while it is played. */
export const LIVE: { name: string; note: string; url: string }[] = [
  { name: 'Sky Sports', note: 'Today’s football, minute by minute', url: 'https://www.skysports.com/football-scores-fixtures' },
  { name: 'ESPN', note: 'NFL, NBA, NHL, baseball and football', url: 'https://www.espn.com/' },
  { name: 'ESPNcricinfo', note: 'Cricket, ball by ball', url: 'https://www.espncricinfo.com/live-cricket-score' },
  { name: 'ATP Tour', note: 'Men’s tennis, point by point', url: 'https://www.atptour.com/en/scores/current' },
  { name: 'WTA', note: 'Women’s tennis, point by point', url: 'https://www.wtatennis.com/scores' },
  { name: 'Formula 1', note: 'Results, standings and the calendar', url: 'https://www.formula1.com/' },
  { name: 'MotoGP', note: 'Results, standings and the calendar', url: 'https://www.motogp.com/' },
  { name: 'PGA Tour', note: 'The leaderboard of the week', url: 'https://www.pgatour.com/leaderboard' },
  { name: 'Flashscore', note: 'Nearly every sport in the world', url: 'https://www.flashscore.com/' },
];
export const winner = (m: Match): 0 | 1 | -1 => (m.x === undefined || m.y === undefined ? (/^(draw|tie)$/.test(m.how ?? '') ? -1 : 0) : m.x > m.y ? 0 : m.y > m.x ? 1 : -1);
export const dayOf = (iso: string) => { const t = Date.parse(iso), days = Math.round((new Date(now()).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? weekday(t) : dayMonth(t); };
/** Cricket writes "167/7", the others a number, and some results are only told in words. */
export const marks = (m: Match): [string, string] | undefined => (m.x !== undefined && m.y !== undefined ? [String(m.x), String(m.y)] : m.xs && m.ys ? [m.xs, m.ys] : undefined);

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
/** In the long list the newest day comes first in every league. */
export const byDay = (list: Match[]): { day: string; list: Match[] }[] => {
  const days = new Map<string, Match[]>();
  for (const m of [...list].sort((a, b) => new Date(b.at).setHours(0, 0, 0, 0) - new Date(a.at).setHours(0, 0, 0, 0))) { const d = dayOf(m.at); days.set(d, [...(days.get(d) ?? []), m]); }
  return [...days].map(([day, l]) => ({ day, list: l }));
};
export const sportsIn = (list: Match[] | undefined) => [...new Set((list ?? []).map((m) => m.sport))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
/** One sport after the other, so that the first page is not all football. */
export function bestOf(all: Match[] | undefined, n: number): Match[] {
  // What is older than a week stands only in the long list.
  const late = (all ?? []).filter((m) => now() - Date.parse(m.at) < 7.5 * 864e5), list = late.length > 2 ? late : all ?? [];
  const by = sportsIn(list).map((s) => list.filter((m) => m.sport === s)), out: Match[] = [];
  const share = (i: number) => (i === 0 ? 3 : 2);
  for (let round = 0; out.length < n && round < 12; round++) by.forEach((l, i) => { const k = share(i); for (const m of l.slice(round * k, round * k + k)) if (out.length < n) out.push(m); });
  return out;
}
