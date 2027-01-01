/**
 * What the translators get wrong in the letters of India, and what can be put right without knowing the sentence.
 * For a colon they write the sign for a breath, and some Malayalam comes in the old way of writing, with words broken in the middle:
 * "ചര് ച്ചകള്" for "ചർച്ചകൾ".
 */
/** Words that really end with a breath: अतः, पुनः, छः. */
const BREATH = /(?:^|[^\p{L}\p{M}])(?:अत|पुन|प्राय|स्वत|क्रमश|संभवत|सम्भवत|विशेषत|सामान्यत|मूलत|पूर्णत|अंतत|अन्तत|प्रात|मुख्यत|आंशिकत|वस्तुत|संपूर्णत|अंशत|साधारणत|स्पष्टत|छ|अक्षरश|পুন|ক্রমশ|প্রায়শ|অন্ত|প্রাত|অত|పున|అంత|ప్రాత|പുന|അന്ത|അത)$/u;
const CLOSED: Record<string, string> = { ന: 'ൻ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ', ണ: 'ൺ' };
const END = '(?=[\\s,.;:!?)”’"\'-]|$)';
/** No word begins with two of the same letter, so here one was broken. */
const TWICE = '(?:ക്ക|ച്ച|ട്ട|ത്ത|ന്ന|പ്പ|മ്മ|യ്യ|വ്വ|ങ്ങ|ഞ്ഞ|ണ്ട|ണ്ണ|ന്ത|ന്റ|മ്പ|ല്ല|ള്ള|ശ്ശ|സ്സ|ദ്ദ|ഗ്ഗ|ജ്ജ|ബ്ബ|ഡ്ഡ|റ്റ)';
const BROKEN = new RegExp(`([നരലളണ])് +(?=${TWICE})`, 'g');
/** The same with one letter: നിര് ദേശം, വര് ഷം, സര് വേ. */
const SPLIT = /(^|[\s“"‘'(-])(നി|സ|അ|ക|വ|തീ|ചേ|പുന|ദു|അന്ത|ഹോ|ജോ|പാ|ബ|ഗവ|കോ|മാ|ഫോ|ഹാ)ര് +(?=[കഖഗഘചഛജഝടഠഡഢതഥദധനപഫബഭമയലവശഷസഹള])/g;
/** "To Iran" and "to him" end with the same letters as "Iran". The next word tells. */
const TO = /^(?:നേരെ|എതിരെ|എതിരായ|വേണ്ടി|മേൽ|മേല്|ശേഷം|മുമ്പ്|മുൻപ്|മുന്പ്|സമീപം|ചുറ്റും|മുന്നിൽ|പിന്നിൽ|കീഴിൽ|നൽക|നല്ക|കഴിയ|കഴിഞ്ഞ|സാധി|ആവശ്യ|പുറമെ|പുറമേ|പകരം|പിന്തുണ|മുകളിൽ|ഉണ്ട്|ഇല്ല|വേണം|തുല്യ|അനുകൂല)/;
const NAMES = /(?:^|[\s“"‘'(-])(?:പുടി|ബി|ബെർലി|ബെര്ലി|ലെനി|സ്റ്റാലി|വാക്സി|മാഗസി|ട്രെയി|മെഷീ)ന്$/;
const LATER: RegExp[] = [/^(?:നിരവധി|അനേകം|ഒട്ടേറെ|നൂറുകണക്കിന്|ആയിരക്കണക്കിന്|ലക്ഷക്കണക്കിന്|രണ്ട്|മൂന്ന്|നാല്|അഞ്ച്|ആറ്|ഏഴ്|എട്ട്|ഒമ്പത്|ഒൻപത്|പത്ത്|ചില|പല|എത്ര|കൂടുതൽ|കൂടുതല്|\S*\d\S*)$/];

function malayalam(raw: string): string {
  // Written in the old way: none of the closed letters in it, and a word that cannot end like this.
  const old = !/[ൻർൽൾൺ]/.test(raw) && (/[നരലളണ]് +,/.test(raw) || new RegExp(BROKEN.source).test(raw) || new RegExp(`(?<!ള്)ള്${END}|(?<!ല്)(?<!(?:^|\\s)നാ)ല്${END}`).test(raw));
  let t = raw.replace(BROKEN, (_, c: string) => CLOSED[c]).replace(SPLIT, '$1$2ർ').replace(/ +,/g, ',').replace(/താഴ് +വര/g, 'താഴ്‌വര').replace(/തായ് +വാ/g, 'തായ്‌വാ');
  t = t.replace(new RegExp(`(?<!ള്)ള്${END}`, 'g'), 'ൾ').replace(new RegExp(`(?<!ല്)(?<!(?:^|\\s)നാ)ല്${END}`, 'g'), 'ൽ');
  // "സിക്സേഴ് സ്" and "തോൽ വിയിൽ" are one word each, and "വുമണ്" ends with the closed letter also in a text that is written in the new way.
  t = t.replace(/(?<=[\u0d15-\u0d39]\u0d4d?) ([\u0d15-\u0d39]\u0d4d)(?=[\s.,;:!?)”’"']|$)/g, '$1').replace(/(?<=(?:^|\s)തോൽ) (?=വി(?:യ|ക|$|[\s.,]))/g, '').replace(/(?<=(?:^|\s)(?:റ|[\u0d00-\u0d7f]{0,12}(?:വുമ|ഫോ|സീസ|മില്യ|ബില്യ|ട്രില്യ)))ണ്(?=[\s.,;:!?)”’"']|$)/g, 'ൺ');
  if (!old) return t;
  const words = t.split(' ');
  return words.map((w, i) => {
    const core = w.replace(/[.,;:!?)”’"'-]+$/, ''), rest = w.slice(core.length);
    if (/(?:^|[^ര])പേര്$|^പേര്$/.test(core)) return (i && LATER.some((re) => re.test(words[i - 1])) ? core.replace(/ര്$/, 'ർ') : core) + rest;
    if (/ര്$/.test(core) && !/^(?:ആര്|വേര്|നേര്|തേര്|ചോര്|മോര്)$/.test(core)) return core.replace(/ര്$/, 'ർ') + rest;
    if (/(?:[ോൂ]|്യ|ട)ണ്$/.test(core) && !/^തൂണ്$/.test(core)) return core.replace(/ണ്$/, 'ൺ') + rest;
    if (/(?<!ന്)ന്$/.test(core) && (NAMES.test(core) || (!/ിന്$/.test(core) && !(!rest && TO.test(words[i + 1] ?? ''))))) return core.replace(/ന്$/, 'ൻ') + rest;
    return w;
  }).join(' ');
}

export function mend(raw: string, code: string): string {
  if (!/^(?:hi|bn|te|ta|ml)$/.test(code)) return raw;
  // Some letters are missing in the models, and a piece of an English word stands there instead: "க ors ரவம்" is கௌரவம், and "heritageতিহ্য" is ঐতিহ্য.
  const t = code === 'ta' ? raw.replace(/(?<=[\u0b95-\u0bb9]) ?\b(?:ors|ours|our|ous|ou|au|ity|honou?rs?|dignity) ?(?=[\u0b80-\u0bff])/g, 'ௌ') : code === 'ml' ? raw.replace(/(?<=[\u0d15-\u0d39]) ?\b(?:ors|ours|our|ous|ou|au|ity)\b ?(?=[\u0d00-\u0d7f]|\s|$)/g, 'ൗ')
    : code === 'bn' ? raw.replace(/[a-zA-Z]+(?=তিহ্য|তিহাসিক)/g, 'ঐ').replace(/দৃ ?[a-zA-Z]+়/g, 'দৃঢ়') : raw;
  const s = t.replace(/(\S*)[ःঃఃஃഃ](?=\s|$)/g, (all, w: string) => (BREATH.test(w) ? all : `${w}:`));
  return code === 'ml' ? malayalam(s) : s;
}
