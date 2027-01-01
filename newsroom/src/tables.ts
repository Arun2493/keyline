import { plain } from '../../src/lib/text';
import type { League } from '../../src/types';
import { settings } from './settings';
import type { State } from './state';
import { racesIn } from './races';
import { CLUBS, Sport } from './teams';
import { pageLink, pageOf } from './wikimedia';

/**
 * The tables of the big leagues. Wikipedia keeps them up to date within hours after each match, and everybody may use them who names it.
 * The leagues themselves want money for their own tables.
 */
const HOUR = 3.6e6;
/** "2026–27", for leagues that play over the New Year. */
export const season = (y: number, m: number) => (m >= 7 ? `${y}–${String(y + 1).slice(2)}` : `${y - 1}–${String(y).slice(2)}`);
/** The World Test Championship takes two years, from one odd summer to the next. */
const cycle = (y: number, m: number) => { const a = y % 2 ? (m >= 7 ? y : y - 2) : y - 1; return `${a}–${a + 2}`; };

/** What a column can be called on the page, and how we call it. */
type Col = [name: string, ...also: string[]];
interface Plan { key: string; sport: string; name: string; group?: string; pages: (y: number, m: number) => string[]; cols: Col[]; months?: number[]; /** How many tables of the page count, for leagues with divisions. */ tables?: number; least?: number; /** What the column of the names is called, and the line above the table, on pages with many tables. */ who?: RegExp; title?: RegExp; /** A season of races: the year is part of the title. */ race?: 'f1' | 'motogp'; /** What the parts are called when the page does not say it. */ parts?: string[]; most?: number }
const P: Col = ['P', 'Pld', 'Pl', 'GP', 'MP', 'M', 'Mat', 'Matches', 'Played'], W: Col = ['W', 'Won', 'Wins'], L: Col = ['L', 'Lost', 'Losses'], D: Col = ['D', 'Drawn', 'Draws', 'Draw'], PTS: Col = ['Pts', 'Points', 'Pts.', 'Total points', 'Tot. pts'], GD: Col = ['GD'], PCT: Col = ['PCT', 'Pct', 'PCT%', 'Pct.', 'PPCT', 'PCT (%)', 'POT', '%'], GB: Col = ['GB'];
/** Races begin in March. Until then the last season stands. */
const racing = (name: string) => (y: number, m: number) => (m >= 3 ? [`${y} ${name}`, `${y - 1} ${name}`] : [`${y - 1} ${name}`]);
const SOCCER = [P, W, D, L, GD, PTS];
const soccer = (key: string, name: string, pages: Plan['pages'], months?: number[]): Plan => ({ key, sport: 'football', name, pages, cols: SOCCER, months });
const PLANS: Plan[] = [
  soccer('epl', 'Premier League', (y, m) => [`${season(y, m)} Premier League`]),
  soccer('ucl', 'Champions League', (y, m) => [`Template:${season(y, m)} UEFA Champions League league phase table`], [9, 10, 11, 12, 1, 2]),
  soccer('laliga', 'La Liga', (y, m) => [`Template:${season(y, m)} La Liga table`, `${season(y, m)} La Liga`]),
  soccer('seriea', 'Serie A', (y, m) => [`${season(y, m)} Serie A`]),
  soccer('bundesliga', 'Bundesliga', (y, m) => [`Template:${season(y, m)} Bundesliga table`, `${season(y, m)} Bundesliga`]),
  soccer('ligue1', 'Ligue 1', (y, m) => [`Template:${season(y, m)} Ligue 1 table`, `${season(y, m)} Ligue 1`]),
  soccer('isl', 'Indian Super League', (y, m) => [`${season(y, m)} Indian Super League`]),
  soccer('saudi', 'Saudi Pro League', (y, m) => [`Template:${season(y, m)} Saudi Pro League table`]),
  soccer('brazil', 'Brasileirão', (y) => [`${y} Campeonato Brasileiro Série A`], [4, 5, 6, 7, 8, 9, 10, 11, 12]),
  ...['Eastern', 'Western'].map((side): Plan => ({ ...soccer(`mls-${side}`, 'MLS', (y) => [`Template:${y} Major League Soccer ${side} Conference table`], [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), group: `${side} Conference` })),
  { key: 'f1', sport: 'f1', name: 'F1', group: 'Drivers', who: /^driver/i, race: 'f1', pages: racing('Formula One World Championship'), cols: [PTS], least: 10 },
  { key: 'f1-teams', sport: 'f1', name: 'F1', group: 'Teams', who: /^constructor/i, race: 'f1', pages: racing('Formula One World Championship'), cols: [PTS], least: 8 },
  { key: 'motogp', sport: 'motogp', name: 'MotoGP', group: 'Riders', who: /^rider/i, race: 'motogp', pages: racing('MotoGP World Championship'), cols: [PTS], least: 10 },
  { key: 'atp', sport: 'tennis', name: 'Tennis', group: 'Men', who: /^player/i, title: /ATP rankings.*singles/i, pages: () => ['Current tennis rankings'], cols: [PTS], least: 10 },
  { key: 'wta', sport: 'tennis', name: 'Tennis', group: 'Women', who: /^player/i, title: /WTA rankings.*singles/i, pages: () => ['Current tennis rankings'], cols: [PTS], least: 10 },
  { key: 'golf', sport: 'golf', name: 'Golf', group: 'World ranking', who: /^player/i, pages: () => ['List of male golfers who have been in the world top 10'], cols: [PTS], least: 10 },
  ...['East', 'West'].map((side): Plan => ({ key: `nba-${side}`, sport: 'nba', name: 'NBA', group: `${side}ern Conference`, pages: (y, m) => [`Template:${season(y, m)} NBA ${side} standings`], cols: [W, L, PCT, GB], months: [10, 11, 12, 1, 2, 3, 4, 5, 6] })),
  ...['AFC', 'NFC'].map((side): Plan => ({ key: `nfl-${side}`, sport: 'nfl', name: 'NFL', group: side, pages: (y, m) => [`Template:${m >= 8 ? y : y - 1} ${side} standings`], cols: [W, L, ['T'], PCT], months: [9, 10, 11, 12, 1, 2] })),
  { key: 'nhl', sport: 'nhl', name: 'NHL', pages: (y, m) => [`Template:${season(y, m)} NHL standings`], cols: [P, W, L, ['OTL'], PTS], tables: 4, parts: ['Atlantic Division', 'Metropolitan Division', 'Central Division', 'Pacific Division'], least: 7, months: [10, 11, 12, 1, 2, 3, 4, 5, 6] },
  ...['AL East', 'AL Central', 'AL West', 'NL East', 'NL Central', 'NL West'].map((side): Plan => ({ key: `mlb-${side}`, sport: 'mlb', name: 'MLB', group: side.replace('AL', 'American League,').replace('NL', 'National League,'), pages: (y) => [`Template:${y} ${side} standings`], cols: [W, L, PCT, GB], least: 4, months: [4, 5, 6, 7, 8, 9, 10] })),
  { key: 'wtc', sport: 'cricket', name: 'World Test Championship', pages: (y, m) => [`${cycle(y, m)} World Test Championship`], cols: [P, W, L, D, PCT], least: 7 },
  { key: 'bbl', sport: 'cricket', name: 'Big Bash League', pages: (y, m) => [`${season(y, m)} Big Bash League season`], cols: [P, W, L, ['NR'], PTS, ['NRR']], least: 7, months: [12, 1, 2] },
  { key: 'ipl', sport: 'cricket', name: 'IPL', pages: (y) => [`${y} Indian Premier League`], cols: [P, W, L, ['NR'], PTS, ['NRR']], least: 8, months: [3, 4, 5, 6] },
  { key: 'sa20', sport: 'cricket', name: 'SA20', pages: (y, m) => [`${m > 6 ? y + 1 : y} SA20`], cols: [P, W, L, ['NR'], PTS, ['NRR']], least: 5, months: [12, 1, 2] },
  { key: 't20i', sport: 'cricket', name: 'T20 world ranking', pages: () => ["ICC Men's T20I Team Rankings"], cols: [P, PTS, ['Rating']], least: 10, most: 20 },
  { key: 'odi', sport: 'cricket', name: 'One-day world ranking', pages: () => ["ICC Men's ODI Team Rankings"], cols: [P, PTS, ['Rating']], least: 10 },
  { key: 'sixnations', sport: 'rugby', name: 'Six Nations', pages: (y) => [`${y} Six Nations Championship`], cols: [P, W, D, L, PTS], least: 6, months: [2, 3] },
  { key: 'urc', sport: 'rugby', name: 'United Rugby Championship', pages: (y, m) => [`${season(y, m)} United Rugby Championship`], cols: [P, W, D, L, PTS], least: 12 },
  { key: 'top14', sport: 'rugby', name: 'Top 14', pages: (y, m) => [`${season(y, m)} Top 14 season`], cols: [P, W, D, L, PTS], least: 12 },
  { key: 'prem', sport: 'rugby', name: 'Premiership Rugby', pages: (y, m) => [`${season(y, m)} Premiership Rugby`, `${season(y, m)} Prem Rugby`], cols: [P, W, D, L, PTS], least: 8 },
];

/** Every table of a page, also those inside a table that only arranges others. What stands inside is cut out of the outer one. `end` is where the page goes on. */
export function tablesAt(html: string): { at: number; end: number; text: string }[] {
  const out: { at: number; end: number; text: string }[] = [], open: { at: number; text: string }[] = [];
  let last = 0;
  for (const m of html.matchAll(/<(\/?)table\b[^>]*>/g)) {
    if (open.length) open[open.length - 1].text += html.slice(last, m.index);
    last = m.index + m[0].length;
    if (!m[1]) open.push({ at: m.index, text: m[0] });
    else { const t = open.pop(); if (t) out.push({ at: t.at, end: last, text: `${t.text}</table>` }); }
  }
  return out.sort((a, b) => a.at - b.at);
}
export const tablesIn = (html: string): string[] => tablesAt(html).map((x) => x.text);
export const cellText = (cell: string) => plain(cell.replace(/<(style|script|sup)\b[\s\S]*?<\/\1>/g, '').replace(/<div[^>]*class="[^"]*navbar[\s\S]*?<\/div>/g, '').replace(/<span[^>]*(?:sortkey|display:\s?none)[^>]*>[\s\S]*?<\/span>/g, '')).replace(/[−–](?=\d)/g, '−').replace(/\s+/g, ' ').trim();
interface Cell { text: string; html: string; span: number; down: number }
export const rowsOf = (table: string): Cell[][] => table.split(/<tr\b[^>]*>/).slice(1).map((r) => [...r.split(/<\/tr>/)[0].matchAll(/<(t[hd])\b([^>]*)>([\s\S]*?)(?=<\/t[hd]>|<t[hd]\b|$)/g)].map((m) => ({ text: cellText(m[3]), html: m[3], span: +(/colspan="?(\d+)/.exec(m[2])?.[1] ?? 1), down: +(/rowspan="?(\d+)/.exec(m[2])?.[1] ?? 1) })));
/** Without "(C)", "x – " and stars, which say who has already reached the next round. */
export const teamName = (t: string) => t.replace(/^(?:[a-z*^†‡]{1,3}\s?[–—-]\s?)/, '').replace(/\s*\((?:[A-Z]{1,3}(?:, ?[A-Z]{1,3})*|[a-z])\)/g, '').replace(/\[[^\]]*\]/g, '').replace(/[*†‡^#]+/g, '').replace(/\s+/g, ' ').trim();

/** "2+1⁄2" games behind */
const half = (t: string) => t.replace(/^(\d+)\.0$/, '$1').replace(/^(\d*)\s*\+?\s*(?:1\s*[⁄/]\s*2|½)$/, (_, n: string) => `${n || 0}.5`);

const TEAM = /^(team|club|nation)s?(\s*v\s?t\s?e)?$/i;
/** Reads one table, when it has a team and every column that we ask for. */
export function readTable(table: string, cols: Col[], least = 6, who = TEAM): { title?: string; rows: League['rows'] } | undefined {
  const rows = rowsOf(table);
  let title: string | undefined = cellText(/<caption\b[^>]*>([\s\S]*?)<\/caption>/.exec(table)?.[1] ?? '').replace(/\s*v\s?t\s?e$/, '') || undefined;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const head: string[] = rows[i].flatMap((c) => Array.from({ length: c.span }, () => c.text));
    if (rows[i].length === 1 && rows[i][0].text) title ??= rows[i][0].text.replace(/\s*v\s?t\s?e$/, '');
    const at = (names: string[]) => head.findIndex((h) => names.some((n) => h.toLowerCase() === n.toLowerCase())), pos = at(['Pos', 'Pos.', '#', 'No.', 'Seed', 'Rank', 'Rk', 'Position']), where = cols.map((c) => at(c)), named = head.findIndex((h) => who.test(h));
    // Some leagues write the name of the division where the others write "Team".
    const team = named >= 0 ? named : who === TEAM && pos + 1 < head.length && !where.includes(pos + 1) ? pos + 1 : -1;
    if (team < 0 || where.some((x) => x < 0)) continue;
    if (named < 0) title = head[team].replace(/\s*v\s?t\s?e$/, '');
    const out: League['rows'] = [], hang = new Map<number, { text: string; left: number }>();
    for (const r of rows.slice(i + 1)) {
      // A cell that reaches over several rows counts in each of them.
      const line: string[] = [], held = hang.has(team);
      let k = 0;
      const fill = () => { for (let h = hang.get(k); h; h = hang.get(k)) { line[k] = h.text; if (--h.left < 1) hang.delete(k); k++; } };
      fill();
      for (const c of r) { for (let n = 0; n < c.span; n++) { line[k] = c.text; if (c.down > 1) hang.set(k, { text: c.text, left: c.down - 1 }); k++; } fill(); }
      // A team with two cars has two rows, and its name stands in the first.
      if (held || r.length < cols.length || r.some((c) => c.span > 3)) continue;
      const name = teamName(line[team] ?? ''), vals = where.map((x) => half((line[x] ?? '').replace(/\s*\[[^\]]*\]/g, '')));
      if (!/\p{L}{2}/u.test(name) || /^(team|club|nation)$/i.test(name) || !vals.every((v) => /^[+−-]?\d*[.,]?\d*%?$|^[–—-]$/.test(v)) || vals.filter((v) => /\d/.test(v)).length < Math.max(1, cols.length - 1)) continue;
      out.push({ pos: +(/^\d+/.exec(line[pos] ?? '')?.[0] ?? out.length + 1), team: name, vals: vals.map((v) => (/^[–—-]$/.test(v) ? '–' : v)) });
    }
    // Before the first match everybody has nothing.
    if (out.length >= least && out.some((r) => r.vals.some((v) => /[1-9]/.test(v)))) return { title, rows: out.slice(0, 36) };
  }
  return undefined;
}

