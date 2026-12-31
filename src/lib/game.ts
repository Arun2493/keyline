import { SITE_URL } from '../config';
import type { Game, Round } from '../types';
import { COUNTRIES } from './geo';
import { kmBetween } from './places';

/**
 * The daily map game. A headline without the name of its country, and three tries to find it on the map. After a wrong one the
 * player learns how far away the right one is and in which direction, so every round can be won by thinking.
 */
export const TRIES = 3;
/** The day's tries of the player: for each question the countries that were chosen, the first one first. */
export interface Played { day: string; tries: string[][] }
/** Days in a row with a finished game. */
export interface Streak { n: number; last: string }

export const solved = (r: Round, tries: string[] = []) => tries.includes(r.iso);
export const over = (r: Round, tries: string[] = []) => solved(r, tries) || tries.length >= TRIES;
export const finished = (g: Game, p?: Played) => p?.day === g.day && g.rounds.every((r, i) => over(r, p.tries[i]));
export const rightOnes = (g: Game, p?: Played) => (p?.day === g.day ? g.rounds.filter((r, i) => solved(r, p.tries[i])).length : 0);
const MARKS = ['🟩', '🟨', '🟧'];
/** Green for the first try, yellow for the second, orange for the third, red for none. */
export const markFor = (r: Round, tries: string[] = []) => MARKS[tries.indexOf(r.iso)] ?? '🟥';
export const marksOf = (g: Game, p?: Played) => g.rounds.map((r, i) => markFor(r, p?.tries[i])).join('');

const miller = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));
/** How far it is from one country to another, and where it lies on the map: 0 is up, 90 is right. */
export function wayTo(from: string, to: string): { km: number; turn: number } {
  const a = COUNTRIES[from], b = COUNTRIES[to];
  if (!a || !b) return { km: 0, turn: 0 };
  const right = ((b.lng - a.lng) * Math.PI) / 180, up = miller(b.lat) - miller(a.lat);
  return { km: Math.max(50, Math.round(kmBetween(a, b) / 50) * 50), turn: Math.round((Math.atan2(right, up) * 180) / Math.PI / 45) * 45 };
}

/** What friends see. It gives nothing away. */
export const gameText = (g: Game, p: Played) => `Keyline map game ${g.n}: ${rightOnes(g, p)}/${g.rounds.length}\n${marksOf(g, p)}`;
export const GAME_URL = `${SITE_URL}/app/?play`;

const DAY = 864e5;
export const nextStreak = (day: string, old?: Streak): Streak => (old?.last === day ? old : { n: old && Date.parse(day) - Date.parse(old.last) === DAY ? old.n + 1 : 1, last: day });
