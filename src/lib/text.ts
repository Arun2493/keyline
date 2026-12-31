const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
  ndash: '–', mdash: '—', hellip: '…', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', deg: '°', pound: '£',
  euro: '€', yen: '¥', cent: '¢', times: '×', frac12: '½', eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', aacute: 'á',
  agrave: 'à', acirc: 'â', auml: 'ä', atilde: 'ã', aring: 'å', ccedil: 'ç', iacute: 'í', icirc: 'î', iuml: 'ï', ntilde: 'ñ',
  oacute: 'ó', ocirc: 'ô', ouml: 'ö', otilde: 'õ', oslash: 'ø', uacute: 'ú', ucirc: 'û', uuml: 'ü', szlig: 'ß',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (all, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : ' ';
    }
    return NAMED[code] ?? NAMED[code.toLowerCase()] ?? all;
  });
}

/** A whole tag, even when one of its attributes holds ">" or more code. */
const TAG = /<[/!?]?[a-z](?:[^>=]|=\s*"[^"]*"|=\s*'[^']*'|=(?!\s*["']))*>/gi;

const untag = (s: string) => s
  .replace(/<(script|style|figure|figcaption|table)[\s\S]*?<\/\1>/gi, ' ')
  // A paragraph without a full stop would run into the next one, on the page and in the voice.
  .replace(/([a-zA-Z0-9À-ɏ”’"])\s*<\/(?:p|P|h\d|H\d|li|LI|div|DIV)>(?=(?:\s|<[^>]*>|&nbsp;)*["“‘']?[A-ZÀ-Þ])/g, '$1. ')
  .replace(/<(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, ' ')
  .replace(TAG, '')
  .replace(/<[^>]*>/g, '')
  // The site cut its own text in the middle of a tag.
  .replace(/<\/?(p|a|b|i|em|strong|br|div|span|img|figure|ul|ol|li|h\d|iframe|blockquote)\b[^<>]*$/i, '');

/** Turns feed HTML into one clean line of text. */
export function plain(html: string | undefined): string {
  if (!html) return '';
  // The real tags go first: a photo caption can hold code of its own, which must not be unpacked before that.
  let s = untag(String(html));
  if (/&lt;\/?[a-z]/i.test(s)) s = untag(decodeEntities(s));
  s = decodeEntities(decodeEntities(s)).replace(/[\u00ad\u200b-\u200f\u2028\u2029\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  return s
    .replace(/\s*The post .{3,200} (appeared|first appeared) (first )?on .{2,80}\.?$/i, '')
    // "Read more" stands where the site cut its own text, often with the link behind it.
    .replace(/([^\s.!?…,;:"”’')\]])?[\s,;:]*(Continue reading|Read more|Read the full story|Click here)[ .…>»:-]*(https?:\/\/\S+)?\s*$/i, (_, last?: string) => (last ? `${last}…` : ''))
    .replace(/\s*\[(…|\.\.\.)\]/g, '…')
    .replace(/^This (article|story|essay|piece|interview) (originally |first )?(appears|appeared|was (originally |first )?published) in [^.!?]{3,120}\.\s+(?=\S)/i, '')
    .replace(/(^|[.!?…]\s+)(To|For) [^.!?…]{3,90}, click here\.\s*/g, '$1')
    .trim();
}

const ABBR = /(?:\b(?:Mr|Mrs|Ms|Dr|St|Sen|Rep|Gov|Gen|Lt|Col|Prof|Jr|Sr|No|vs|Inc|Ltd|Co|Corp|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec|a\.m|p\.m)|\b[A-Z]|\b[A-Z]\.[A-Z])\.$/;

export function sentences(s: string): string[] {
  const out: string[] = [];
  let start = 0;
  const re = /[.!?…]["”’')\]]*\s+(?=["“‘'(]?[A-Z0-9À-Þ])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const end = m.index + m[0].trimEnd().length;
    const piece = s.slice(start, end);
    if (ABBR.test(piece)) continue;
    out.push(piece.trim());
    start = m.index + m[0].length;
  }
  const rest = s.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

/** Whole sentences up to `max` words. Cuts mid-sentence only when the first one is too long. */
export function shorten(s: string, max = 60): string {
  if (wordCount(s) <= max) return s;
  let out = '';
  for (const part of sentences(s)) {
    if (wordCount(out) + wordCount(part) > max) break;
    out = out ? `${out} ${part}` : part;
  }
  if (wordCount(out) >= 8) return out;
  return `${s.split(/\s+/).slice(0, max).join(' ').replace(/[,;:–—-]+$/, '')}…`;
}

const DAY = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.? \\d{1,2}(?:, \\d{4})?';
const PLACE_FIRST = new RegExp([
  // MOSCOW, December 31. /TASS/. Russia ...
  `^[A-Z][\\p{L}.'’ -]{2,28}, ${DAY}\\.? ?/[A-Z]{2,12}/\\.?\\s*`,
  // Kuala Lumpur, Dec 31 (Bernama) -- Malaysia ...
  `^[A-Z][\\p{L}.'’ -]{2,28}, (?:[\\p{L}. ]{2,24}, )?${DAY}\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:—–]|-{1,2})\\s*`,
  // KYIV, Ukraine (AP) — Russia ... and BEIJING (Reuters) -China ...
  `^[A-Z][A-Z.'’ -]{2,28}(?:, [A-Za-z0-9., ]{2,30})?\\s?\\([^)]{2,30}\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  // RIYADH — A projectile ... and ALBAWABA - Italian ...
  `^[A-Z][A-Z.'’ -]{2,28}(?:, [A-Za-z0-9., ]{2,30})?\\s?(?:[:—–]|-{1,2})\\s+`,
  `^\\([A-Z][^)]{2,24}\\)\\s?(?:[—–]|-{1,2})\\s*`,
].map((x) => `(?:${x})`).join('|') + '', 'u');
/** "WASHINGTON, Dec 31 (Reuters) - " in front of a text says where it was written, not what happened. */
export const noPlace = (s: string) => s.replace(PLACE_FIRST, (all, at: number, text: string) => (/^["“‘']?[\p{Lu}\d]/u.test(text.slice(all.length)) ? '' : all));

const CUT = /\s*(?:…|\.\.\.)(["”’)]?)$/;
/** The line under a photo tells what the photo shows, not what happened. */
export const CAPTION = /\b(is|are|was|were) (seen|pictured|shown|photographed)\b|\bpictured\b|\bin this (photo|picture|image|frame|handout|illustration|screengrab|still|file)\b|\b(photo|picture|image|illustration|photograph)s? (shows?|taken|by|courtesy)\b|^(an? |the )?(\w+ ){0,2}(advertisement|view|man|woman|child|boy|girl|people|visitors?|residents?|protesters?|demonstrators?|soldiers?|supporters?|smoke|signs?|logos?|flags?)\b.*\bon ([A-Z][a-z]+day, )?((January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}|\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)),? \d{4}\.?$/i;
/** A text without the place it was written, without lines from under a photo, and without a last sentence that its site cut off. */
export function tidyText(s: string): string {
  let t = noPlace(s.trim());
  const news = sentences(t).filter((x) => !CAPTION.test(x)).join(' ');
  if (news.length < t.length - 9 && wordCount(news) >= 12) t = noPlace(news);
  if (!CUT.test(t)) return t;
  const kept = sentences(t).slice(0, -1).join(' ');
  return wordCount(kept) >= 12 ? kept : t.replace(CUT, '…$1');
}

const LABEL = '(?:opinion|editorial|comment|commentary|analysis|op-?ed|column|voices|viewpoint|letters?(?: to the editor)?|guest (?:essay|column|post))';
const PERSON = "\\p{Lu}[\\p{L}.'’-]+(?: (?:de|da|di|van|von|bin|al|el|del|la|le|\\p{Lu}[\\p{L}.'’-]*)){1,4}";
const LABELS = new RegExp(`^${LABEL}\\s*[|:–—-]\\s+|\\s*[|–—-]\\s*${LABEL}\\.?$`, 'giu'), WRITER = new RegExp(`(?:\\s*\\|\\s*|,\\s+by:?\\s+)(${PERSON}(?:(?:,| and| &) ${PERSON})*)$`, 'u'), WRITER_BY = new RegExp(`,\\s+By:?\\s+(${PERSON})$`, 'u');
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}]/gu, '') === b.toLowerCase().replace(/[^\p{L}]/gu, '');
/** The title of a view without its label and its writer. Both already stand above it. */
export function viewTitle(title: string, author?: string): { title: string; author?: string } {
  let t = title.trim().replace(LABELS, '').replace(LABELS, ''), by = author;
  const end = WRITER.exec(t) ?? WRITER_BY.exec(t);
  if (end) { t = t.slice(0, end.index); by ??= end[1]; }
  const first = /^([^:]{4,40}):\s+(?=\S)/.exec(t);
  if (first && by && same(first[1], by)) t = t.slice(first[0].length);
  return wordCount(t) >= 2 ? { title: t.trim(), author: by } : { title: title.trim(), author };
}

/** Short, stable id. */
export function hash(s: string): string {
  let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