/** "Brighton & Hove Albion" is "Brighton" here, the same as in the results. */
const SHORT = new Map<string, Map<string, string>>();
function shortName(sport: string, name: string): string {
  let of = SHORT.get(sport);
  if (!of) { of = new Map((CLUBS[sport as Sport] ?? []).flatMap((c) => c.names.map((n) => [n, c.name] as const))); SHORT.set(sport, of); }
  return of.get(name) ?? of.get(name.replace(/^(?:FC|AFC|SC|AC|AS|SSC|VfB|VfL|TSG|1\. FC) | (?:FC|AFC|SC|CF|BC)$/g, '')) ?? name;
}
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
/** "Updated to match(es) played on 30 December 2026." */
const updated = (html: string) => { const t = new RegExp(`(?:Updated to|Last updated|[Aa]s of)[^.<]{0,40}?((?:\\d{1,2} (?:${MONTHS}) \\d{4})|(?:(?:${MONTHS}) \\d{1,2}, \\d{4}))`).exec(html.replace(/<[^>]+>/g, '').replace(/&#160;|&nbsp;/g, ' '))?.[1], n = t ? Date.parse(`${t} 12:00 UTC`) : NaN; return Number.isFinite(n) ? new Date(n).toISOString() : undefined; };

/** All leagues that play now. A page is read again after three hours, and a table stays when its page does not answer. */
/** Goes up whenever tables or results are read in another way, so that all of them are read again at once. */
const RULE = 4;
export async function leagueTables(state: State, at: number, log: (s: string) => void): Promise<League[]> {
  if (!settings.daily) return [];
  if (state.sportRule !== RULE) { for (const x of Object.values(state.tables ?? {})) x.read = Math.min(x.read, at - 4 * HOUR); state.scores = state.scores?.filter((x) => x.sport !== 'cricket' && !(x.x !== undefined && x.x === x.y && x.sport !== 'football' && x.sport !== 'rugby') && !(x.sport === 'football' && /^(?:Championship|)$/.test(x.league))); state.sportRule = RULE; }
  const now = new Date(at), y = now.getUTCFullYear(), m = now.getUTCMonth() + 1, kept = (state.tables ??= {}), plans = PLANS.filter((p) => !p.months || p.months.includes(m)), none: string[] = [];
  for (const p of plans) {
    if (kept[p.key] && at - kept[p.key].read < 3 * HOUR) continue;
    let found: League[] = [];
    for (const page of p.pages(y, m)) {
      try {
        const html = await pageOf(page), year = /^\d{4}/.exec(page)?.[0], race = p.race ? racesIn(html, p.race, +year!).pop() : undefined;
        for (const t of tablesAt(html)) {
          const r = readTable(t.text, p.cols, p.least, p.who);
          if (!r || (p.title && !p.title.test(r.title ?? ''))) continue;
          const group = p.group ? `${p.group}${p.race ? ` ${year}` : ''}` : p.tables ? r.title ?? p.parts?.[found.length] : undefined, near = updated(html.slice(t.end, t.end + 1500)) ?? updated(r.title ?? '') ?? updated(html), fresh = near && at - Date.parse(near) < 90 * 24 * HOUR ? near : undefined;
          found.push({ key: found.length ? `${p.key}-${found.length}` : p.key, sport: p.sport, name: p.name, ...(group ? { group } : {}), cols: p.cols.map((c) => c[0]), rows: r.rows.slice(0, p.most ?? 36).map((x) => ({ ...x, team: p.race ? x.team.split(/-(?=[A-Z])/)[0] : shortName(p.sport, x.team) })), at: race?.at ?? fresh ?? now.toISOString(), url: pageLink(page) });
          if (found.length >= (p.tables ?? 1)) break;
        }
      } catch (e) { log(`Table of ${p.name}: ${(e as Error).message}`); }
      if (found.length) break;
    }
    if (found.length) kept[p.key] = { read: at, list: found }; else none.push(p.name);
  }
  const live = new Set(plans.map((p) => p.key));
  for (const [k, x] of Object.entries(kept)) if (!live.has(k) || at - x.read > 4 * 24 * HOUR) delete kept[k];
  const out = plans.flatMap((p) => kept[p.key]?.list ?? []);
  log(`Tables: ${out.map((t) => `${t.name}${t.group ? ` ${t.group}` : ''} ${t.rows.length} (${t.rows[0]?.team} ${t.rows[0]?.vals.join('/')})`).join(' | ') || 'none'}${none.length ? `. Not found: ${none.join(', ')}` : ''}`);
  return out;
}
