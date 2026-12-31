import nlp from 'compromise';
import gazetteer from '../../src/data/gazetteer.json';
import places from '../../src/data/places.json';
import { COUNTRIES, countryName, isCountry, isLarge, placesIn, regionOf } from '../../src/lib/geo';
import { sentences, wordCount } from '../../src/lib/text';
import type { Game, Round, Story } from '../../src/types';
import type { State } from './state';

/**
 * The daily map game: five headlines of the day without the name of their country. Where did it happen?
 * It is the same for everybody and stays the same all day, so friends can compare. Nobody plays with the pain of others: no story
 * of death, violence, illness or crime is ever in it.
 */
const GRIM = /\b(kill\w*|dead\w*|death\w*|die[sd]?|dying|murder\w*|homicid\w*|attack\w*|assault\w*|war|wars|warfare|strikes?|struck|bomb\w*|blast\w*|explo\w+|shoot\w*|shot|gun\w*|weapon\w*|arms|missiles?|drones?|military|army|troops|soldiers?|rebels?|militant\w*|terror\w*|jihad\w*|massacre\w*|genocid\w*|coup|crash\w*|collision|collaps\w+|victims?|hostages?|kidnap\w*|abduct\w*|missing|trapped|suicid\w*|rap(e|ed|ist)|sexual\w*|abus\w*|traffick\w*|slave\w*|castrat\w*|mutilat\w*|genital|earthquakes?|quake|floods?|flooding|cyclone|hurricane|typhoon|landslide|mudslide|avalanche|wildfires?|fires?|famine|hunger|starv\w*|drought|ebola|cholera|virus|outbreak|epidemic|cancer|disease|injur\w*|wounded|hospitali[sz]ed|prison\w*|jail\w*|detain\w*|detention|arrest\w*|crim(e|es|inal)|police|court|trial|lawsuit|sentenc\w+|convict\w*|charg(ed|es)|corrupt\w*|fraud|launder\w*|scandal|hack\w*|cyber\w*|deport\w*|expel\w*|expul\w*|refugees?|migrants?|evacuat\w*|protest\w*|riot\w*|clash\w*|sanction\w*|crisis|emergenc\w*|tragedy|flu|outbreaks|oct(?:\.|ober)? 7|occup\w+|settlers?|genocide|nuclear|mourn\w*|funeral|laid to rest|condolence\w*|accus\w*|racis\w*|hate|drug\w*|autism|disab\w*)\b/i;
/** What makes somebody want to know where that was. */
const CHARM = /\b(first|oldest|youngest|largest|smallest|biggest|longest|tallest|highest|fastest|rare|record|world['’]?s?|ancient|traditional|festival|carnival|recipes?|dish|foods?|coffee|tea|bread|cake|wine|beer|eggs?|fruit|palms?|trees?|forests?|whales?|elephants?|gorillas?|lions?|tigers?|birds?|fish\w*|cows?|sheep|goats?|horses?|dogs?|cats?|museums?|temples?|islands?|desert|mountains?|volcano\w*|rivers?|lakes?|national park|languages?|words?|songs?|music|dance|films?|poets?|artists?|invent\w*|discover\w*|schools?|students?|woman|girls?|boys?|villages?|football|cricket|swim\w*|marathon|run|medals?|king|queen|ferry|trains?|railway|bridge|balloon|pilot|robots?|satellites?|moon|ship|cruise|champions?|wins?|won|crowned|national|new year|holiday|tourist\w*|visitors)\b/gi;
const DULL = /\b(minister|government|parliament|president|bill|budget|gdp|inflation|tax\w*|tariffs?|bank|bond|stocks?|shares?|inks?|signs?|agreement|talks|summit|meeting|calls? (for|on)|urges?|statement|says|warns?|denies|elections?|voters?|opposition|bids?|tender|editorial|opinion)\b/gi;

const WORDS = gazetteer as unknown as Record<string, string>, TOWNS = (places as unknown as { c: Record<string, string> }).c;
const bare = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’ʻ]/g, "'").toLowerCase().replace(/'s$/, '').replace(/[.,'-]+$/, '');
/** Other names of countries. Any other word that leads to one is for its people or its things: Kenyan, Greek, Thai. */
const ALSO = /^(america|united states|usa?|britain|great britain|uk|england|scotland|wales|northern ireland|uae|emirates|turkey|turkiye|holland|burma|czech republic|ivory coast|dr ?c(?:ongo)?|congo|swaziland|macedonia|cape verde|east timor|bosnia|vatican city|the gambia|the bahamas|micronesia|samoa|korea)$/;
/** "Trump" leads to a country as well, but with him it is politics and no game. */
const PERSON = /^(trump|biden|vance|rubio|putin|lavrov|zelensk\w+|xi|modi|netanyahu|erdogan|macron|merz|starmer|burnham|khamenei|maduro|milei|lula|kim|orban|meloni|carney|trudeau|albanese|ramaphosa|tinubu|ruto|kagame|museveni|diaz-canel|petro|sheinbaum|marcos|takaichi|ishiba|prabowo|anwar|hasina|yunus|sharif|munir|kremlin|white house|pentagon|congress|fed)\b/;
/** Puts "this country" where the name of the country, one of its towns or its people stood. Undefined when it cannot be hidden. */
export function hide(title: string, iso: string): string | undefined {
  if (!COUNTRIES[iso]) return undefined;
  const own = bare(countryName(iso)), towns = new Set((TOWNS[iso] ?? '').split('\n').slice(0, 400).map((l) => bare(l.split('|')[0])).filter((n) => n.length > 3));
  const w = [...title.matchAll(/[\p{L}\p{M}'’.-]+/gu)], names = new Set([own, ...own.split(' and ')]);
  let out = '', at = 0, hidden = 0;
  const long = title.match(/\p{L}{4,}/gu) ?? [], loud = long.filter((x) => /^\p{Lu}/u.test(x)).length > long.length * 0.8, plain = (t: string) => (loud ? t.toLowerCase() : t);
  for (let i = 0; i < w.length; i++) {
    let n = Math.min(5, w.length - i);
    for (; n > 0; n--) { const name = w.slice(i, i + n).map((x) => bare(x[0])).join(' '); if (names.has(name) || WORDS[name] === iso || (towns.has(name) && /^\p{Lu}/u.test(w[i][0]))) break; }
    if (!n) continue;
    const from = w[i].index!, last = w[i + n - 1], to = last.index! + last[0].length, name = w.slice(i, i + n).map((x) => bare(x[0])).join(' '), next = title.slice(to);
    if (PERSON.test(name)) return undefined;
    const owns = /['’]s?$/.test(last[0]), kind = !names.has(name) && !towns.has(name) && !ALSO.test(name);
    // In "the Great Ethiopian Run" it is a part of a longer name.
    if (kind && i && /^\p{Lu}/u.test(w[i - 1][0]) && /^\s+\p{Lu}/u.test(next) && !loud && title.slice(w[i - 1].index! + w[i - 1][0].length, from) === ' ') return undefined;
    // "New Zealand great Kane Williamson" is "this country's great", but "New Zealand opens" has a verb.
    const thing = !kind && !owns && /^\s+\p{L}/u.test(next) && !towns.has(name) && nlp(`They ${plain(next.trim())}`).terms().eq(1).has('(#Noun|#Adjective)') && nlp(plain(title)).match(`${plain(last[0]).replace(/[^\p{L}]/gu, '')} .`).terms().eq(1).has('(#Noun|#Adjective)');
    // "a Kenyan farmer" is "this country's farmer", and "Kenyans" are "people of this country".
    let before = title.slice(at, from), word = owns || thing ? "this country's" : 'this country';
    if (kind && /^\s+\p{L}/u.test(next) && !/[^s]s$/.test(name)) { word = "this country's"; before = before.replace(/\b(an?|the)\s+$/i, '').replace(/(\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|dozens|hundreds))\s+$/i, '$1 of '); }
    else if (kind && /s$|ese$|ish$|ch$/.test(name)) word = 'people of this country';
    else before = before.replace(/\bthe\s+$/i, '');
    out += before + (!out && !before.trim() ? word.replace(/^./, (c) => c.toUpperCase()) : word);
    at = to; hidden++; i += n - 1;
  }
  out = (out + title.slice(at)).replace(/(this country(?:'s)?)(?:,? (?:and )?this country(?:'s)?)+/gi, '$1');
  return !hidden || placesIn(out).length ? undefined : out;
}

/** How good a headline is as a question. Undefined: not for a game. */
function worth(s: Story): Round & { points: number } | undefined {
  const iso = s.countries[0], text = `${s.headline} ${sentences(s.summary)[0] ?? ''}`;
  if (!iso || !isCountry(iso) || s.topic === 'politics' || GRIM.test(text) || /[?|]|^\W/.test(s.headline) || wordCount(s.headline) < 6 || wordCount(s.headline) > 16) return undefined;
  const lands = placesIn(s.headline);
  if (lands.some((x) => x !== iso) || (!lands.length && s.countries.length > 1)) return undefined;
  const hidden = hide(s.headline, iso);
  // The rest has to say something: "This country faces changes" could be anywhere.
  if (!hidden || (hidden.match(/\p{L}{4,}/gu) ?? []).length < 6 || /this country.*this country/i.test(hidden)) return undefined;
  const points = (s.headline.match(CHARM) ?? []).length * 2 - (s.headline.match(DULL) ?? []).length * 1.6 + (/^(culture|science|climate|travel|food|entertainment|sport|life)$/.test(s.topic) ? 1.2 : 0) + (s.picture ? 0.4 : 0) - Math.abs(wordCount(s.headline) - 11) * 0.08;
  return { id: s.id, iso, text: hidden, headline: s.headline, outlet: s.sources[0]?.outlet ?? '', url: s.sources[0]?.url ?? '', points };
}

const ROUNDS = 5, FIRST_DAY = Date.UTC(2026, 11, 31);
export const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);

/** Today's game. The first edition of a day makes it, and the later ones leave it alone. */
export function gameFor(stories: Story[], state: State, at: number, log: (s: string) => void): Game | undefined {
  const day = dayOf(at), old = state.game;
  if (old?.game.day === day) return old.game;
  const past = (old?.past ?? []).slice(-35), seen = new Set(past), all = new Map<string, Round & { points: number }>();
  for (const s of stories) { const r = worth(s); if (r && !(all.get(r.iso) && all.get(r.iso)!.points >= r.points)) all.set(r.iso, r); }
  const list = [...all.values()].sort((a, b) => Number(seen.has(a.iso)) - Number(seen.has(b.iso)) || b.points - a.points), picked: typeof list = [];
  // From as many parts of the world as there are, and not only from the large countries.
  for (const most of [1, 2, 5]) for (const r of list) {
    if (picked.length === ROUNDS || picked.includes(r) || r.points < 0.5) continue;
    if (picked.filter((x) => regionOf(x.iso) === regionOf(r.iso)).length < most) picked.push(r);
  }
  if (picked.length < ROUNDS) { log(`Map game: only ${picked.length} good headlines for ${day}, so there is no new one`); return old?.game; }
  // The large countries come first. It gets harder towards the end.
  picked.sort((a, b) => Number(isLarge(b.iso)) - Number(isLarge(a.iso)) || b.points - a.points);
  const game: Game = { day, n: Math.round((Date.parse(day) - FIRST_DAY) / 864e5), rounds: picked.map(({ points: _, ...r }) => r) };
  state.game = { game, past: [...past, ...picked.map((r) => r.iso)] };
  log(`Map game ${game.n} for ${day}: ${game.rounds.map((r) => `${COUNTRIES[r.iso].name}: ${r.text}`).join(' | ')}`);
  return game;
}
