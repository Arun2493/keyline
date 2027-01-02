import { even, hash, sentences } from './text';

/** A language of the app: its code, its name in the language itself, and its English name. */
export interface Tongue { code: string; own: string; name: string }
/** The most spoken languages of the world, and four more of India. */
export const TONGUES: Tongue[] = [
  { code: 'en', own: 'English', name: 'English' }, { code: 'zh', own: '中文', name: 'Chinese' }, { code: 'hi', own: 'हिन्दी', name: 'Hindi' },
  { code: 'es', own: 'Español', name: 'Spanish' }, { code: 'ar', own: 'العربية', name: 'Arabic' }, { code: 'fr', own: 'Français', name: 'French' },
  { code: 'bn', own: 'বাংলা', name: 'Bengali' }, { code: 'pt', own: 'Português', name: 'Portuguese' }, { code: 'ru', own: 'Русский', name: 'Russian' },
  { code: 'id', own: 'Bahasa Indonesia', name: 'Indonesian' }, { code: 'de', own: 'Deutsch', name: 'German' }, { code: 'ja', own: '日本語', name: 'Japanese' },
  { code: 'te', own: 'తెలుగు', name: 'Telugu' }, { code: 'ta', own: 'தமிழ்', name: 'Tamil' }, { code: 'ml', own: 'മലയാളം', name: 'Malayalam' },
];
/** Where a language is at home, the country with the most readers first. Who chooses the language gets the important news from there. */
export const HOMES: Record<string, string[]> = {
  hi: ['IN'], te: ['IN'], ta: ['IN', 'LK'], ml: ['IN'], bn: ['BD', 'IN'], id: ['ID'], ja: ['JP'], zh: ['CN', 'TW', 'HK', 'SG'],
  es: ['MX', 'ES', 'CO', 'AR', 'PE', 'VE', 'CL', 'EC', 'GT', 'CU', 'DO', 'BO', 'HN', 'SV', 'NI', 'CR', 'PY', 'PA', 'UY', 'PR'], pt: ['BR', 'PT', 'AO', 'MZ', 'CV'],
  fr: ['FR', 'CD', 'CI', 'CM', 'SN', 'BE', 'CH', 'ML', 'BF', 'MG', 'TN'], de: ['DE', 'AT', 'CH'], ru: ['RU', 'KZ', 'BY', 'KG'],
  ar: ['EG', 'SA', 'IQ', 'MA', 'DZ', 'SD', 'YE', 'SY', 'AE', 'JO', 'TN', 'LY', 'LB', 'PS', 'OM', 'KW', 'QA', 'BH'],
};
/** The home of a language for this reader: the own country when the language is spoken there. */
export const homeFor = (code: string, phone?: string): string | undefined => { const l = HOMES[code]; return l && (phone && l.includes(phone) ? phone : l[0]); };
export const tongueOf = (code?: string) => TONGUES.find((t) => t.code === code);
/** The first language of the phone that the app speaks. */
export const phoneTongue = (list: readonly (string | undefined)[]) => list.map((l) => l?.toLowerCase().split(/[-_]/)[0]).find((l) => l && tongueOf(l)) ?? 'en';

/**
 * What the newsroom sends for one language: `ui` has the words of the app itself, by their English text, and `lines` the sentences
 * of the news, by the hash of the English sentence. A slot such as {} stands for a name and {#} for a number. The translation
 * says with {1} and {2} where they go.
 */
export interface Table { code: string; at: string; /** Only the words of the app and of the first stories. */ part?: true; ui: Record<string, string>; lines: Record<string, string> }
interface Words { code: string; at: string; ui: Map<string, string>; lines: Map<string, string>; slots: { re: RegExp; to: string; keys: string; loose: boolean }[] }

