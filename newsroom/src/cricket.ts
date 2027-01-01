import { hash } from '../../src/lib/text';
import type { Match } from '../../src/types';
import { settings } from './settings';
import { cellText, rowsOf, season, tablesIn } from './tables';
import { pageOf } from './wikimedia';

/**
 * Cricket results as Wikipedia lists them: every match between national teams, and the big leagues, each with its official scorecard.
 * Papers often tell who played well and leave the margin out, so their reports alone would miss half of the matches.
 */
const DAY = 864e5, MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const FULL = new Set(['Australia', 'England', 'India', 'Pakistan', 'South Africa', 'New Zealand', 'Sri Lanka', 'West Indies', 'Bangladesh', 'Afghanistan', 'Ireland', 'Zimbabwe']);
/** The last day of "26–30 December" or "31 October – 4 November 2026". Ten in the morning in London is the same day nearly everywhere. */
function lastDay(text: string, year: (month: number) => number): number {
  const m = new RegExp(`(\\d{1,2})\\s+(${MONTHS.join('|')})(?:\\s+(\\d{4}))?\\s*$`).exec(text.trim());
  if (!m) return NaN;
  const month = MONTHS.indexOf(m[2]);
  return Date.UTC(m[3] ? +m[3] : year(month + 1), month, +m[1], 10);
}
/** "India by 17 runs", "Adelaide Strikers won by 64 runs (DLS method)", "Match drawn" */
function outcome(text: string, one: string, two: string): { a: string; b: string; how: string } | undefined {
  const t = text.replace(/\((?:DLS|D\/L|Duckworth)[^)]*\)/gi, '').replace(/\s+/g, ' ').trim(), by = /^(.+?)(?: women)?(?: won)? by (an innings(?: and \d+ runs?)?|\d+ (?:runs?|wickets?))/i.exec(t), over = /([\p{L}' ]+?) (?:won|win)(?: in| on)? (?:the |a )?(?:super over|eliminator|bowl[- ]?out)/iu.exec(t);
  const other = (w: string) => (w === one ? two : w === two ? one : undefined), won = (by?.[1] ?? over?.[1] ?? '').replace(/^.*\(/, '').trim(), lost = other(won);
  if (by || over) return lost ? { a: won, b: lost, how: by ? `by ${by[2].toLowerCase()}` : 'after a Super Over' } : undefined;
  if (/\bdrawn?\b/i.test(t)) return { a: one, b: two, how: 'draw' };
  return /\btied?\b/i.test(t) ? { a: one, b: two, how: 'tie' } : undefined;
}

/** The page lists each tour under its name, like "England in South Africa", with one row for every match. */
export function internationals(html: string, at: number, year: (month: number) => number): Match[] {
  const out: Match[] = [];
  for (const part of html.split(/<h3\b[^>]*>/).slice(1)) {
    const title = cellText(part.split('</h3>')[0]);
    if (/under-?\d\d|\bU-?\d\d\b|rising stars|emerging/i.test(title)) continue;
    const pair = /^(.+?)(?: women)? (?:in|against|v) (?:the )?(.+?)(?: in (?:the )?.+)?$/i.exec(title);
    for (const table of tablesIn(part)) {
      let head: string[] = [];
      for (const r of rowsOf(table)) {
        const cells = r.map((c) => c.text);
        if (/^No\.?$/i.test(cells[0] ?? '') && cells.some((c) => /^Result$/i.test(c))) { head = cells.map((c) => c.toLowerCase()); continue; }
        if (!head.length || r.length < head.length) continue;
        const cell = (name: string) => cells[head.indexOf(name)] ?? '', label = cells[0], result = cell('result'), when = lastDay(cell('date'), year);
        if (!/^W?(?:Test|ODI|T20I)\s?\d+/.test(label) || !result || !(at - when < 11 * DAY) || when - at > DAY) continue;
        const one = head.includes('team 1') ? cell('team 1') : pair?.[2] ?? '', two = head.includes('team 2') ? cell('team 2') : pair?.[1] ?? '', o = one && two ? outcome(result, one, two) : undefined;
        if (!o) continue;
        const kind = /ODI/.test(label) ? 'One-day match' : /T20I/.test(label) ? 'T20' : 'Test match', women = label.startsWith('W'), link = /href="(https:\/\/[^"]+)"/.exec(r[0].html)?.[1];
        out.push({ id: hash(`cricket ${label}`), sport: 'cricket', league: `${kind}${women ? ', women' : ''}`, ...o, at: new Date(when).toISOString(), url: link ?? 'https://www.espncricinfo.com/live-cricket-score', by: 'ESPNcricinfo', n: FULL.has(o.a) && FULL.has(o.b) ? 4 : 1 });
      }
    }
  }
  return out;
}

