const NAMED = new Map(Object.entries({
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
  ndash: '–', mdash: '—', hellip: '…', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', deg: '°', pound: '£',
  euro: '€', yen: '¥', cent: '¢', times: '×', frac12: '½', eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', aacute: 'á',
  agrave: 'à', acirc: 'â', auml: 'ä', atilde: 'ã', aring: 'å', ccedil: 'ç', iacute: 'í', icirc: 'î', iuml: 'ï', ntilde: 'ñ',
  oacute: 'ó', ocirc: 'ô', ouml: 'ö', otilde: 'õ', oslash: 'ø', uacute: 'ú', ucirc: 'û', uuml: 'ü', szlig: 'ß', zwnj: '', zwj: '', lrm: '', rlm: '', shy: '', ensp: ' ', emsp: ' ', thinsp: ' ',
}));

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (all, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : ' ';
    }
    return NAMED.get(code) ?? NAMED.get(code.toLowerCase()) ?? all;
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

/** Old Malayalam text writes the letters that end a word with a joiner. The new one has letters of their own for them, which every phone shows right. */
const ENDS: Record<string, string> = { 'ണ': 'ൺ', 'ന': 'ൻ', 'ര': 'ർ', 'റ': 'ർ', 'ല': 'ൽ', 'ള': 'ൾ', 'ക': 'ൿ' };
/** Signs that nobody sees go away. Two of them join letters in Indian and Arabic scripts, so they stay there. */
const unseen = (s: string) => s.replace(/[\u00ad\u200b\u200e\u200f\u2028\u2029\u2060\ufeff]/g, '').replace(/([ണനരറലളക])\u0d4d\u200d/g, (_, a: string) => ENDS[a]).replace(/([\u0600-\u06ff\u0900-\u0dff])?[\u200c\u200d]/g, (all, a?: string) => (a ? all : ''));
/** Signs written as code, such as "&iacute;", become letters. */
export const readable = (s: string) => unseen(decodeEntities(decodeEntities(s))).replace(/\s+/g, ' ').trim();
/** Turns feed HTML into one clean line of text. */
/** Letters that went through the wrong table on their way: "â€”" was a dash and "Ã©" an é. */
const TWISTED: [string, string][] = [['\u00e2\u20ac\u201d', '—'], ['\u00e2\u20ac\u201c', '–'], ['\u00e2\u20ac\u2122', '’'], ['\u00e2\u20ac\u02dc', '‘'], ['\u00e2\u20ac\u0153', '“'], ['\u00e2\u20ac\u009d', '”'], ['\u00e2\u20ac\u00a6', '…'], ['\u00c3\u00a9', 'é'], ['\u00c3\u00a8', 'è'], ['\u00c3\u00a1', 'á'], ['\u00c3\u00b3', 'ó'], ['\u00c3\u00ad', 'í'], ['\u00c3\u00ba', 'ú'], ['\u00c3\u00b1', 'ñ'], ['\u00c3\u00bc', 'ü'], ['\u00c3\u00b6', 'ö'], ['\u00c3\u00a4', 'ä'], ['\u00c3\u00a7', 'ç'], ['\u00c2\u00a3', '£'], ['\u00c2\u00a0', ' ']];
const untwist = (s: string) => (/\u00e2\u20ac|\u00c3[\u00a1-\u00bc]|\u00c2[\u00a0\u00a3]/.test(s) ? TWISTED.reduce((t, [a, b]) => t.split(a).join(b), s) : s);
export function plain(html: string | undefined): string {
  if (!html) return '';
  // The real tags go first: a photo caption can hold code of its own, which must not be unpacked before that.
  let s = untag(String(html).replace(/<!\[CDATA\[|\]\]>/g, ''));
  if (/&lt;\/?[a-z]/i.test(s)) s = untag(decodeEntities(s));
  s = untwist(unseen(decodeEntities(decodeEntities(s)))).replace(/\s+/g, ' ').trim();
  return s
    .replace(/\s*The post .{3,200} (appeared|first appeared) (first )?on .{2,80}\.?$/i, '')
    .replace(/\s*(?:La entrada|El post|L['’]article|O post|Il post|Der Beitrag)\s.{3,240}?\s(?:se publicó primero en|aparece primero en|apareció primero en|est apparu en premier sur|apareceu primeiro em|proviene da|erschien zuerst auf)\s.{2,80}?\.?$/iu, '')
    // "Read more" stands where the site cut its own text, often with the link behind it.
    .replace(/([^\s.!?…,;:"”’')\]])?[\s,;:]*(Continue reading|Read more|Read the full story|Click here)[ .…>»:-]*(https?:\/\/\S+)?\s*$/i, (_, last?: string) => (last ? `${last}…` : ''))
    .replace(/\s*\[(…|\.\.\.)\]/g, '…')
    .replace(/^This (article|story|essay|piece|interview) (originally |first )?(appears|appeared|was (originally |first )?published) in [^.!?]{3,120}\.\s+(?=\S)/i, '')
    .replace(/(^|[.!?…]\s+)(To|For) [^.!?…]{3,90}, click here\.\s*/g, '$1')
    // A small headline in the middle of a report: "... in some countries. - Massive fireworks in Sydney - Rain didn't deter ..."
    .replace(/([.!?…]["”’)]?\s)- [^.!?–—-]{4,60} - (?=["“‘']?\p{Lu})/gu, '$1')
    // "... in the Himalayan region ." and "Friday, January 1Mercury reaches ...".
    .replace(/(\p{L}) +([.,;])(?=\s|$)/gu, '$1$2')
    .replace(/\b((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2})(?=\p{Lu}\p{Ll}{2,})/gu, '$1: ')
    // "the USplanned fresh strikes" lost a space.
    .replace(/\b(US|UK|UAE|NATO)(?!(?:ed|er|ers|es|ing|ual|ually|eful|eless|age|urp\w*)\b)(?=\p{Ll}{4,})/gu, '$1 ')
    .trim();
}

const ABBR = /(?:\b(?:Mr|Mrs|Ms|Dr|St|Sen|Rep|Gov|Gen|Maj|Brig|Capt|Lt|Col|Sgt|Adm|Rev|Rt|Hon|Prof|Eng|Jr|Sr|No|vs|Inc|Ltd|Co|Corp|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec|a\.m|p\.m)|\b[A-Z]|\b[A-Z]\.[A-Z])\.$/;

export function sentences(s: string): string[] {
  const out: string[] = [];
  let start = 0;
  const re = /[.!?…]["”’')\]]*\s+(?=["“‘'(]?[A-Z0-9À-Þ])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const end = m.index + m[0].trimEnd().length;
    const piece = s.slice(start, end);
    if (ABBR.test(piece) || /\b[ap]\.m\.$/i.test(piece)) continue;
    out.push(piece.trim());
    start = m.index + m[0].length;
  }
  const rest = s.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

/** A speech that was cut in the middle, “Do not threaten us., says nothing with its first words alone. Without them, or with its end, the text is whole. */
export function closed(t: string): string {
  const open = (x: string) => /“[^”]*$/.test(x), all = sentences(t);
  if (!open(t)) return t;
  for (let n = all.length - 1; n > 0; n--) { const less = all.slice(0, n).join(' '); if (!open(less)) { if (wordCount(less) >= 12) return less; break; } }
  return /[.!?]$/.test(t) ? `${t}”` : t;
}
/** Whole sentences up to `max` words. Cuts mid-sentence only when the first one is too long. */
export function shorten(s: string, max = 60): string {
  if (wordCount(s) <= max) return s;
  let out = '';
  for (const part of sentences(s)) {
    if (wordCount(out) + wordCount(part) > max) break;
    out = out ? `${out} ${part}` : part;
  }
  if (wordCount(out) >= 8) return closed(out);
  return `${s.split(/\s+/).slice(0, max).join(' ').replace(/[,;:–—-]+$/, '')}…`;
}

const DAY = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.? \\d{1,2}(?:,? \\d{4})?';
const PLACE_FIRST = new RegExp([
  // MOSCOW, December 31. /TASS/. Russia ...
  `^[A-Z][\\p{L}.'’ -]{2,28}, ${DAY}\\.? ?/[A-Z]{2,12}/\\.?\\s*`,
  // Kuala Lumpur, Dec 31 (Bernama) -- Malaysia ...
  `^[A-Z][\\p{L}.'’ -]{2,28}, (?:[\\p{L}. ]{2,24}, )?${DAY}\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:—–]|-{1,2})\\s*`,
  // KYIV, Ukraine (AP) — Russia ... and BEIJING (Reuters) -China ...
  `^[A-Z][A-Z.'’ -]{2,28}(?:, [A-Za-z0-9., ]{2,30})?\\s?\\([^)]{2,30}\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  // RIYADH — A projectile ... and ALBAWABA - Italian ...
  `^[A-Z][A-Z.'’ -]{2,28}(?:, [A-Za-z0-9., ]{2,30})?\\s?(?:[:—–]|-{1,2})\\s+`,
  `^\\(\\p{L}[^)]{2,24}\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  // KEY POINTS Dangote refinery ...
  `^(?:KEY (?:POINTS?|TAKEAWAYS?|FACTS|HIGHLIGHTS)|HIGHLIGHTS|AT A GLANCE|TL;?DR)\\s?:?\\s+(?=[\\p{Lu}\\d])`,
  // BEIJING/TAIPEI, Dec 31 - Chinese ... and by our Correspondent Roseau, Dominica – December 31 2026 – Dominican ...
  `^[A-Z][A-Z.'’ -]{2,28}/[A-Z][A-Z.'’ /-]{2,28}(?:, ${DAY})?\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:—–]|-{1,2})\\s+`,
  `^[Bb]y (?:our|a|the) (?:\\p{L}+ )?[Cc]orrespondent\\s+`,
  `^\\p{Lu}[\\p{L}.'’ -]{2,28}, \\p{Lu}[\\p{L}.'’ -]{2,24}\\s?[—–-]\\s?${DAY}\\s?[—–-]\\s?`,
  // Havana [Cuba], December 31 (ANI): Cuba ... and Addis Ababa -- Ethiopia ...
  `^\\p{Lu}[\\p{L}.'’ -]{2,28} ?\\[[^\\]]{2,30}\\],? ${DAY}\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:—–]|-{1,2})\\s*`,
  `^\\p{Lu}[\\p{L}.'’]{2,20}(?: \\p{Lu}[\\p{L}.'’]{1,20}){0,2} ?(?:—|--) ?(?=\\p{Lu})`,
  // Dec 31 - Revelers ... and Tehran, IRNA – Seven tankers ... and Santo Domingo.- President ...
  `^${DAY}\\s?(?:[—–]|-{1,2})\\s+`,
  `^\\p{Lu}[\\p{L}.'’ -]{2,28}, [A-Z]{2,12}\\s?(?:[—–]|-{1,2})\\s+`,
  `^\\p{Lu}[\\p{L} ]{2,24}\\.\\s?(?:[—–]|-{1,2})\\s?(?=\\p{Lu})`,
  // [New Times] President ...
  `^\\[\\p{L}[^\\]]{1,40}\\]\\s*`,
  `^FOR IMMEDIATE RELEASE\\s*`,
  // Dec 31 (Reuters) - The UN ...
  `^${DAY}\\s?\\([^)]{2,30}\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  // Dec 31 (Prensa Latina) Dominican ... and Uganda | THE INDEPENDENT & AGENCIES | The Uganda ...
  `^${DAY}\\s?\\([^)]{2,30}\\)\\s+(?=\\p{Lu})`,
  `^(?:\\p{Lu}[\\p{L} ]{2,24} \\| )?[A-Z][A-Z &.'’-]{3,40} \\|\\s+(?=\\p{Lu})`,
  // Kathmandu, December 31 US President ... and Minsk/Moscow, January 1 A two-day ...
  `^\\p{Lu}[\\p{L}.'’ /-]{2,38}, ${DAY}\\s+(?=\\p{Lu})`,
  // Peter Hoskins Business reporter (BBC) – US President ...
  `^(?:\\p{Lu}[\\p{L}.'’-]+ ){1,4}(?:[\\p{L}]+ ){0,3}(?:reporter|correspondent|editor|writer|staff)\\s?(?:\\([^)]{2,20}\\))?\\s?(?:[:—–]|-{1,2})\\s+`,
  // BBC A Catholic bishop ...
  `^(?:BBC|AFP|AP|CNN|DW|ANI|PTI|IANS|EFE|dpa|ANSA|Reuters|Xinhua|Bernama)\\s+(?=(?:An?|The)\\s)`,
  // Sydney, Australia (AFP) — Fireworks ... and Khartoum, (SUNA) - The ... and Maputo, 27 Dec (AIM) – Mozambique ... and (270101) -- BEIJING, ...
  `^\\p{Lu}[\\p{L}.'’ /-]{2,28}(?:, [\\p{L}., ]{2,30})?,?\\s?\\((?:[A-Z]{2,8}|Reuters|Xinhua|Bernama)\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  `^\\p{Lu}[\\p{L}.'’ -]{2,28}, \\d{1,2} (?:de )?\\p{Lu}\\p{Ll}{2,8}\\.?(?: \\d{4})? \\([A-Z]{2,8}\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  `^\\(\\d{6}\\)\\s?-{1,2}\\s?`,
  // By Steve Holland and Humeyra Pamuk. WASHINGTON, Dec 30 (Reuters) - Donald ... and Dan Johnson, Ukraine correspondent, Kyiv (BBC) – Two ...
  `^[Bb]y [^()]{5,140}\\((?:Reuters|Xinhua|AP|AFP|CNN|BBC|UPI)\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  `^\\p{Lu}[^().!?]{4,110}\\b(?:correspondent|reporter|editor)\\b[^().!?]{0,60}\\([A-Z]{2,8}\\)\\s?(?:[:—–]|-{1,2})\\s*`,
  // Washington, D.C. -- The Committee ... and Amsterdam / Addis Ababa -- The Arab League ...
  `^\\p{Lu}[\\p{L}.]{1,}(?:(?:,? | ?/ ?)\\p{Lu}[\\p{L}.]*){0,4} -{2,3} ?(?=[\"“]?\\p{Lu})`,
  // European Commission Press release Brussels, 01 Jan 2027 Today ...
  `^(?:The )?(?:European Commission|Council of the EU|European Parliament|European Council) (?:- )?(?:[Pp]ress [Rr]elease|[Ss]tatement|[Dd]aily [Nn]ews|[Ss]peech|[Nn]ews)\\s+\\p{Lu}\\p{L}+, \\d{1,2} \\p{Lu}\\p{Ll}+\\.? \\d{4}\\s+`,
  // Staff and Reuters Since Cuba's ... and BBC Google said ...
  `^(?:Staff(?: (?:and|&) (?:Reuters|AFP|AP|[Aa]gencies))?|Staff [Ww]riters?|Agencies)\\s+(?=\\p{Lu}\\p{Ll}*\\s)`,
  `^BBC\\s+(?!(?:News|Sport|World|Radio|Verify|Scotland|Wales|Africa|Persian|Arabic|One|Two|Three|Four|iPlayer|Breakfast|Newsnight|Studios)\\b)(?=\\p{Lu}[\\p{L}’'-]+ (?:said|says|has|have|is|was|were|will)\\b)`,
  // (Photo: Social media) At least 65 ...
  `^\\((?:[Pp]hoto|[Ii]mage|[Pp]icture|[Ff]ile|[Cc]redit|[Cc]ourtesy|[Ss]ource|[Vv]ideo)[^)]{0,60}\\)\\s*`,
].map((x) => `(?:${x})`).join('|') + '', 'u');
/** "Pretoria – South Africa has confirmed ..." Such a dash also stands in many sentences, so only towns count from which papers write. */
const TOWNS = "Pretoria|Johannesburg|Cape Town|Durban|Luanda|Monrovia|Nairobi|Kampala|Kigali|Lusaka|Harare|Maputo|Accra|Lagos|Abuja|Dakar|Bamako|Cairo|Tunis|Algiers|Rabat|Tripoli|Khartoum|Juba|Addis Ababa|Mogadishu|Dodoma|Dar es Salaam|Windhoek|Gaborone|Maseru|Mbabane|Antananarivo|Port Louis|Freetown|Conakry|Bissau|Banjul|Nouakchott|Niamey|N['’]Djamena|Yaound[eé]|Libreville|Kinshasa|Brazzaville|Bujumbura|Asmara|Brussels|London|Paris|Berlin|Rome|Madrid|Lisbon|Vienna|Geneva|Zurich|Bern|Amsterdam|The Hague|Copenhagen|Stockholm|Oslo|Helsinki|Reykjavik|Dublin|Edinburgh|Warsaw|Prague|Budapest|Bucharest|Sofia|Athens|Belgrade|Zagreb|Sarajevo|Skopje|Tirana|Pristina|Podgorica|Ljubljana|Bratislava|Kyiv|Minsk|Moscow|Vilnius|Riga|Tallinn|Chisinau|Tbilisi|Yerevan|Baku|Ankara|Istanbul|Nicosia|Valletta|Beirut|Damascus|Amman|Jerusalem|Tel Aviv|Gaza City|Ramallah|Baghdad|Tehran|Riyadh|Jeddah|Doha|Dubai|Abu Dhabi|Muscat|Manama|Sanaa|Aden|Kuwait City|Kabul|Islamabad|Karachi|Lahore|New Delhi|Mumbai|Dhaka|Colombo|Kathmandu|Thimphu|Yangon|Bangkok|Hanoi|Phnom Penh|Vientiane|Kuala Lumpur|Singapore|Jakarta|Manila|Beijing|Shanghai|Hong Kong|Taipei|Seoul|Pyongyang|Tokyo|Ulaanbaatar|Astana|Almaty|Tashkent|Bishkek|Dushanbe|Ashgabat|Sydney|Melbourne|Canberra|Wellington|Auckland|Suva|Port Moresby|Honiara|Washington|New York|Ottawa|Toronto|Mexico City|Guatemala City|San Salvador|Tegucigalpa|Managua|San Jos[eé]|Panama City|Havana|Kingston|Port-au-Prince|Santo Domingo|San Juan|Port of Spain|Bridgetown|Georgetown|Paramaribo|Caracas|Bogot[aá]|Quito|Lima|La Paz|Santiago|Buenos Aires|Montevideo|Asunci[oó]n|Bras[ií]lia|S[aã]o Paulo|Rio de Janeiro";
const TOWN_FIRST = new RegExp(`^(?:${TOWNS}) ?[–-] (?=\\p{Lu})(?!(?:${TOWNS})\\b)|^(?!(?:Moscow|Beijing|Tehran|Kyiv|London|Brussels|Berlin|Paris|Jerusalem|Ankara|Pyongyang|Seoul|Tokyo|New Delhi|Islamabad|Kabul|Cairo|Riyadh|Damascus|Baghdad|Beirut|Taipei|Athens|Rome|Madrid|Minsk|Baku|Yerevan|Belgrade|Budapest|Warsaw)\\b)(?:${TOWNS}): (?=\\p{Lu}\\p{L}* \\p{L})`, 'u');
/** "WASHINGTON, Dec 31 (Reuters) - " in front of a text says where it was written, not what happened. */
export function noPlace(s: string): string {
  // Some have several of them: "[Capital FM] Nairobi — ..."
  for (let i = 0; i < 3; i++) {
    const t = s.replace(PLACE_FIRST, (all, at: number, text: string) => (/^["“‘']?[\p{Lu}\d]/u.test(text.slice(all.length)) ? '' : all));
    if (t === s) break;
    s = t;
  }
  return s.replace(TOWN_FIRST, '');
}

/** Sentences in which a site speaks about itself. */
const ADS = /\b(your browser does not support|get the full (?:content|story|article)|stay (up[- ]to[- ]date|informed|tuned|connected|updated)|visit (the|our) [^.!?]{2,60}\b(website|page|channel|site)|provides (you )?(with )?(comprehensive |the latest |daily |up-to-date )*(news|coverage|information|insights?)|your (most )?(trusted|number one|no\.? ?1|one-stop|leading|premier) (source|destination|platform|guide|home)|latest news (from|and updates|on your)|breaking news (email|alerts)|free app or daily news podcast|download (our|the) app|live blog for (the )?latest|get our (morning|afternoon|breaking|daily|weekly)|sign up|subscribe|join (our|us on)|view the full (post|story|article)|(is|are) the full text of|all rights reserved|copyright ©|click (here|on)|read (more|on) (at|on|in|:)|follow us|this (article|story|post) (is|was) (brought|sponsored|published)|keep our (?:news|journalism|reporting|content)|(?:making|make|with) a (?:small |monthly |one-time )?donation|support our (?:work|journalism|reporting|newsroom)|support independent journalism|without your (?:support|help|donations?)|(?:please )?consider (?:supporting us|a donation|donating|making a|becoming a (?:member|patron|supporter))|is run by a small (?:editorial )?team|(?:become|be) an? (?:patron|supporter|member) (?:of|today)|buy us a coffee)\b/i;
const NAME = "\\p{Lu}[\\p{L}'’-]+(?: (?:\\p{Lu}\\.|de|da|bin|al|el|van|von))?(?: \\p{Lu}[\\p{L}'’-]+)";
/** "By Seedy Jobe In a ceremony ..." */
const LATE_NAME = /^.{8,120}?\bBy (?:(?!(?:On|In|At|The|An?|As|After|Before|When|While|Since|It|He|She|They|We|For|From|With)\b)\p{Lu}[\p{L}.'’-]+ ){2,3}(?=\p{Lu}|\d)/u;
const BYLINE = new RegExp(`^(?:[Bb]y |BY )(?:our |a |the )?(?:[\\p{L}]+ ){0,3}?${NAME}(?:, ${NAME})*(?:,? (?:and|&) ${NAME})?[,:]?\\s+(?=(?:An?|The|In|On|At|As|After|Before|When|While|It|He|She|They|We|For|From|With|Two|Three|More|Some|Police|Government|President|Prime|Businessman|\\d|\\p{Lu}[\\p{L}'’-]+(?:'s|’s)?\\s+[\\p{Ll}\\d]))`, 'u');
/** "Noriko Watanabe, Chika Mori, and Kanako Mita Modern Tokyo Times At least 34 ..." and "By Felicia J. Persaud News Americas, NEW YORK, NY, Weds. Dec. 30, 2026: Eleven ..." */
const WRITERS = new RegExp(`^(?:${NAME}, )+(?:and )?${NAME} (?:\\p{Lu}[\\p{L}]+ ){1,4}(?=(?:An?|The|In|On|At|As|After|When) )|^[Bb]y ${NAME}[^:.!?]{0,40}, [A-Z][A-Z ]{1,20}, [^:!?]{3,40}20\\d\\d: `, 'u');
/** "Sierra Leone Telegraph: 29 December 2026: Four crew members ...", "Exclusive: Figures obtained by ..." and "Rio Times Markets · Peru Shoppers in Lima ..." */
const DAY_FIRST = /^(?:\p{Lu}[\p{L}’'-]*)(?: (?:\p{L}[\p{L}’'-]+|&)){0,5} · (?:\p{Lu}[\p{L}’'-]+ ){1,3}?(?=\p{Lu}\p{Ll}+ \p{Ll})|^\p{Lu}[\p{L}'’. -]{3,40}: (?:\d{1,2}(?:st|nd|rd|th)? \p{Lu}\p{Ll}{2,8},? 20\d\d|\p{Lu}\p{Ll}{2,8}\.? \d{1,2},? 20\d\d): ?(?=["“‘']?(?:\p{Lu}|\d))|^(?:Exclusive|EXCLUSIVE|Breaking|BREAKING|Breaking [Nn]ews|Just [Ii]n|Explainer|EXPLAINER|Update|UPDATE) ?[:|] (?=["“‘']?(?:\p{Lu}|\d))/u;
const MORE_HEAD = new RegExp(`^(?:…|\\.\\.\\.)[^.!?]{8,200}? [Bb]y ${NAME} (?=\\p{Lu})`, 'u');
/** What a paper sends in front of its news: where it was written, by whom, its own name, or an advertisement for itself. */
export function fromPaper(text: string, title: string, outlet: string): string {
  // "An activist holds up a sign in Seoul on December 29. — ReutersIslamabad is closely following ..." begins with the words below a photo.
  let t = noPlace(text.replace(/^[^–—]{20,320}\.\s?[–—]\s?(?:Reuters|AFP|AP|APP|Xinhua|[Ff]ile(?: photo)?|Photo|Screengrab|INP|PID|Online)(?:\s?\/\s?\w+)?\s*(?=\p{Lu}\p{Ll}+\s)/u, '')).replace(/\b(?:[A-Z][\w’']+ )?live\s?[–—-]\s?latest updates\s*/g, '').replace(/^THE (?=\p{L})/u, 'The ');
  // "Lee Jay Walker Modern Tokyo Times The Japanese artist ..."
  const at = outlet.length > 7 ? t.slice(0, 120).indexOf(outlet) : -1, rest = at >= 0 ? t.slice(at + outlet.length).replace(/^[\s:|,–—-]+/, '') : '';
  if (at >= 0 && /^["“‘']?(\p{Lu}|\d)/u.test(rest) && wordCount(rest) >= 9 && (at > 3 ? /^(?:[Bb]y )?[\p{Lu}\s,.&'’-][^.!?]*$/u.test(t.slice(0, at)) && !/\b(said|says|told|reports?|according|the)\b/i.test(t.slice(0, at)) : / /.test(outlet) && /^(An?|The|In|On|At|As|After|When|It|\d)\b/.test(rest))) t = rest;
  // "…as he warns about crime By Moorosi Tsiane Deputy Commander ..." goes on from the headline.
  // "London, 31 December 2026 — EBM Newsdesk Analysis By Brad Adams On 30 December …": the story begins after the name.
  const after = LATE_NAME.exec(t);
  if (after && t.length - after[0].length > 70) t = t.slice(after[0].length);
  t = noPlace(t.replace(MORE_HEAD, '').replace(BYLINE, '').replace(WRITERS, '').replace(DAY_FIRST, ''));
  // "* Plans for 427 homes* Government pledges ..." is a list of points without full stops.
  if (/^[*•]\s?\S/.test(t)) t = t.split(/\s*[*•]\s*/).filter(Boolean).map((x) => (/[.!?…]["”’)]?$/.test(x) ? x : `${x}.`)).join(' ');
  if (ADS.test(t)) t = noPlace(sentences(t).filter((x) => !ADS.test(x)).join(' '));
  // Some begin with the headline once more, with or without their own name in front of it.
  const head = title.replace(/[.!?…]+$/, ''), twice = head.length > 24 ? t.slice(0, head.length + 60).toLowerCase().indexOf(head.toLowerCase()) : -1;
  if (twice > 0) { const after = t.slice(twice + head.length).replace(/^[\s.:;,!?…–—-]+/, ''); if (wordCount(after) >= 9 && /^["“‘']?[\p{Lu}\d]/u.test(after)) t = after; }
  return t.trim();
}

/** "BREAKING:" in front of a headline and "(VIDEOS)" behind it are signs of a website, not news. */
const KICKER = /^(breaking( news)?|exclusive|just in|(?:the )?latest (?:developments?|updates?|news)|updated?|latest|developing|alert|flash|urgent|social media|politics|business|economy|health|education|crime|sports?|technology|tech|world|national|local|regional|features?|news|top story|headline)\s?[:|–—-]\s+(?=["“‘']?\S+\s+\S+\s+\S)/i;
/** "TRM TOP STORIES | Highlights ..." and "Angola: Angola 2027 ..." */
const SHOUT = /^[A-Z][A-Z0-9 &’'.-]{2,34}\s?\|\s+(?=\S+\s+\S)/, TWICE = /^([\p{L}][\p{L}'’ -]{2,30}): (?=\1\b)/u;
export function tidyTitle(title: string, outlet = ''): string {
  let t = title.replace(/<!\[CDATA\[|\]\]>/g, '').trim().replace(SHOUT, '').replace(KICKER, '').replace(TWICE, '').replace(/^’(?=\p{L}[^’]{2,}’)/u, '‘').replace(/^”(?=\p{L})/u, '“').replace(/\s+[–—-]\s+MOI Eritrea$/, '');
  // "... Temporarily Suspends Sales | Lovin Malta"
  const end = /\s+[|–—-]\s+([^|–—]{3,40})$/.exec(t), bare = (x: string) => x.toLowerCase().replace(/^the\s+|[^\p{L}\d]/gu, '');
  if (end && outlet && bare(end[1]) && (bare(outlet).includes(bare(end[1])) || bare(end[1]).includes(bare(outlet))) && wordCount(t.slice(0, end.index)) >= 3) t = t.slice(0, end.index);
  return t.replace(/\s*[([](with )?(videos?|photos?|watch|pictures?|pics|updated?|live|graphic|images?|audio)[)\]]\s*$/i, '').replace(/\s+[|–—-]\s+(?:watch(?: (?:video|here|now|live))?|videos?|photos?|in pictures|listen|read (?:here|more|full story)|see (?:photos?|pics|here)|details (?:here|inside)|check (?:here|details)|know (?:more|details|here))[!.]?\s*$/i, '').trim().replace(/^([^.!?]+(?:\p{Ll}{3}|\d))\.$/u, '$1').replace(/\s+[—–|-]\s+(?:\p{Lu}[\p{L}]+ ){1,2}(?:News|Times|Post|Media|TV|Radio|Agency)$/u, '');
}

const CUT = /\s*(?:…|\.\.\.)(["”’)]?)$/;
/** The line under a photo tells what the photo shows, not what happened. */
export const CAPTION = /\((L|R|C|left|right|cent(er|re)|from left|top|bottom)\)|^(satellite|aerial|file|handout|undated|combination) (image|photo|picture|view)s?\b|, (January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}\.?$|\b(is|are|was|were) (seen|pictured|shown|photographed)\b|\bpictured\b|\bin this (photo|picture|image|frame|handout|illustration|screengrab|still|file)\b|\b(photo|picture|image|illustration|photograph)s? (shows?|taken|by|courtesy)\b|^(an? |the )?(\w+ ){0,2}(advertisement|view|man|woman|child|boy|girl|people|visitors?|residents?|protesters?|demonstrators?|soldiers?|supporters?|smoke|signs?|logos?|flags?)\b.*\bon ([A-Z][a-z]+day, )?((January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}|\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)),? \d{4}\.?$/i;
/** Some sites lose the end of a paragraph: "... in a crowded area An army plane ...". There the full stop comes back. Also in "Health ministerAt the latest meeting". */
export const withStops = (s: string) => s.replace(/(^|[^\p{L}\p{N}])(\p{Ll}{4,})(?=\p{Lu}\p{Ll}*\s)/gu, '$1$2. ').replace(/([.!?])(["”’)]+)\.(?=\s|$)/g, '$1$2').replace(/(\p{L}|\d|[)”"’]) +([.,])(?=\s|$)/gu, '$1$2').replace(/(?:\s+#[\p{L}\p{N}_]+){2,}[.…]*\s*$/u, '').replace(/(^|\s)([a-zß-ÿ][\p{L}'’-]*|\d[\d,.]*\d)(\s+)(?=(?:The\s+[a-z\d]|An?\s+[\p{L}\d]|(?:It|He|She|They|We|But|When|After|This|These|There|While|However|Meanwhile)\s+[\p{L}\d]))/gu, (all, a: string, word: string, gap: string) => (/^(vitamin|hepatitis|type|grade|class|plan|group|section|block|route|part|level|influenza|schedule|category|side|team|student|series|and|or|in|at|by|to|of|from|with|for|the|a|on|near|called|named|titled|entitled|says|said|told|asked|newspaper|magazine|film|movie|book|song|show|album|via|per|as|than|that|if|is|was|are)$/i.test(word) ? all : `${a}${word}.${gap}`))
  // "Riyadh alert Early on Thursday, ..." and "Swiss tragedy recalled In Switzerland people ...": a small headline without an end.
  .replace(/(^|[.!?]["”’)]?\s)(\p{Lu}[\p{L}'’-]*(?:\s[\p{Ll}][\p{L}'’-]*){1,4})(\s+)(?=(?:In|On|At|Early|Earlier|Late|Last|Since|Before|During|According|Speaking|Asked)\s+[\p{L}\d]+[\s,])/gu, '$1$2.$3').replace(/(\p{Lu}\p{Ll}{2,})(\s+)(?=(?:It|He|She|They) (?:said|says|is|was|has|had|will|would|also|told|added|called|came|were|have)\b)/gu, '$1.$2');

/** "Today's APOD Archive Submissions Search APOD Calendar RSS Education About Discuss" is the menu of a page and no text. */
export const hasMenu = (s: string) => (s.match(/(?:\p{Lu}[\p{L}\p{M}’'&]*[ |•·]+){9,}/gu) ?? []).some((m) => /\b(?:Search|Menu|Home|About|Archive|Contact|RSS|Login|Subscribe|Submissions|Newsletter|Skip)\b/.test(m));
/** A text without the place it was written, without lines from under a photo, and without a last sentence that its site cut off. */
export function tidyText(s: string): string {
  // Two paragraphs that lost the space between them: "... intelligence.Incoming House ..."
  // Some feeds wrap their text twice, so the signs of the page itself are still in it.
  let t = withStops(noPlace(s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<\/?(?:span|time|p|div|a|br|b|i|em|strong|img|ul|ol|li|h[1-6]|figure|article|section)\b[^<>]{0,400}>/gi, ' ').replace(/\s{2,}/g, ' ').trim().replace(/([\p{Ll}\d]{3}[.!?][”"’)]?)(?=\p{Lu}\p{Ll})/gu, '$1 ')));
  const news = sentences(t).filter((x) => !CAPTION.test(x)).join(' ');
  if (news.length < t.length - 9 && wordCount(news) >= 12) t = noPlace(news);
  const open = !/[.!?…]["”’')\]]*$/.test(t);
  if (!CUT.test(t) && !open) return t;
  const all = sentences(t), kept = all.slice(0, -1).join(' ');
  if (wordCount(kept) >= 12) return kept;
  // A line without a full stop is whole when it does not end in the middle of something.
  return open ? `${t.replace(/[\s,;:–—-]+$/, '')}${/\b(the|an?|of|in|on|at|to|for|by|with|from|and|or|but|as|that|which|who|is|are|was|were|has|have|had|will|said|says|after|before|its|his|her|their)$/i.test(t) ? '…' : '.'}` : t.replace(CUT, '…$1');
}

const LABEL = '(?:opinion|editorial|comment|commentary|analysis|op-?ed|column|voices|viewpoint|letters?(?: to the editor)?|guest (?:essay|column|post))';
const LABEL_FIRST = new RegExp(`^(?:${LABEL}|contributor|leader|perspective)\\s*:\\s*(?=\\S)`, 'i');
const SHORT_NAMES = new Set('NATO UNICEF UNESCO OPEC ASEAN NASA BRICS COVID AUKUS CIA FBI IMF WHO ICC UAE USA USSR GDP NHS BBC CNN HIV AIDS LGBT NGO NGOS FIFA UEFA AIPAC ECOWAS SAARC IDF IRGC MAGA DOGE ICE AI UN US UK EU'.split(' '));
/** "I TRAIN teachers" and "THE GOVERNMENT has": many papers print the first words of an article in capitals. */
export const calmStart = (t: string) => {
  const m = /^(?:\p{Lu}+(?:['’]\p{Lu}+)?\s+){1,7}(?=\p{Ll})/u.exec(t);
  if (!m || !m[0].trim().split(/\s+/).some((w) => w.length > 3 && !SHORT_NAMES.has(w))) return t;
  const rest = t.slice(m[0].length), title = (w: string) => w.charAt(0) + w.slice(1).toLowerCase();
  // A name stands somewhere else in the text with its capital as well.
  return m[0].split(/(\s+)/).map((w, i) => (w === 'I' || SHORT_NAMES.has(w) ? w : !i || rest.includes(title(w)) ? title(w) : w.toLowerCase())).join('') + rest;
};
/** The lines under the title of a view, without the label in front, the author at the end and what the website adds by itself. */
export const viewText = (s: string) => {
  const t = s.replace(/^This (?:article|essay|piece|story|interview) (?:was )?(?:first|originally) (?:published|appeared)\b.{0,60}?(?:\b(?:19|20)\d\d\b\.?|[.!])\s*/i, '').replace(/\s*\*{3,}\s*/g, ' ').trim().replace(LABEL_FIRST, '').replace(/\s*Artykuł .{3,300}? pochodzi z serwisu [^.]{2,60}\.?/u, '').replace(/\s+[-–—]\s+by \p{Lu}[^.]{2,60}(?:Read|Watch|Listen) on Aeon\.?/u, '.').replace(/^(\p{Lu})(\p{Lu}+)(?=\s\p{Ll})/u, (all, a, b) => (/^(WHILE|WHEN|THE|IN|AS|A|AN|ON|AT|THERE|IT|THIS|THAT|FOR|FROM|AFTER|BEFORE|WITH|IF|SINCE|EVEN|EVERY|FEW|MANY|MOST|SOME|TO|BY|WHAT|HOW|WHY|WHO|WHERE|NOT|ONE|TWO|THREE|OVER|UNDER|AMID|ALTHOUGH|THOUGH|DESPITE|NEARLY|ONCE|LAST|EARLY|LATE)$/.test(all) ? a + b.toLowerCase() : all)).replace(/^(\p{Lu})(\p{Lu})(?=\p{Ll}{3,})/u, (_, a, b) => a + b.toLowerCase()).replace(/,\s*(?:writes|argues|says|explains)\s+[^,.“”]{3,70}\.(?=\s|$)/, '.').replace(/\s*(?:Watch|Listen to) [^.]{3,80}\bshare (?:his|her|their) take\./, '').trim();
  const calm = calmStart(t);
  return /^\p{Ll}\p{Lu}/u.test(calm) ? calm : calm.charAt(0).toUpperCase() + calm.slice(1);
};
const PERSON = "\\p{Lu}[\\p{L}.'’-]+(?: (?:de|da|di|van|von|bin|al|el|del|la|le|\\p{Lu}[\\p{L}.'’-]*)){1,4}";
const LABELS = new RegExp(`^${LABEL}\\s*[|:–—-]\\s+|\\s*[|–—-]\\s*${LABEL}\\.?$`, 'giu'), WRITER = new RegExp(`(?:\\s*\\|\\s*|,\\s+by:?\\s+)(${PERSON}(?:(?:,| and| &) ${PERSON})*)$`, 'u'), WRITER_BY = new RegExp(`,\\s+By:?\\s+(${PERSON})$`, 'u');
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}]/gu, '') === b.toLowerCase().replace(/[^\p{L}]/gu, '');
/** The title of a view without its label and its writer. Both already stand above it. */
export function viewTitle(title: string, author?: string, loudNames = false): { title: string; author?: string } {
  let t = title.trim().replace(/\s+:\s/g, ': ').replace(LABELS, '').replace(LABELS, '').replace(LABEL_FIRST, ''), by = author && NOBODY.test(author) ? undefined : author?.replace(/\*+$/, '').replace(/(\p{L})- (?=\p{Lu})/gu, '$1-').replace(/^(?!Mac|De|La|Le|Van|Von|Di|Du|Al|El)(\p{Lu}\p{Ll}{2,})(\p{Lu}\p{Ll}{2,})$/u, '$1 $2');
  // "DAVID MARCUS: ..." is how some papers put the writer into the title.
  const loud = loudNames ? /^(\p{Lu}{2,}(?:[ .'’-]+\p{Lu}+){1,3}):\s+(?=\S)/u.exec(t) : null;
  if (loud && loud[1].length < 34) { t = t.slice(loud[0].length); by ??= loud[1].toLowerCase().replace(/(^|[ .'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()); }
  const end = WRITER.exec(t) ?? WRITER_BY.exec(t);
  if (end) { t = t.slice(0, end.index); by ??= end[1]; }
  const first = /^([^:]{4,40}):\s+(?=\S)/.exec(t);
  if (first && by && same(first[1], by)) t = t.slice(first[0].length);
  return wordCount(t) >= 2 ? { title: t.trim(), author: by } : { title: title.trim(), author };
}
/** An author field that names a desk and no person. The card already says that it is an editorial. */
const NOBODY = /^(the )?(editorials?|opinions?|commentary|staff|admin|editors?|(web|news|digital|online|editorial|opinion) ?(desk|team|staff)|newsroom|agencies|.{0,30}\b(news|times|post|reporters?|correspondents?|digital|editorials?|online|bureau|web|administrator|video|magazine))$/i;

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

/** Whether every quotation in a piece of a text also ends in it. The mark in "the workers' rights" and in "the '90s" opens and ends nothing. */
export const even = (t: string): boolean => (t.match(/["“”„«»]/g)?.length ?? 0) % 2 === 0
  // "… in due course,' the statement concluded": the beginning of what was said is missing.
  && (t.match(/[\p{L}\d)][,.!?]['’](?=\s|$)/gu)?.length ?? 0) <= (t.match(/(?:^|[\s(“"])['‘’](?=[\p{L}\d])/gu)?.length ?? 0)
  && !/(?:^|[\s(])['‘](?=[\p{L}\d])(?!\d0s\b)(?![^'’]*(?:[^'’]['’]\p{L}[^'’]*)*['’](?!\p{L}))/u.test(t);