const SLOT = /\{#?\}/g;
const NUMBER = '(\\d[\\d.,:/]*)', NAME = '(.+?)';
let words: Words | undefined;
const memo = new Map<string, string>();
/** Texts that had no translation. Only the tests look at this. */
export const missed = new Set<string>();

export const tongue = () => words?.code ?? 'en';
export function speak(t?: Table) {
  memo.clear();
  missed.clear();
  if (!t || t.code === 'en') { words = undefined; return; }
  const ui = new Map(Object.entries(t.ui)), slots: Words['slots'] = [];
  for (const [key, to] of ui) {
    const parts = key.split(SLOT);
    if (parts.length < 2) continue;
    const kinds = key.match(SLOT)!;
    slots.push({ re: new RegExp(`^${parts.map((p, i) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (i < kinds.length ? (kinds[i] === '{#}' ? NUMBER : NAME) : '')).join('')}$`), to, keys: parts.join(''), loose: kinds.includes('{}') && !/“$/.test(parts[0]) && parts.join('').replace(/[^A-Za-z]/g, '').length < 9 });
  }
  // The one with the most words of its own comes first.
  slots.sort((a, b) => b.keys.length - a.keys.length);
  words = { code: t.code, at: t.at, ui, lines: new Map(Object.entries(t.lines)), slots };
}

const LETTERS = /[A-Za-z]/;
/** Chinese and Japanese have no spaces between sentences. */
const gap = () => (words && /^(zh|ja)$/.test(words.code) ? '' : ' ');
const known = (text: string): string | undefined => words!.ui.get(text) ?? words!.lines.get(hash(text));

/** "San Francisco", "BBC News" and "1 January" look like names. "the archives of a museum" does not. */
const nameLike = (t: string) => t.length < 60 && t.split(/\s+/).every((w) => /^[^a-z]/.test(w) || /^(of|the|and|de|la|le|el|al|du|da|do|von|van|in|on|for|to|at)$/.test(w) || /^(am|pm|mph|km|mm|h)[/.]?/.test(w));
/** A text with a name or a number in it: "{#} h ago". */
function fill(text: string, whole = false): string | undefined {
  if (text.length < 260) for (const s of words!.slots) {
    if (whole && !/[.!?] |, /.test(s.keys)) continue;
    const m = s.re.exec(text);
    // "From {}" would also fit a whole English sentence. Half of it in another language is worse than none.
    if (m && (!s.loose || m.slice(1).every((x) => !LETTERS.test(x) || (!/: |[a-z][.!?] /.test(x) && (nameLike(x) || tr(x) !== x))))) return s.to.replace(/\{(\d)\}/g, (_, n) => tr(m[+n] ?? ''));
  }
  return undefined;
}
function look(text: string): string | undefined {
  const w = words!, whole = known(text);
  if (whole) return whole;
  // "Nothing yet from Africa, Asia or the Middle East." has one place for a name, and three names in it.
  const many = /(?:the )?[A-Z][\p{L}-]*(?: [A-Z][\p{L}-]*)*(?:, (?:the )?[A-Z][\p{L}-]*(?: [A-Z][\p{L}-]*)*)+ (?:and|or) (?:the )?[A-Z][\p{L}-]*(?: [A-Z][\p{L}-]*)*/u.exec(text)?.[0];
  if (many && many !== text && tr(many) !== many) { const one = fill(text.replace(many, 'Qqq')); if (one?.includes('Qqq')) return one.replace('Qqq', () => tr(many)); }
  // "Asia: the headline.", as the pages of the recap say it. The part of the world must be known, or it is the beginning of a sentence.
  const region = /^([^:.]{3,34}): (.+)$/.exec(text), part = region && w.ui.get(region[1]), rest1 = part && look(region![2]);
  if (rest1) return `${part}${w.code === 'zh' || w.code === 'ja' ? '：' : ': '}${rest1}`;
  // "The headline." when only "The headline" is known.
  if (/\.$/.test(text)) { const bare = known(text.slice(0, -1)) ?? (/[^.]\.$/.test(text) ? fill(text.slice(0, -1)) : undefined); if (bare) return /[.!?。।؟！？]$/.test(bare) ? bare : `${bare}${w.code === 'zh' || w.code === 'ja' ? '。' : /^(hi|bn)$/.test(w.code) ? '।' : '.'}`; }
  // "Trump bans money transfers from U.S", when a page cut off the stop
  const closed = /[A-Za-z]$/.test(text) ? known(`${text}.`) : undefined;
  if (closed) return closed.replace(/[.。।]$/, '');
  // "The words of somebody" in quotation marks
  const quote = /^([“"‘])([^“”]{12,})([”"’])$/.exec(text), inside = quote && look(quote[2]);
  if (inside) return `${quote![1]}${inside}${quote![3]}`;
  // "Photo: Reuters. Opens its page." is one text with a name in it, and not two.
  const form = fill(text, true);
  if (form) return form;
  const list = sentences(text);
  if (list.length > 1) {
    // "Man Utd 2, Sunderland 0." is the same in every language.
    // Two sentences that belong together are often one text of the app: "Strong. Can do damage near the centre."
    const out: string[] = [];
    for (let i = 0; i < list.length;) {
      let n = Math.min(3, list.length - i), got: string | undefined;
      for (; n > 0 && !got; n--) { const t = list.slice(i, i + n).join(' '); got = n > 1 ? (n < list.length ? known(t) : undefined) : LETTERS.test(t) ? look(t) ?? (nameLike(t) ? t : undefined) : t; if (got) i += n; }
      if (!got) break;
      out.push(got);
      if (i >= list.length) return out.join(gap());
    }
  }
  // "Nairobi, Kenya", "Australia and the Pacific, 24 stories" and "Opinion, Kenya, 2 h ago"
  const parts = text.split(', '), comma = w.code === 'ar' ? '، ' : w.code === 'zh' || w.code === 'ja' ? '、' : ', ';
  const bits = parts.length > 1 && parts.length < 12 && parts.every((p) => p.length < 40) ? parts.map((p) => w.ui.get(p) ?? fill(p)) : [];
  if (bits.length && bits.every(Boolean)) return bits.join(comma);
  const slot = fill(text);
  if (slot) return slot;
  // "Ukraine and Russia" and "Africa, Asia or the Middle East", when all of them are known.
  const each = (t: string) => { const l = t.split(', ').map((p) => w.ui.get(p) ?? w.ui.get(p.replace(/^The /, 'the '))); return l.every(Boolean) ? l.join(w.code === 'ar' ? '، ' : w.code === 'zh' || w.code === 'ja' ? '、' : ', ') : undefined; };
  for (const word of ['and', 'or']) {
    const pair = text.length < 110 ? new RegExp(`^(.+) ${word} (.+)$`).exec(text) : null, two = pair && [each(pair[1]), each(pair[2])], both = w.ui.get(`{} ${word} {}`);
    if (two?.[0] && two[1] && both) return both.replace('{1}', () => two[0]!).replace('{2}', () => two[1]!);
  }
  // "Asia: the headline." and "37 flights set to take off", as the pages of the recap say it
  const named = /^([^:.]{3,34}): (.+)$/.exec(text), before = named && (w.ui.get(named[1]) ?? (nameLike(named[1]) ? named[1] : undefined)), after = before && look(named![2]);
  if (after) return `${before}${w.code === 'zh' || w.code === 'ja' ? '：' : ': '}${after}`;
  const sum = /^(\D?[\d.,]+[%°]?) (.{12,})$/.exec(text), rest = sum && known(sum[2]);
  if (rest) return `${sum![1]} ${rest}`;
  if (bits.some(Boolean)) return parts.map((p, i) => bits[i] ?? p).join(comma);
  return undefined;
}

/** The text in the language of the reader. What has no translation stays as it is. */
export function tr(text: string): string {
  if (!words || !text || !LETTERS.test(text)) return text;
  let out = memo.get(text);
  if (out === undefined) {
    const core = text.trim(), found = look(core);
    if (!found && missed.size < 3000) missed.add(core);
    out = found ? text.replace(core, () => found) : text;
    if (memo.size > 6000) memo.clear();
    memo.set(text, out);
  }
  return out;
}

/** Parts that are read aloud one after the other, each with a stop behind it: a headline, and then "To read". */
export function said(...parts: (string | undefined | false)[]): string {
  const stop = words?.code === 'zh' || words?.code === 'ja' ? '。' : words && /^(hi|bn)$/.test(words.code) ? '।' : '.';
  return parts.flatMap((p) => { const t = p ? tr(p).trim() : ''; return t ? [/[.!?।॥。！？؟…]["”’»」』)]*$/.test(t) ? t : `${t}${stop}`] : []; }).join(' ');
}

/** True when the text can be shown in the language of the reader. Names, numbers and texts in the letters of that language always can. */
export function speaks(text?: string | null): boolean {
  if (!words || !text || !LETTERS.test(text)) return true;
  // "Luiz Inácio Lula da Silva" and "BBC News" are the same in every language.
  return tr(text) !== text || known(text.trim()) !== undefined || nameLike(text.trim());
}
/** Which words are on the screen right now: the language, and the edition they belong to. */
export const stamp = () => (words ? `${words.code} ${words.at}` : 'en');

/** Words that begin a new part of a sentence, for where no comma stands. */
const TURN = /\s(?=(?:que|cuando|mientras|después|donde|porque|aunque|tras|qui|quand|lorsque|alors|après|où|pour|quando|enquanto|depois|onde|embora|após|dass|während|nachdem|weil|obwohl|um|yang|ketika|saat|setelah|karena|meskipun|untuk|bahwa|который|которая|которые|когда|чтобы|после|कि|जो|जब|जबकि|क्योंकि|ताकि|जिसमें|जिसे|जिससे|और|الذي|التي|الذين|عندما|بينما|بعد|حيث|لأن|যা|যখন|কারণ|এবং|যে)\s)/g;
const places = (out: string, re: RegExp) => [0, ...[...out.matchAll(re)].map((m) => m.index + m[0].length), out.length];
/**
 * When the text is one long sentence, its key line is a part of it, and a translation does not say which. Between commas the order is nearly
 * always the same, so the part that stands at the same place gets the highlighter. Where nothing ends near that place, there is none.
 */
function partLike(out: string, from: number, to: number): string {
  const bare = (t: string) => t.trim().replace(/[\s,،;؛:、，；：–—.。।؟-]+$/, '');
  // All of it is the key line, in English as well.
  if (from < 0.08 && to > 0.9) return out.length < 260 ? bare(out) : '';
  const commas = places(out, /[,،;؛:](?=\s)|[、，；：](?!\d)|\s[–—-](?=\s)/g);
  for (const stops of [commas, [...commas, ...places(out, TURN)]]) {
    const near = (x: number) => stops.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)), a = near(from * out.length), b = near(to * out.length), size = (b - a) / out.length;
    if (b <= a || size < 0.16 || size > 0.86 || Math.abs(b - to * out.length) > out.length * 0.2 || Math.abs(a - from * out.length) > out.length * 0.15) continue;
    const part = bare(out.slice(a, b));
    // Half of a quotation looks like a mistake.
    if (even(part)) return part;
  }
  return '';
}

/** A summary with its key line. In another language that is the sentence with the key line in it, or the part of it that stands at the same place. */
export function trKey(text: string, key?: string): { text: string; key: string } {
  const out = tr(text), i = key ? text.indexOf(key) : -1;
  if (out === text || i < 0) return { text: out, key: i < 0 ? '' : key! };
  let at = 0;
  const end = i + key!.length, hit = sentences(text).map((x) => { const from = text.indexOf(x, at); at = from + x.length; return { x, from, to: at }; }).filter((h) => h.from < end - 1 && h.to > i + 1);
  const line = hit.map((h) => tr(h.x)).join(gap());
  if (!line || line === out || !out.includes(line)) return { text: out, key: partLike(out, i / text.length, end / text.length) };
  // A long sentence of which only a part is the key line.
  const { from, to } = hit[0], part = hit.length === 1 && key!.length < (to - from) * 0.8 ? partLike(line, Math.max(0, i - from) / (to - from), (end - from) / (to - from)) : '';
  return { text: out, key: part || line };
}

/** Letters that our typefaces do not have. There the phone's own typeface steps in. */
export const FOREIGN = /[\u0370-\u1CFF\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFFDC]/;
/** Scripts with signs above and below the line need more room between lines. */
export const HIGH = /[\u0600-\u06FF\u0900-\u0DFF]/;
export const LEFTWARD = /[\u0590-\u08FF]/;
export const roomFor = (text: string) => (HIGH.test(text) ? 1.13 : 1);