/** The parts of a template, without cutting through links and templates inside them. */
function partsOf(body: string): Map<string, string> {
  const out = new Map<string, string>();
  let depth = 0, from = 0;
  const add = (t: string) => { const i = t.indexOf('='); if (i > 0) out.set(t.slice(0, i).trim().toLowerCase(), t.slice(i + 1).trim()); };
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === '{{' || two === '[[') { depth++; i++; } else if (two === '}}' || two === ']]') { depth--; i++; } else if (body[i] === '|' && depth <= 0) { add(body.slice(from, i)); from = i + 1; }
  }
  add(body.slice(from));
  return out;
}
const bare = (t: string) => t.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s*([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s*\(H\)/g, '').replace(/\s+/g, ' ').trim();
/** "9/123 (20 overs)" in Australia and "123/9" everywhere else. All out is only the runs. */
export function runs(t: string): string | undefined {
  const m = /(\d{1,3})(?:\s?[/–-]\s?(\d{1,3}))?/.exec(bare(t));
  if (!m) return undefined;
  const [r, w] = m[2] === undefined ? [+m[1], 10] : +m[1] <= 10 && +m[2] > 10 ? [+m[2], +m[1]] : [+m[1], +m[2]];
  return w >= 10 ? String(r) : `${r}/${w}`;
}
/** The match boxes of a league's page. */
export function leagueMatches(text: string, league: string, at: number): Match[] {
  const out: Match[] = [];
  for (const m of text.matchAll(/\{\{\s*Single-innings cricket match\s*\|/gi)) {
    let depth = 1, i = m.index + 2;
    for (; i < text.length && depth; i++) { const two = text.slice(i, i + 2); if (two === '{{') { depth++; i++; } else if (two === '}}') { depth--; i++; } }
    const p = partsOf(text.slice(m.index + m[0].length, i - 2)), get = (k: string) => bare(p.get(k) ?? ''), when = lastDay(get('date'), () => new Date(at).getUTCFullYear()), one = get('team1'), two = get('team2'), o = one && two && get('result') ? outcome(get('result'), one, two) : undefined;
    if (!o || !(at - when < 11 * DAY) || when - at > DAY) continue;
    const link = /https:\/\/[^\s\]]+/.exec(p.get('report') ?? '')?.[0], s1 = runs(p.get('score1') ?? ''), s2 = runs(p.get('score2') ?? '');
    out.push({ id: hash(`cricket ${league} ${when} ${one} ${two}`), sport: 'cricket', league, ...o, ...(s1 && s2 ? { xs: o.a === one ? s1 : s2, ys: o.a === one ? s2 : s1 } : {}), at: new Date(when).toISOString(), url: link ?? 'https://www.espncricinfo.com/live-cricket-score', by: 'ESPNcricinfo', n: 4 });
  }
  return out;
}

const PLANS: { league: string; page: (y: number, m: number) => string; months: number[] }[] = [
  { league: 'Big Bash League', page: (y, m) => `${season(y, m)} Big Bash League season`, months: [12, 1, 2] },
  { league: 'Big Bash League, women', page: (y, m) => `${season(y, m)} Women's Big Bash League season`, months: [10, 11, 12] },
  { league: 'SA20', page: (y, m) => `${m > 6 ? y + 1 : y} SA20`, months: [12, 1, 2] },
  { league: 'ILT20', page: (y) => `${y} International League T20`, months: [11, 12, 1, 2] },
  { league: 'IPL', page: (y) => `${y} Indian Premier League`, months: [3, 4, 5, 6] },
  { league: 'PSL', page: (y) => `${y} Pakistan Super League`, months: [2, 3, 4, 5] },
  { league: 'IPL, women', page: (y) => `${y} Women's Premier League (cricket)`, months: [1, 2, 3] },
  { league: 'The Hundred', page: (y) => `${y} The Hundred season`, months: [7, 8] },
  { league: 'CPL', page: (y) => `${y} Caribbean Premier League`, months: [8, 9, 10] },
];

export async function cricketResults(at: number, log: (s: string) => void): Promise<Match[]> {
  if (!settings.daily) return [];
  const now = new Date(at), y = now.getUTCFullYear(), m = now.getUTCMonth() + 1, out: Match[] = [], none: string[] = [];
  // One page for the summer of the north, and one that goes over the New Year.
  const first = m >= 9 ? y : y - 1, pages: [string, (month: number) => number][] = [];
  if (m >= 9 || m <= 5) pages.push([`International cricket in ${first}–${String(first + 1).slice(2)}`, (k) => (k >= 9 ? first : first + 1)]);
  if (m >= 4 && m <= 10) pages.push([`International cricket in ${y}`, () => y]);
  for (const [page, year] of pages) try { const l = internationals(await pageOf(page), at, year); out.push(...l); if (!l.length) none.push(page); } catch (e) { none.push(`${page}: ${(e as Error).message}`); }
  for (const p of PLANS.filter((x) => x.months.includes(m))) try { const l = leagueMatches(await pageOf(p.page(y, m), 'wikitext'), p.league, at); out.push(...l); if (!l.length) none.push(p.league); } catch (e) { none.push(`${p.league}: ${(e as Error).message}`); }
  log(`Cricket: ${out.length} results from the lists${none.length ? `. Nothing in ${none.join(', ')}` : ''}`);
  return out;
}
