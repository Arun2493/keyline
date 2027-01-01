import { hash } from '../../src/lib/text';
import type { Match } from '../../src/types';
import { settings } from './settings';
import type { State } from './state';
import { rowsOf, tablesIn } from './tables';
import { pageOf } from './wikimedia';

/**
 * Who won the last races and golf tournaments. Here nobody plays against one other side, so the first line is the winner,
 * and the second one the team or the country.
 */
const HOUR = 3.6e6, DAY = 24 * HOUR, SHORT = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "6 December", "Jan 24" and "29 Nov". A day of a weekend like "4–6 December" counts as its last one. */
export function dayIn(text: string, year: number): number {
  const t = text.replace(/\[[^\]]*\]/g, ''), a = /(\d{1,2})\s+([A-Z][a-z]{2})[a-z]*\.?(?:\s+(\d{4}))?\s*$/.exec(t) ?? undefined, b = a ? undefined : /^\s*([A-Z][a-z]{2})[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?/.exec(t) ?? undefined, [d, m, y] = a ? [a[1], a[2], a[3]] : b ? [b[2], b[1], b[3]] : [];
  const month = SHORT.indexOf((m ?? '').toLowerCase());
  return month < 0 ? NaN : Date.UTC(y ? +y : year, month, +d!, 10);
}
const link = (html: string) => { const h = /href="(\/wiki\/[^"#]+)"/.exec(html)?.[1]; return h && !/redlink/.test(h) ? `https://en.wikipedia.org${h}` : undefined; };
const col = (head: string[], re: RegExp) => head.findIndex((h) => re.test(h));

/** The races of a season that are over, the oldest first. The page has the winners in one table and the days in another. */
export function racesIn(html: string, sport: 'f1' | 'motogp', year: number): Match[] {
  const days = new Map<string, number>(), out: Match[] = [];
  for (const table of tablesIn(html)) {
    const rows = rowsOf(table), i = rows.findIndex((r) => r.some((c) => /^Grand Prix/.test(c.text)) && r.some((c) => /^Round$/.test(c.text)));
    if (i < 0) continue;
    const head = rows[i].map((c) => c.text), round = col(head, /^Round$/), day = col(head, /^(Race )?date$/i), name = col(head, /^Grand Prix/), won = col(head, /^Winning (driver|rider)$/i), team = col(head, /^Winning constructor$/i), report = col(head, /^Report$/i);
    for (const r of rows.slice(i + 1)) {
      if (r.length < head.length) continue;
      const n = r[round].text.replace(/\D.*$/, '');
      if (day >= 0 && won < 0 && !days.has(n)) days.set(n, dayIn(r[day].text, year));
      if (won < 0 || !n || !/\p{L}{2}/u.test(r[won].text)) continue;
      const t = days.get(n), clean = (x: string) => x.replace(/\[[^\]]*\]/g, '').trim();
      if (t) out.push({ id: hash(`${sport} ${year} ${n}`), sport, league: clean(r[name].text).replace(/ motorcycle(?= Grand Prix)/, ''), a: clean(r[won].text), b: clean(r[team]?.text ?? '').split(/-(?=[A-Z])/)[0] || sport, how: 'won', at: new Date(t).toISOString(), url: (report >= 0 && link(r[report].html)) || 'https://en.wikipedia.org/', by: 'Wikipedia', n: 3 });
    }
  }
  return out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
/** The tournaments of a golf tour that are over, the oldest first. */
export function golfIn(html: string, tour: string, year: number): Match[] {
  const out: Match[] = [];
  for (const table of tablesIn(html)) {
    const rows = rowsOf(table), i = rows.findIndex((r) => r.some((c) => /^Tournament/.test(c.text)) && r.some((c) => /^Winner/.test(c.text)) && r.some((c) => /^Date/.test(c.text)));
    if (i < 0) continue;
    const head = rows[i].map((c) => c.text), day = col(head, /^Date/), name = col(head, /^Tournament/), won = col(head, /^Winner/), place = col(head, /^(Location|Host|Country|Venue)/i);
    for (const r of rows.slice(i + 1)) {
      if (r.length < won + 1) continue;
      const who = r[won].text.replace(/\[[^\]]*\]/g, '').replace(/\s*\(\d+\)/g, '').replace(/\s+/g, ' ').trim(), t = dayIn(r[day].text, year), land = /(?:title|alt)="([^"]{3,40})"/.exec(r[won].html)?.[1];
      if (!/\p{L}{2}/u.test(who) || /^(cancel|postpon|tba|tbd|n\/a)/i.test(who) || !t) continue;
      out.push({ id: hash(`golf ${tour} ${year} ${r[name].text}`), sport: 'golf', league: r[name].text.replace(/\[[^\]]*\]/g, '').trim(), a: who, b: land && !/Flag of|svg/.test(land) ? land : r[place]?.text || tour, how: 'won', at: new Date(t).toISOString(), url: link(r[name].html) ?? 'https://en.wikipedia.org/', by: 'Wikipedia', n: /\b(Masters Tournament|PGA Championship|U\.?S\.? Open|Open Championship|Players Championship)\b/.test(r[name].text) ? 8 : tour === 'PGA Tour' ? 4 : 2 });
    }
  }
  return out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** How tennis writes the countries of its team events. */
