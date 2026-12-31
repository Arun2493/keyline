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
