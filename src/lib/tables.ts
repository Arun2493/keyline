import type { League } from '../types';

/** The leagues of one name belong together: the two halves of the NBA, the four divisions of the NHL. */
export interface Group { name: string; sport: string; parts: League[] }
export function groupsOf(list: League[] | undefined): Group[] {
  const by = new Map<string, Group>();
  for (const t of list ?? []) { const g = by.get(t.name) ?? { name: t.name, sport: t.sport, parts: [] }; g.parts.push(t); by.set(t.name, g); }
  return [...by.values()];
}
/** What most people in a country look for comes first there. */
const FIRST: Record<string, string[]> = {
  US: ['NFL', 'NBA', 'NHL', 'MLB', 'Golf', 'F1', 'Tennis'], CA: ['NHL', 'NBA', 'NFL', 'MLB'], IN: ['World Test Championship', 'IPL', 'T20 world ranking', 'Indian Super League'], ES: ['La Liga', 'Champions League'], IT: ['Serie A', 'Champions League'], DE: ['Bundesliga', 'Champions League'], AT: ['Bundesliga'], FR: ['Ligue 1', 'Champions League', 'Top 14'],
  BR: ['Brasileirão', 'Champions League'], SA: ['Saudi Pro League'], AU: ['Big Bash League', 'World Test Championship'], NZ: ['World Test Championship'], ZA: ['SA20', 'World Test Championship', 'United Rugby Championship'], IE: ['Premier League', 'United Rugby Championship'],
};
for (const iso of ['PK', 'BD', 'LK', 'AF']) FIRST[iso] = ['World Test Championship', 'T20 world ranking', 'One-day world ranking'];
const ORDER = ['Premier League', 'NFL', 'NBA', 'Champions League', 'World Test Championship', 'F1', 'Tennis', 'La Liga', 'Serie A', 'NHL', 'Bundesliga', 'MLB', 'Ligue 1', 'Golf', 'MotoGP', 'MLS', 'Big Bash League', 'IPL', 'SA20', 'Six Nations', 'T20 world ranking', 'One-day world ranking', 'Saudi Pro League', 'Indian Super League', 'Brasileirão', 'United Rugby Championship', 'Top 14', 'Premiership Rugby'];
export function inOrder(groups: Group[], land?: string, mine?: string): Group[] {
  const first = FIRST[land ?? ''] ?? [], rank = (g: Group) => { const i = first.indexOf(g.name), j = ORDER.indexOf(g.name); return g.name === mine ? -1 : i >= 0 ? i : 100 + (j < 0 ? 99 : j); };
  return [...groups].sort((a, b) => rank(a) - rank(b));
}

/** The head of a column, short enough for a phone. */
export const HEAD: Record<string, string> = { P: 'Played', W: 'Won', L: 'Lost', D: 'Drawn', T: 'Tied', Pts: 'Points', GD: 'Goals', NRR: 'Run rate', NR: 'No result', OTL: 'In overtime' };
const SMALL: Record<string, string[]> = { football: ['P', 'GD', 'Pts'], nba: ['W', 'L', 'PCT'], nfl: ['W', 'L', 'PCT'], nhl: ['P', 'W', 'Pts'], mlb: ['W', 'L', 'GB'], rugby: ['P', 'W', 'Pts'] };
/** One more where the screen has the room. */
const MORE: Record<string, string[]> = { football: ['P', 'W', 'GD', 'Pts'], nba: ['W', 'L', 'PCT', 'GB'], nfl: ['W', 'L', 'T', 'PCT'], nhl: ['P', 'W', 'L', 'Pts'], mlb: ['W', 'L', 'PCT', 'GB'], rugby: ['P', 'W', 'L', 'Pts'] };
/** Which columns have room next to the names. */
export function colsFor(t: League, roomy: boolean): number[] {
  if (t.cols.length < 2) return [0];
  const cricket = t.cols.includes('Rating') ? ['P', 'Rating'] : t.cols.includes('PCT') ? ['P', 'W', 'PCT'] : roomy ? ['P', 'W', 'Pts', 'NRR'] : ['P', 'W', 'Pts'], want = (roomy ? MORE : SMALL)[t.sport] ?? cricket;
  return want.map((x) => t.cols.indexOf(x)).filter((i) => i >= 0 && (t.cols[i] !== 'T' || t.rows.some((r) => +r.vals[i] > 0)));
}
/** The column that decides the order. */
export const mainCol = (t: League) => t.cols[Math.max(t.cols.indexOf('Pts'), t.cols.indexOf('PCT'), t.cols.indexOf('Rating'))] ?? t.cols[t.cols.length - 1];
/** "World Test Championship" is the cricket one. */
export const groupTitle = (name: string) => (name === 'World Test Championship' ? 'Test championship' : name);