const TEAM: Record<string, string> = { ITA: 'Italy', ESP: 'Spain', GER: 'Germany', FRA: 'France', GBR: 'Great Britain', USA: 'United States', AUS: 'Australia', CAN: 'Canada', CZE: 'Czech Republic', POL: 'Poland', SUI: 'Switzerland', SRB: 'Serbia', CRO: 'Croatia', NED: 'Netherlands', BEL: 'Belgium', ARG: 'Argentina', BRA: 'Brazil', CHI: 'Chile', JPN: 'Japan', CHN: 'China', KAZ: 'Kazakhstan', KOR: 'South Korea', AUT: 'Austria', SVK: 'Slovakia', UKR: 'Ukraine', GRE: 'Greece', NOR: 'Norway', DEN: 'Denmark', SWE: 'Sweden', FIN: 'Finland', HUN: 'Hungary', ROU: 'Romania', BUL: 'Bulgaria', POR: 'Portugal', IND: 'India', MEX: 'Mexico', COL: 'Colombia' };
/** The singles finals of a tennis tour, the oldest first. The page gives the week of each tournament, the winner with the sets, and the runner-up. */
export function tennisIn(wiki: string, tour: 'ATP' | 'WTA', year: number, at: number): Match[] {
  const out: Match[] = [], end = wiki.search(/\n==\s*Statistical information/), part = end > 0 ? wiki.slice(0, end) : wiki;
  const name = (c: string) => { const t = /\{\{davis\|(\w{3})/i.exec(c)?.[1]; return t ? TEAM[t.toUpperCase()] : /\[\[(?:[^\]|]*\|)?([^\]|]+)\]\]/.exec(c)?.[1]?.replace(/\s*\([^)]*\)$/, '').trim(); };
  let week: [number, string] | undefined;
  for (const row of part.split(/\n\|-/)) {
    const cells = row.replace(/^[^\n]*\n/, '\n').replace(/<ref[\s\S]*?(?:<\/ref>|\/>)/g, '').split(/\|\||\n\s*\|(?!\})/).map((c) => c.trim()).filter(Boolean), i = cells.findIndex((c) => /\[\[\s*(?:19|20)\d\d [^\]]+\]\][\s\S]*<br/.test(c));
    if (i < 0 || cells.length < i + 3) continue;
    // "2 Nov" on one page and "Nov 2" on the other. Tournaments of the same week stand below each other, with the week beside the first one.
    const date = i ? /(\d{1,2})\s+([A-Z][a-z]{2})[a-z]*\.?\s*$/.exec(cells[i - 1]) ?? /([A-Z][a-z]{2})[a-z]*\.?\s+(\d{1,2})\s*$/.exec(cells[i - 1]) : null;
    if (date) week = /^\d/.test(date[1]) ? [+date[1], date[2]] : [+date[2], date[1]];
    const m = week ? SHORT.indexOf(week[1].toLowerCase()) : -1, title = /\[\[\s*((?:19|20)\d\d [^\]|]+)(?:\|([^\]]+))?\]\]/.exec(cells[i])!, won = cells[i + 1];
    const sets = won.replace(/<sup>[\s\S]*?<\/sup>/g, '').split(/<br\s*\/?>/).slice(1).join(' ').replace(/[–—]/g, '-').match(/\d{1,2}-\d{1,2}|ret\.|w\/o|walkover/g), a = name(won), b = name(cells[i + 2]);
    if (m < 0 || !a || !b || !sets) continue;
    // A Grand Slam takes two weeks, the others end on the Sunday of their week. The first week of a season can begin in December.
    const start = Date.UTC(m === 11 && !out.length ? year - 1 : year, m, week![0], 14), close = start + (/Grand Slam/i.test(cells[i]) ? 13 : 6) * DAY, event = (title[2] ?? title[1].replace(/^\d{4} /, '')).replace(/\s*\([^)]*\)$/, '').trim();
    out.push({ id: hash(`tennis ${tour} ${title[1]}`), sport: 'tennis', league: tour === 'WTA' && !/WTA|women/i.test(event) ? `${event}, women` : event, a, b, how: sets.join(' '), at: new Date(Math.min(close, at)).toISOString(), url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title[1].trim().replace(/ /g, '_'))}`, by: 'Wikipedia', n: 1 });
  }
  return out;
}

/** The last three winners of each. In winter that is the end of the season before, with its date. */
export async function lastWinners(state: State, at: number, log: (s: string) => void): Promise<Match[]> {
  if (!settings.daily) return [];
  const now = new Date(at), y = now.getUTCFullYear(), m = now.getUTCMonth() + 1, kept = (state.races ??= {}), none: string[] = [];
  const plans: [string, number, (html: string, year: number) => Match[], string[]][] = [
    ['f1', 3, (h, k) => racesIn(h, 'f1', k), [`${y} Formula One World Championship`, `${y - 1} Formula One World Championship`]],
    ['motogp', 3, (h, k) => racesIn(h, 'motogp', k), [`${y} MotoGP World Championship`, `${y - 1} MotoGP World Championship`]],
    ['golf', 1, (h, k) => golfIn(h, 'PGA Tour', k), [`${y} PGA Tour`, `${y - 1} PGA Tour`]],
    ['tennis', 1, (h, k) => tennisIn(h, 'ATP', k, at), [`${y} ATP Tour`, `${y - 1} ATP Tour`]],
    ['tennis-women', 1, (h, k) => tennisIn(h, 'WTA', k, at), [`${y} WTA Tour`, `${y - 1} WTA Tour`]],
    ['golf-women', 1, (h, k) => golfIn(h, 'LPGA Tour', k), [`${y} LPGA Tour`, `${y - 1} LPGA Tour`]],
  ];
  for (const [key, first, read, names] of plans) {
    const old = kept[key], rest = old?.list.length && at - Math.max(...old.list.map((x) => Date.parse(x.at))) > 9 * DAY ? 12 : 3;
    if (old && at - old.read < rest * HOUR) continue;
    let list: Match[] = [];
    for (const page of m < first ? names.slice(1) : names) {
      try { list = read(await pageOf(page, key.startsWith('tennis') ? 'wikitext' : 'text'), +page.slice(0, 4)).filter((x) => Date.parse(x.at) < at + DAY); } catch (e) { log(`${page}: ${(e as Error).message}`); }
      if (list.length) break;
    }
    if (list.length) kept[key] = { read: at, list: list.slice(-3) }; else none.push(key);
  }
  // The men and the women play some tournaments together, and both tours count them.
  const out = Object.values(kept).flatMap((x) => x.list).filter((x, i, l) => !l.slice(0, i).some((y) => y.sport === x.sport && y.league === x.league && Math.abs(Date.parse(y.at) - Date.parse(x.at)) < 3 * DAY));
  log(`Races and golf: ${out.map((x) => `${x.league}: ${x.a} (${x.b}) ${x.at.slice(5, 10)}`).join(' | ') || 'none'}${none.length ? `. Nothing for ${none.join(', ')}` : ''}`);
  return out;
}
