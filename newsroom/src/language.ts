/** Tells English from other languages, and cuts text into words for languages written without spaces. */
const ENGLISH = new Set('the of to and in a is for on that with as at by from after his her be are was were will has have had not but over says said who what how new more its it an this their they about into than up out'.split(' '));

export function languageOf(sample: string, hint = 'en'): string {
  const w = sample.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  if (w.length >= 12) {
    const share = w.filter((x) => ENGLISH.has(x)).length / w.length;
    if (share > 0.17) return 'en';
    if (hint === 'en' && share < 0.08) return guess(sample);
  }
  return hint;
}

/** One article in another language among the English ones of its paper: "2 rakyat Malaysia hilang di Nepal ...". Short lines stay as they are. */
export function otherThan(sample: string): string | undefined {
  const w = sample.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  if (w.length < 14) return undefined;
  const share = w.filter((x) => ENGLISH.has(x)).length / w.length, its = share < 0.08 ? guess(sample) : 'en';
  return its === 'en' || (its === 'other' && (w.length < 25 || share > 0.03)) ? undefined : its;
}

function guess(s: string): string {
  const has = (re: RegExp) => (s.match(re)?.length ?? 0) > s.length * 0.15;
  if (has(/[\u3040-\u30ff]/g)) return 'ja';
  if (has(/[\u4e00-\u9fff]/g)) return 'zh';
  if (has(/[\uac00-\ud7af]/g)) return 'ko';
  if (has(/[\u0e00-\u0e7f]/g)) return 'th';
  if (has(/[\u0600-\u06ff]/g)) return 'ar';
  if (has(/[\u0590-\u05ff]/g)) return 'he';
  if (has(/[\u0400-\u04ff]/g)) return 'ru';
  if (has(/[\u0900-\u097f]/g)) return 'hi';
  if (has(/[\u0980-\u09ff]/g)) return 'bn';
  const w = s.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  const score = (list: string) => { const set = new Set(list.split(' ')); return w.filter((x) => set.has(x)).length; };
  const best = Object.entries({
    es: 'el la los las de del que en y por con para una un su', fr: 'le la les des du et en une un dans pour sur est au', de: 'der die das und den von mit für im ist auf ein eine',
    pt: 'o a os as de do da que em e para com uma um não', it: 'il la di che e del della per un una con non', nl: 'de het een van en in op voor met is', id: 'yang di dan ini itu dengan untuk dari ke pada akan telah tidak mereka kepada dalam adalah oleh masih lalu karena kerana manakala menerusi', tr: 've bir bu için ile da de',
  }).map(([k, v]) => [k, score(v)] as const).sort((a, b) => b[1] - a[1])[0];
  return best[1] > w.length * 0.08 ? best[0] : 'other';
}

const SPACELESS = /^(zh|ja|th|km|my|lo)/;
const cutters = new Map<string, Intl.Segmenter>();
export function splitWords(s: string, lang: string): string {
  if (!SPACELESS.test(lang)) return s;
  const code = lang.slice(0, 2);
  let c = cutters.get(code);
  if (!c) cutters.set(code, (c = new Intl.Segmenter(code, { granularity: 'word' })));
  return [...c.segment(s)].filter((x) => x.isWordLike).map((x) => x.segment).join(' ');
}

const ALIAS: Record<string, string> = { arq: 'ar', cnr: 'sr-ME', 'sq-XK': 'sq', gr: 'el' };
const names = new Intl.DisplayNames(['en-GB'], { type: 'language' });
/** "es" becomes "Spanish". Undefined for English and for languages we cannot name. */
export function languageName(code: string): string | undefined {
  if (code === 'en' || code === 'other') return undefined;
  if (/^zh/.test(code)) return 'Chinese';
  if (code === 'cnr') return 'Montenegrin';
  try {
    const n = names.of(ALIAS[code] ?? code);
    return n && n !== code ? n : undefined;
  } catch {
    return undefined;
  }
}
