import { Cluster, Doc, group, rank, tokens } from '../../src/lib/cluster';
import { COUNTRIES, countryName } from '../../src/lib/geo';
import { HOMES } from '../../src/lib/lang';
import { hash } from '../../src/lib/text';
import type { Story, Topic } from '../../src/types';
import { comparer, roots, Told, toldBy, where } from './alike';
import type { Article } from './read';

/**
 * The important news of the places where a language is spoken, in the words of the papers there. Nobody translates it.
 * A reader who changes to Hindi finds what India talks about, written in Hindi, among the big stories of the world.
 */
/** More than a page needs: what the big stories of the day tell already is taken out when these are translated. */
const MOST = 26;
const FITS = (code: string, lang: string) => (code === 'zh' ? /^zh(-Hans|-CN|-SG)?$/.test(lang) : code === 'ar' ? /^(ar|arq)$/.test(lang) : lang.split('-')[0] === code);
/** Stars, lottery numbers, recipes and shopping are no news. */
const NO_NEWS = /\btarot\b|\bsignos\b|таро\b|ट्रैट|टैरो|タロット|塔罗|wife.?swap|पत्नियों की अदला|sex racket|सेक्स रैकेट|फीचर्स तक|पोर्न|\bporn|horóscop|horoscop|horoskop|гороскоп|ramalan|zodiak|星座|占い|運勢|运势|राशिफल|राशि|पंचांग|رحلة الأبراج|برجك|الأبراج|রাশিফল|রাশি|రాశి|ராசி|രാശി|നക്ഷത്ര|lotter|lotería|loterie|loteria|लॉटरी|लॉटरी|லாட்டரி|ലോട്ടറി|భాగ్యలక్ష్మి|sorteo|resultados? de la|quina|mega-sena|black friday|code promo|gutschein|cupom|cupón|quiz|wordle|live ?blog|en vivo|en direct|ao vivo|liveticker|онлайн-трансляц|直播|速報一覧|न्यूज ब्रीफ|मॉर्निंग ब्रीफ|मुख्य समाचार|टॉप न्यूज|ताजा खबरें|ప్రధానాంశాలు|மிகு செய்திகள்|தலைப்புச் செய்திகள்|今日头条新闻|レシピ|福袋|漫画『|[|｜]\s*ライフ|第\d+話|連載小説|宝くじ|当選番号|初売り|早报|晚报|一周回顾|Mondkalender|calendario 20\d\d|daily horoscope|rashi ?phalam/i;
/** Pages of a paper that hold no news: the stars, prayers, opinions, films to look at, jobs and offers. */
const NO_PAGE = /[/-](?:astro\w*|zodiac\w*|horosc?k?op\w*|jyotish\w*|rash?i\w*phal\w*|rasi\w*|religio(?:n|us)|spiritual\w*|devotional|bhakt?h?i|dharma?|margazhi[\w-]*|aanmeegam|opini(?:on|ones|ao|e|oes)|editorials?|thalayangam|column(?:s|a|as|ists?|istas?)?|kolumnen?|blogs?|videos?|watch|photo-?(?:galler(?:y|ies)|story|stories|s)?|photos|galler(?:y|ies)|web-?stor(?:y|ies)|visual-?stor(?:y|ies)|shorts|reels?|podcasts?|programas?|programs|multimedia|replay[\w-]*|quiz\w*|avisos|offers?|deals|coupons?|gutscheine?|jobs?|careers?|portal-de-emprego|recipes?|food|recetas?|feuilleton|off-the-record|varieties|red-de-expertos|la-playlist[\w-]*|sponsored|advertorial|brand[\w-]*|promo\w*|partner\w*|baba-vanga[\w-]*|teaser[\w-]*|trailer[\w-]*|glimpse[\w-]*)(?=[/-]|$)|janayugo?a?m-(?:editorial|article)/i;
/** The address of an article often names its section. */
const PART: [Topic, RegExp][] = [
  ['sport', /\/(?:[\w-]*sports?(?:-news)?|deportes?|esportes?|futbol[\w-]*|futebol[\w-]*|fussball|football|cricket[\w-]*|tennis|hockey|eishockey|wintersport|basquetbol|gimnasia|puro-deporte|kayikam|khel|olahraga|bola)\//i],
  ['business', /\/(?:business[\w-]*|econom\w*|wirtschaft|ekonomi|bisnis|money|finan[zc]\w*|mercados?|markets?|empresas|negocios|bolsa|globoeconomia|bizpliz|utility)\//i],
  ['entertainment', /\/(?:[\w-]*entertainment|entreten\w*|[\w-]*movies?(?:-news)?|[\w-]*cinema(?:-news)?|bollywood|tollywood|kollywood|mollywood|showbiz|celeb\w*|stars?|hiburan|unterhaltung|espectaculos?|famosos|fama-y-vida|television|tv|musi[ck]a?|gossip\w*|trending)\//i],
  ['politics', /\/(?:politi\w*|elections?|eleicoes|wahlen?)\//i],
  ['health', /\/(?:health|salud[\w-]*|saude|gesundheit|sante|kesehatan)\//i],
  ['tech', /\/(?:tech\w*|tecnologia|high-tech|netzwelt|digital|gadgets?|ebusiness)\//i],
  ['science', /\/(?:science|ciencia|wissen|sciences)\//i],
  ['climate', /\/(?:climate|environment|environnement|medio-ambiente|meio-ambiente|umwelt)\//i],
  ['lifestyle', /\/(?:life-?style|estilo-de-vida|vida|viva|ocio|pets|travel|viajes|viagem|relationship)\//i],
  ['culture', /\/(?:cultur[ae][\w-]*|kultur|arts)\//i],
];
const partOf = (url: string): Topic | undefined => { const way = `${url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]}`; return PART.find(([, re]) => re.test(way))?.[0]; };
/** What feeds put behind a text, in many languages. */
const TAIL = /\s*(?:(?:The post|El post|L['’]article|O post|Der Beitrag)\b.{0,240}|(?:Read more|Continue reading|Leer más|Lire la suite|Leia mais|Mehr lesen|Weiterlesen|Baca (?:juga|selengkapnya)|Читать (?:далее|полностью)|और पढ़ें|पूरी खबर|আরও পড়ুন|మరింత చదవండి|மேலும் படிக்க|കൂടുതൽ വായിക്കുക|اقرأ (?:أيضا|المزيد)|続きを読む|阅读(?:更多|全文)|繼續閱讀).{0,120})\s*$/iu;
/** "Côte d’Ivoire-AIP/ Agro-industrie : …" begins with the name of the agency. */
const tidyEnd = (t: string) => t.replace(/^\s*(?:[\p{L}’' ]{3,24}[-–])?(?:AIP|APS|ACP|MAP|TAP|AFP|EFE|ANSA|dpa)\s?[/|]\s*/u, '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/https?:\/\/\S+/g, '').replace(/&nbsp;/g, ' ').replace(TAIL, '').replace(/\s*(?:\[…\]|\[\.\.\.\]|\(…\))\s*$/, '…').replace(/\s+/g, ' ').trim();
/** "KOCHI: ", "कोलकाता| " and "श्रीनगर, एक जनवरी (भाषा) " say where a text was written. So do English labels in front of a text in other letters, and "(Today's Gold Rate)" inside it. */
const PLACED = [
  /^(?:\([^()]{5,90}\)\s*)?[^()।.:]{3,44}\((?:भाषा|वार्ता|एजेंसी|एजेंसियां|आईएएनएस|एएनआई|द कन्वरसेशन|PTI|ANI|IANS)\)\s*[:–—-]?\s*/u,
  /^[\p{Lu}][\p{Lu} .,'’-]{2,28}(?:\([^()]{2,24}\))?\s*[.–—-]{1,3}\s+(?=\p{Lu})/u,
  /^[^\s:|.]{3,20}(?:\s?\([^()]{3,24}\))?\s?[:|]\s*(?=\S.{40})/u,
  /^[^:.]{2,24}[-–—]\s?[“"«][^”"»]{3,30}[”"»][^:.]{0,20}:\s*/u,
  /^(?:नई दिल्ली|नयी दिल्ली|ന്യൂ ?ഡൽഹി|ന്യൂ ?ഡല്‍ഹി|புது ?டெல்லி|புதுதில்லி|న్యూ ?ఢిల్లీ|নয়া ?দিল্লি|নতুন দিল্লি|القدس المحتلة|La Habana, Cuba|Ciudad de México)\s?[.:|–—-]{1,2}\s*/u,
  /^[\x20-\x7e’‘–]{3,70}?:\s*(?=[₹\d\s.,]{0,12}[^\x00-\u024f\u2000-\u20cf])/u,
];
const clean = (t: string) => {
  let out = tidyEnd(t).replace(/\s*\.{3,}$/, '…');
  if (/[^\u0000-\u024f\u2000-\u206f]{3}/.test(out)) out = out.replace(/\s*\((?=[^()]*[a-z]{3})[\x20-\x7e’‘“”]{4,60}\)/g, '');
  for (const re of PLACED) { const rest = out.replace(re, ''); if (rest.length >= 40) out = rest; }
  return out.trim();
};
/** "Headline | Paper" and "Headline - Paper". */
export const headOf = (d: Pick<Doc, 'title' | 'outlet'>) => {
  // Telugu and Hindi papers often put an English label in front: "Hyderabad Crime News: …". The news comes after it.
  const t = tidyEnd(d.title).replace(/^[\x20-\x7e’‘–]{3,60}?\s?[:|]\s*(?=.*[\u0900-\u0dff])(?=.{24,})/u, ''), m = /^(.{12,}?)\s+[|–—-]\s+([^|–—]{2,40})$/u.exec(t), flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{M}\d]/gu, '');
  const one = m && (flat(d.outlet).includes(flat(m[2])) || flat(m[2]).includes(flat(d.outlet)) || /\|/.test(t.slice(m[1].length, m[1].length + 3))) ? m[1].trim() : t;
  // "Headline | Section | Paper"
  return one === t ? t : one.replace(/^(.{12,}?)\s+[|｜]\s+[^|｜]{2,24}$/u, '$1');
};
/** Papers that write about the whole world in this language. What they tell is not news from home, unless it names the country. */
const WORLDLY = /^(BBC|CNN|DW\b|RFI|法广|德国之声|联合国|France ?24|VOA|Al Jazeera|الجزيرة|Русская служба|Sky News|Euronews|Yahoo)/i;
const SPACELESS = /^(zh|ja)$/;
/** What papers call these countries, besides the name in the lists of the world. The name of a president stands for his country. */
const ALSO: Record<string, Record<string, string>> = {
  hi: { US: 'अमेरिका|अमेरिकी|ट्रंप|ट्रम्प', GB: 'ब्रिटेन|लंदन', RU: 'पुतिन', CN: 'चीनी|शी जिनपिंग', IL: 'इजरायल|इजराइल|नेतन्याहू', PK: 'पाक ' }, ml: { US: 'അമേരിക്ക|യുഎസ്|ട്രംപ', GB: 'ബ്രിട്ട|ബ്രിട്ടീഷ|യുകെ|ലണ്ട[നൻ]', RU: 'റഷ്യ|പുടി[നൻ]', IL: 'ഇസ്രയേ|ഇസ്രായേ|ഇസ്രാഈ|ഇസ്റാഈ|ഇസ്രേ', PK: 'പാകിസ്ഥാ|പാകിസ്താ|പാക്കിസ്|പാക് ', UA: 'യുക്രൈ|യുക്രെ|ഉക്രൈ|യുക്രേ', CU: 'ക്യൂബ', TR: 'തുർക്കി', SA: 'സഊദി|സൗദി|സൌദി|റിയാദ', QA: 'ഖത്ത|ഖത്വ|ദോഹ', AE: 'യുഎഇ|യു\\.എ\\.ഇ|ദുബ|അബുദാബ|അബൂദബ', LK: 'ശ്രീലങ്ക', BD: 'ബംഗ്ലാദേ', NP: 'നേപ്പാ', CN: 'ചൈന|ചൈനീ', JP: 'ജപ്പാ|ജാപ്പ', IQ: 'ഇറാഖ', SY: 'സിറിയ', KW: 'കുവൈ', OM: 'ഒമാ[നൻ]', AU: 'ഓസ്ട്രേലിയ|ഓസ്‌ട്രേലിയ' },
  ta: { US: 'அமெரிக்க|டிரம்ப்|ட்ரம்ப்', GB: 'பிரிட்டன்|லண்டன்', RU: 'ரஷிய|ரஷ்ய|புதின்', PK: 'பாகிஸ்தான|பாக்\\.' }, te: { US: 'అమెరికా|ట్రంప్', GB: 'బ్రిటన్|లండన్', RU: 'రష్యా|పుతిన్', PK: 'పాక్ |పాకిస్తాన్|పాకిస్థాన్' }, bn: { US: 'যুক্তরাষ্ট্র|আমেরিকা|ট্রাম্প|মার্কিন', GB: 'ব্রিটেন|লন্ডন|যুক্তরাজ্য', RU: 'পুতিন', IN: 'ভারত|দিল্লি|কলকাতা', BD: 'ঢাকা' },
  ja: { US: '米国|米大統領|アメリカ|トランプ|米軍|米政府', GB: '英国|ロンドン', RU: 'プーチン', KR: '韓国', KP: '北朝鮮' }, zh: { US: '美国|特朗普|白宫|美军|美司法|美外交|美联储|美股|美总统', GB: '英国|伦敦', RU: '俄罗斯|普京|俄军', UA: '乌克兰|泽连斯基', KR: '韩国' }, ar: { US: 'أمريكا|أميركا|الأمريكي|الأميركي|واشنطن|ترامب', GB: 'بريطانيا|لندن', RU: 'موسكو|بوتين|الروسي', IR: 'الإيراني|طهران', IL: 'الإسرائيلي|نتنياهو|الاحتلال' },
  ru: { US: 'США|Трамп|Вашингтон', GB: 'Британи|Лондон', UA: 'Украин|Киев|Зеленск|ВСУ', IR: 'Иран', CN: 'Кита' }, es: { US: 'EE\\. ?UU|EEUU|estadounidense|Trump|Washington', GB: 'Reino Unido|Londres|británic', RU: 'Putin|Moscú|rus[oa]', UA: 'Zelenski|ucranian' }, pt: { US: 'EUA|Trump|Washington|americano', GB: 'Londres|britânic', RU: 'Putin|russ[oa]', UA: 'Zelensky|ucranian' },
  fr: { US: 'États-Unis|Trump|Washington|américain', GB: 'Royaume-Uni|Londres|britannique', RU: 'Poutine|Moscou|russe', UA: 'Zelensky|ukrainien' }, de: { US: 'USA|US-|Trump|Washington|amerikanisch', GB: 'Großbritannien|London|britisch', RU: 'Russland|Putin|Moskau|russisch|Kreml', UA: 'Ukraine|Kyjiw|Kiew|Selenskyj|ukrainisch' }, id: { US: 'AS |Amerika|Trump|Washington', GB: 'Inggris|London', RU: 'Rusia|Putin' },
};
/** Places and people that stand for a country in every headline: Hormuz, Gaza, Putin. In the order es fr pt de id ru zh ja hi ar bn te ta ml, and / stands between two ways to write it. */
const HOT = `
IR|Ormuz|Ormuz|Ormuz|Hormus|Hormuz|Ормуз|霍尔木兹|ホルムズ|होर्मु/हॉर्मु|هرمز|হরমুজ|హోర్ముజ|ஹார்முஸ்/ஹோர்முஸ்|ഹോർമുസ/ഹോർമുസ്
IR|Teherán|Téhéran|Teerã|Teheran|Teheran|Тегеран|德黑兰|テヘラン|तेहरान|طهران|তেহরান|టెహ్రా|தெஹ்ரான்/டெஹ்ரான்|ടെഹ്റാ/ടെഹ്‌റാ/തെഹ്റാ
PS|Gaza|Gaza|Gaza|Gaza|Gaza|сектор Газ/сектора Газ/секторе Газ/секторе газ/сектору Газ/в Газе/В Газе/в Газу/из Газы|加沙|ガザ|गाजा/ग़ज़ा/गाज़ा|غزة|গাজা|గాజా|காசா/காஸா|ഗാസ/ഗസ്സ/ഗാസാ
RU|Moscú/Kremlin|Moscou/Kremlin|Moscou/Kremlin|Moskau/Kreml|Moskow/Kremlin|Москв/Кремл|莫斯科/克里姆林|モスクワ|मॉस्को/मास्को|موسكو/الكرملين|মস্কো|మాస్కో|மாஸ்கோ|മോസ്കോ/പുടിൻ
UA|Kiev/Kyiv|Kyiv/Kiev|Kiev/Kyiv|Kiew/Kyjiw|Kyiv/Kiev|Киев|基辅|キーウ/ウクライナ|कीव/यूक्रेन/जेलेंस्की/ज़ेलेंस्की|كييف/زيلينسكي|কিয়েভ/জেলেনস্কি|కీవ్/జెలెన్|கீவ்/ஜெலென்ஸ்கி|കീവ/കിയെവ/സെലൻസ്കി/സെലെൻസ്കി
CN|Pekín/Xi Jinping|Pékin/Xi Jinping|Pequim/Xi Jinping|Peking/Xi Jinping|Beijing/Xi Jinping|Пекин/Си Цзиньпин|北京/习近平|北京/習近平/習氏|बीजिंग/जिनपिंग/चिनफिंग|بكين/جين بينغ|বেইজিং/জিনপিং|బీజింగ్/జిన్‌పింగ్/జిన్పింగ్|பெய்ஜிங்/ஜின்பிங்|ബെയ്ജിങ/ബീജിംഗ/ബെയ്ജിംഗ/ജിൻപിങ
IL|Netanyahu/Eisenkot/Tel Aviv|Netanyahou/Nétanyahou/Tel-Aviv|Netanyahu/Tel Aviv|Netanjahu/Tel Aviv|Netanyahu/Tel Aviv|Нетаньяху/Тель-Авив|内塔尼亚胡/特拉维夫|ネタニヤフ/テルアビブ|नेतन्याहू/तेल अवीव|نتنياهو/تل أبيب|নেতানিয়াহু/তেল আবিব|నెతన్యాహు|நெதன்யாகு/நெதன்யாஹு|നെതന്യാഹു/ടെൽ അവീവ
CU|La Habana|La Havane|Havana|Havanna|Havana|Гаван|哈瓦那|ハバナ|हवाना|هافانا|হাভানা|హవానా|ஹவானா|ഹവാന
VE|Maduro/Caracas|Maduro/Caracas|Maduro/Caracas|Maduro/Caracas|Maduro/Caracas|Мадуро/Каракас|马杜罗|マドゥロ|मादुरो|مادورو|মাদুরো|మదురో|மதுரோ|മഡുറോ/മദൂറോ/മഡൂറോ
AF|talibán/talibanes/Kabul|talibans/Kaboul|Talibã/talibãs/Cabul|Taliban/Kabul|Taliban/Kabul|Талибан/талиб/Кабул|塔利班/喀布尔|タリバン/カブール|तालिबान/काबुल|طالبان/كابل|তালেবান/কাবুল|తాలిబ/కాబూల్|தாலிபான்/தலிபான்/காபூல்|താലിബാ/കാബൂ
LB|Hezbolá/Hezbollah/Beirut|Hezbollah/Beyrouth|Hezbollah/Beirute|Hisbollah/Beirut|Hizbullah/Beirut|Хезболл/Бейрут|真主党/贝鲁特|ヒズボラ/ベイルート|हिज्बुल्लाह/हिज़्बुल्लाह/बेरूत|حزب الله/بيروت|হিজবুল্লাহ/বৈরুত|హిజ్బుల్లా/బీరుట్|ஹெஸ்பொல்லா/ஹிஸ்புல்லா/பெய்ரூட்|ഹിസ്ബുല്ല/ഹിസ്ബുള്ള/ബെയ്റൂ
YE|hutí/hutíes|Houthis/houthis|houthis|Huthi/Huthis|Houthi|хусит|胡塞|フーシ|हूती/हूथी|الحوثي|হুথি|హౌతీ|ஹூதி/ஹவுதி|ഹൂതി
KP|Kim Jong|Kim Jong|Kim Jong|Kim Jong|Kim Jong|Ким Чен|金正恩|金正恩|किम जोंग|كيم جونغ|কিম জং|కిమ్ జోంగ్|கிம் ஜாங்/கிம் ஜோங்|കിം ജോങ
IN|Cachemira|Cachemire|Caxemira|Kaschmir|Kashmir|Кашмир|克什米尔|カシミール|कश्मीर|كشمير|কাশ্মীর|కాశ్మీర్/కశ్మీర్|காஷ்மீர்/காஷ்மீரில்|കശ്മീ/കാശ്മീ
US|Anthropic/OpenAI/SpaceX/Elon Musk/NASA|Anthropic/OpenAI/SpaceX/Elon Musk/NASA|Anthropic/OpenAI/SpaceX/Elon Musk/NASA|Anthropic/OpenAI/SpaceX/Elon Musk/NASA|Anthropic/OpenAI/SpaceX/Elon Musk/NASA|Anthropic/OpenAI/SpaceX/Илон Маск/НАСА|马斯克/Anthropic/OpenAI/SpaceX|マスク氏/Anthropic/OpenAI/NASA|एलन मस्क/नासा/Anthropic/OpenAI|ماسك/ناسا/Anthropic/OpenAI|ইলন মাস্ক/নাসা|ఎలాన్ మస్క్/నాసా|எலான் மஸ்க்/நாசா|ഇലോൺ മസ്ക്/നാസ
US|Casa Blanca|Maison Blanche|Casa Branca|Weißes Haus/Weiße Haus/Weißen Haus|Gedung Putih|Белый дом/Белого дома/Белом доме|白宫|ホワイトハウス|व्हाइट हाउस|البيت الأبيض|হোয়াইট হাউস|వైట్‌హౌస్/వైట్ హౌస్|வெள்ளை மாளிகை|വൈറ്റ് ഹൗസ
`.trim().split('\n').map((l) => l.split('|')), ORDER = 'es fr pt de id ru zh ja hi ar bn te ta ml'.split(' ');
/** Adjectives, capitals and leaders. Spanish, French, Arabic and German are spoken in many countries, and the country of the paper is often not the country of the news. */
const MORE: Record<string, string> = {
  es: "CU cuban[oa]|La Habana|Díaz-Canel|Raúl Castro;PA panameñ;CO colombian|Bogotá|Medellín|FARC|de la Espriella;VE venezolan|Caracas|bolívares;AR argentin|Buenos Aires|Milei;CL chilen|Santiago de Chile;PE peruan|Lima(?!\\p{L});MX mexican|Ciudad de México|CDMX|Tamaulipas|Sinaloa|Jalisco|Sheinbaum;EC ecuatorian|Quito|Guayaquil|Noboa;BO bolivian|La Paz;PY paraguay;UY uruguay|Montevideo;HN hondureñ|Tegucigalpa;SV salvadoreñ|Bukele;NI nicaragüens|Managua;CR costarricens;GT guatemaltec;DO dominican|Santo Domingo;PR puertorriqueñ;ES español|Madrid|Barcelona|Valencia|Sevilla|Andalucía|Cataluña|Sánchez;VA papa León|[Ee]l [Pp]apa(?!\\p{L})|León XIV|pontífice|Vaticano|^Papa ;DE alemán|alemana|Berlín;FR francés|francesa|París|Macron;IT italian|Roma(?!\\p{L});CN chin[oa](?!\\p{L})",
  pt: "BR brasileir|Brasília|Lula|São Paulo|Rio de Janeiro|INSS|Petrobras|STF;PT português|portuguesa|Lisboa|Porto(?!\\p{L})|Montenegro;AO angolan|Luanda;MZ moçambican|Maputo;CV cabo-verdian;VA Vaticano|Leão XIV|Papa(?!\\p{L});VE Maduro|venezuelan;CU cuban[oa]|Havana|Díaz-Canel;AR argentin[oa]|Milei;DE alemã|Berlim;FR francês|francesa|Paris(?!\\p{L})|Macron",
  fr: "FR français|Paris(?!\\p{L})|Macron|Marseille|Lyon|Oise|Élysée;CH [Ss]uisse|Genève|Zurich|Lausanne|Crans-Montana|Valais;BE belge|Bruxelles;CD congolais|Kinshasa|RDC|Goma(?!\\p{L})|Tshisekedi;SN sénégalais|Dakar;CI ivoirien|Abidjan;CM camerounais|Yaoundé|Douala;ML malien|Bamako;BF burkinabè|Ouagadougou;TN tunisien|Tunis(?!\\p{L});MG malgache|Antananarivo;DZ algérien|Alger(?!\\p{L});MA marocain|Rabat;VA Vatican|Léon XIV|pape(?!\\p{L});DE allemand|Berlin;IT italien;CA canadien|Québec|Montréal;CU cubain|La Havane;CN chinois",
  de: "DE deutsch|Deutsche|Berlin|Merz|Bundes(?:tag|regierung|kanzler|wehr)|Bayern|Hamburg|München|Köln|A\\d{1,2}(?!\\d);AT österreich|Wien(?!\\p{L})|ÖVP|FPÖ|Graz|Salzburg;CH [Ss]chweiz|Zürich|Bern(?!\\p{L})|Basel|Genf(?!\\p{L});VA Vatikan|Papst|Leo XIV;HU ungarisch|Budapest|Magyar(?!\\p{L});FR französisch|Paris(?!\\p{L})|Macron;CU kubanisch|Havanna;PL polnisch|Warschau;TR türkisch|Ankara|Istanbul;IT italienisch;CN chinesisch;NL niederländisch|Amsterdam",
  ru: "RU Росси|российск|Кремл|МРОТ|Госдум|ФСБ;BY Беларус|Белорус|белорус|Минск|Лукашенк;KZ казахстан|Астан|Алматы|Токаев;KG Кыргыз|Киргиз|киргиз|Бишкек;UA украинск|Одесс|Харьков|Днепр(?!\\p{L});US американск;CN китайск|Си Цзиньпин;IR иранск;IL израильск;TR Турци|турецк|Стамбул|Анкар;DE немецк|Берлин|Мерц;FR французск|Париж|Макрон;GB британск;IN Инди[ияюей](?!\\p{L})|индийск|Кашмир;CU Куб[аыеу](?!\\p{L})|Кубой|кубинск;PL польск|Польш;VA папа римский|Папа римский;GE грузинск|Грузи[ияюей](?!\\p{L})|Тбилиси;AM армянск|Армени|Ереван;AZ азербайджанск|Баку(?!\\p{L})",
  ar: "EG المصري|القاهرة|السيسي|الزمالك|الأهلي المصري;SA السعودي|الرياض|مكة|الحرم;IQ العراقي|بغداد;MA المغربي|الرباط|الدار البيضاء;DZ الجزائري|تبون;SD السوداني|الخرطوم|الدعم السريع|الفاشر;YE اليمني|صنعاء|عدن(?!\\p{L});SY السوري|دمشق|الشرع(?!\\p{L});AE الإماراتي|دبي|أبوظبي|أبو ظبي;JO الأردني;TN التونسي|قيس سعيد;LY الليبي|طرابلس|بنغازي|الدبيبة;LB اللبناني;PS الفلسطيني|الضفة|خان يونس|رفح(?!\\p{L});OM العماني|العُماني|مسقط|صحار;KW الكويتي;QA القطري|الدوحة;BH البحريني|المنامة;FR ماكرون|باريس|الفرنسي|فرنسي;IL ليبرمان|الكنيست|بن غفير;US تكساس|ميتا|الأميركية|الأمريكية|البنتاغون|فيرجينيا|كاليفورنيا|نيويورك;CU كوبا|كوبي;IR إيراني|الحرس الثوري;AU أسترالي;VA الفاتيكان|البابا ليو|بابا الفاتيكان",
  bn: "IN নদিয়া|পশ্চিমবঙ্গ|মোদি|মমতা|হাওড়া|মুম্বই|বিজেপি|তৃণমূল;BD বাংলাদেশ|চট্টগ্রাম|খুলনা|সিলেট|রাজশাহী|মেহেরপুর|জামায়াত|বিএনপি|তারেক রহমান;AU অস্ট্রেলিয়া|স্টার্ক",
  hi: "IN भारत|भारतीय|दिल्ली|मुंबई|यूपी|बिहार|कश्मीर;VA पोप ", ml: "IN ഇന്ത്യ|കേരള|ഡൽഹി|കൊച്ചി|തിരുവനന്തപുരം|കോഴിക്കോട്|മുഖ്യമന്ത്രി;SA മക്ക|മദീന|ഹറമ;VA മാർപാപ്പ|വത്തിക്കാ",
  ta: "IN மும்பை|இந்திய|தமிழக|தமிழ்நாடு|சென்னை|மதுரை|டெல்லி;LK கொழும்பு|யாழ்ப்பாண|அநுர;AU அவுஸ்திரேலிய", te: "IN భారత్|భారత |తెలంగాణ|హైదరాబాద్|ఆంధ్ర|చంద్రబాబు|రేవంత్",
  zh: "CN 中国|中共|国务院|上海|深圳;TW 台湾|台北|民进党|赖清德;HK 香港;SG 新加坡;VA 教宗|梵蒂冈", ja: "JP 日本|東京|大阪|首相官邸|自民党;CN 中国;TW 台湾;VA ローマ教皇", id: "ID Jakarta|Indonesia|Prabowo|Polri|Korlantas|KPK|DPR|Bandung|Surabaya|Jawa|Sumatra|Aceh;VA Paus Leo|Vatikan",
};
const more = (code: string, iso: string) => (MORE[code] ?? '').split(';').filter((x) => x.startsWith(`${iso} `)).map((x) => x.slice(3)).join('|');
const maps = new Map<string, [string, RegExp][]>();
/** The countries that a headline names, in the language of the paper. */
export function landsNamed(text: string, code: string): string[] {
  let list = maps.get(code);
  if (!list) {
    const hot = (iso: string) => HOT.filter((r) => r[0] === iso).map((r) => (r[ORDER.indexOf(code) + 1] ?? '').split('/').map((x) => x.replace(/[.*+?^${}()[\]\\]/g, '\\$&')).join('|'));
    let names: Intl.DisplayNames | undefined;
    try { names = new Intl.DisplayNames([code === 'zh' ? 'zh-Hans' : code], { type: 'region' }); } catch { /* A computer without this list only knows the names above. */ }
    const safe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Christmas Island has the name of a feast.
    list = Object.keys(COUNTRIES).filter((iso) => iso !== 'CX').flatMap((iso): [string, RegExp][] => {
      let name = names?.of(iso) ?? '';
      if (name === iso || name.length < 2) name = '';
      // Endings change in these languages, so the last sign may differ: കേരളം, കേരളത്തിൽ.
      // "Турция" becomes "в Турции" too.
      const own = name ? safe(name.length > 4 && /[^\u0000-\u024f\u2e80-\uffef]/.test(name) ? name.replace(/\p{M}*$/u, '').replace(/(?<=\p{Script=Cyrillic}{4})[аяйьыиеоу]$/u, '') : name) : '', edge = own && /^(es|pt|fr|de|id|ar)$/.test(code) ? `${own}${code === 'de' ? 's?' : ''}(?!\\p{L})` : own, all = [edge, ALSO[code]?.[iso], more(code, iso), ...hot(iso)].filter(Boolean).join('|');
      return all ? [[iso, new RegExp(SPACELESS.test(code) ? `(?:${all})` : code === 'ar' ? `(?<![\\p{L}\\p{M}])[وفبلك]?(?:${all})` : `(?<![\\p{L}\\p{M}])(?:${all})`, 'u')]] : [];
    });
    maps.set(code, list);
  }
  const all = list.flatMap(([iso, re]) => { const m = re.exec(text); return m ? [{ iso, at: m.index, end: m.index + m[0].length }] : []; });
  // "Nigeria" is not Niger, and "Papua-Neuguinea" is not Guinea.
  return all.filter((x) => !all.some((y) => y !== x && y.at <= x.at && y.end >= x.end && y.end - y.at > x.end - x.at)).sort((a, b) => a.at - b.at).map((x) => x.iso);
}
/** Some papers put an English text below a headline in their own letters. */
const ownLetters = (t: string, code: string) => { if (!/^(zh|hi|ar|bn|ru|ja|te|ta|ml)$/.test(code)) return true; const l = t.match(/\p{L}/gu) ?? []; return l.filter((x) => /[^\u0000-\u024f]/.test(x)).length > l.length * 0.6; };
const parts = (t: string) => t.match(/[^.!?।॥。！？؟…]+(?:[.!?।॥。！？؟…]+["”’」』)]*|$)/gu)?.map((x) => x.trim()).filter(Boolean) ?? [];
/** "പി. പി. ദിവ്യ": one letter with a full stop is the beginning of a name and not the end of a sentence. Numbers such as "1.5" stay whole too. */
const INITIAL = /(?:^|[\s.('"“‘])(?:[\u0B80-\u0D7F]{1,3}|\p{Lu}|\d+)\.$/u, LONE = (x: string) => { const w = /([\u0B80-\u0D7F]+)\.$/u.exec(x)?.[1]; return !w || (w.match(/\p{L}/gu)?.length ?? 0) - (w.match(/[\u0BCD\u0C4D\u0CCD\u0D4D]/gu)?.length ?? 0) < 2; };
const split = (t: string) => parts(t).reduce<string[]>((out, x) => { const last = out[out.length - 1]; if (last && INITIAL.test(last) && LONE(last)) { const gap = t.includes(`${last}${x}`) ? '' : ' '; out[out.length - 1] = `${last}${gap}${x}`; } else out.push(x); return out; }, []);
/** Whole sentences, as many as fit on one page. */
export function shortOwn(raw: string, code: string): string {
  const wide = SPACELESS.test(code), most = wide ? 150 : 340, list = split(clean(raw));
  // A sentence that the paper cut off goes when whole ones stand before it. And the last one always has its stop.
  while (list.length > 1 && /…$/.test(list[list.length - 1]) && list.slice(0, -1).join(' ').length >= (wide ? 30 : 70)) list.pop();
  const stop = wide ? '。' : /^(hi|bn)$/.test(code) ? '।' : '.', end = list.length - 1;
  if (end >= 0 && /[\p{L}\p{M}\d)%]$/u.test(list[end])) list[end] += stop;
  let out = '';
  for (const s of list) { if (out && out.length + s.length > most) break; out += (out && !SPACELESS.test(code) ? ' ' : '') + s; if (out.length > most) break; }
  if (out.length <= most + 60) return out;
  return `${SPACELESS.test(code) ? out.slice(0, most) : out.slice(0, most).replace(/\s+\S*$/, '')}…`;
}
const near = (a: string, b: string) => { const x = new Set(tokens(a)), y = tokens(b); return y.length ? y.filter((t) => x.has(t)).length / y.length : 1; };

/** Without the sentence that only says the headline once more, when others follow. */
function fresh(text: string, headline: string, least: number): string {
  const list = split(text), rest = list.length > 1 && near(headline, list[0]) > 0.85 && near(list[0], headline) > 0.7 ? list.slice(1).join(' ') : '';
  return rest.length >= least ? rest : text;
}
/** What papers put under many of their texts. */
const STOCK = /(?:continuar|seguir|sigue) leyendo|leer m[áa]s|lire (?:la suite|aussi|plus)|weiterlesen|mehr lesen|leia (?:mais|tamb[ée]m)|baca (?:juga|selengkapnya)|читать (?:далее|также)|publicad[oa] originalmente|apareci[óo] primero|originally (?:published|appeared)|est apparu en premier|haga clic|haz clic|clique aqui|cliquez ici|hier klicken|klik di sini|читайте также|подпис(?:ыв|ат)|(?:यहां|यहाँ) क्लिक|اضغط هنا|اقرأ أيضا|এখানে ক্লিক|ഇവിടെ ക്ലിക്ക്|இங்கே கிளிக்|ఇక్కడ క్లిక్/iu;
/** "He added that ..." only makes sense after the sentence before it. */
const LEANS = /^(?:es[oae]s?|est[aeo]s?|él|ella|ellos|añadió|agregó|además|también|sin embargo|asimismo|por su parte|il|elle|ils|elles|ces|cette|ce|cela|mais|aussi|er|sie|es|diese[rsmn]?|das|damit|auch|dabei|zudem|ele|ela|eles|ess[ea]s?|isso|também|além|он|она|они|это|эти|также|кроме|ia|dia|mereka|hal ini|ini|itu|selain itu|namun|वह|वे|उन्होंने|इस|इन|यह|ये|इसके|उनके|उसने|وأضاف|وأضافت|كما|هذا|هذه|وقال|وقالت|وذلك|তিনি|তারা|এই|এটি|এর|এ|அவர்|அவர்கள்|இது|இந்த|இதில்|ఆయన|ఆమె|వారు|ఇది|ఈ|ఇందులో|അദ്ദേഹം|അവർ|അവർക്ക്|ഇത്|ഈ|ഇതിന്|ഇതിൽ|ഇതോടെ)(?=[\s,])/iu;
function storyOf(all: Cluster, code: string, homes: string[]): Story | null {
  const c = { ...all, docs: all.docs.filter((d) => ownLetters(d.title, code) && ownLetters(d.summary.slice(0, 300), code)) };
  if (!c.docs.length) return null;
  const least = SPACELESS.test(code) ? 24 : 50, long = (d: Doc) => shortOwn(d.summary, code);
  const good = (d: Doc) => Math.min(long(d).length, 260) / 260 + (d.picture ? 0.4 : 0) + (1 - d.depth) * 0.3 - (/…$/.test(long(d)) ? 0.25 : 0) - (long(d).length < least ? 1 : 0);
  const docs = [...c.docs].sort((a, b) => good(b) - good(a)), lead = docs[0], headline = headOf(lead), summary = fresh(long(lead), headline, least);
  // Without a text of its own it would be a headline and nothing else.
  if (summary.length < least || near(headline, summary) > 0.95 || headline.length < 12) return null;
  const seen = new Set<string>(), sources = docs.filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)).slice(0, 12);
  // What the other papers add, each in one sentence.
  // How much of a sentence the headline and the text together have said already. Half of it may be new in words and not in sense.
  const front = new Set(roots(`${headline} ${summary}`, code)), known = (t: string) => { const r = roots(t, code); return r.filter((w) => front.has(w)).length / (r.length || 1); };
  const points: string[] = [], had = [headline, summary];
  for (const d of sources.slice(1)) {
    if (points.length > 2) break;
    // The first sentence mostly tells the news once more. Then the next one may add something.
    const s = split(clean(d.summary)).slice(0, 3).map((x) => x.replace(/(?<=[\p{L}\p{M}\d)%])$/u, SPACELESS.test(code) ? '。' : /^(hi|bn)$/.test(code) ? '।' : '.')).find((x, i) => !(STOCK.test(x) || /^\p{Ll}/u.test(x) || (x.match(/["“”«»„]/g)?.length ?? 0) % 2 > 0 || LEANS.test(x) || (i > 0 && /^\d/.test(x)) || x.length < least || x.length > 240 || /…$/.test(x) || had.some((y) => near(y, x) > 0.6) || known(x) > 0.58));
    if (!s) continue;
    points.push(`${d.outlet}: ${s}`);
    had.push(s);
    for (const w of roots(s, code)) front.add(w);
  }
  const votes = new Map<string, number>();
  for (const d of docs) { const t = partOf(d.url) ?? (d.topic !== 'world' ? d.topic : undefined); if (t) votes.set(t, (votes.get(t) ?? 0) + 1); }
  const topic = ([...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'world') as Topic, photo = lead.picture ? lead : docs.find((d) => d.picture), lands = [...new Set(docs.map((d) => d.country).filter(Boolean))];
  // The first sentence tells the news, so it gets the highlighter when more follows.
  const begin = split(summary), first = begin.length > 1 && begin[0].length > least * 0.7 && begin[0].length < (SPACELESS.test(code) ? 80 : 190) && summary.startsWith(begin[0]) ? begin[0] : '';
  // The headline says where it is, and if not, the first sentence. Otherwise it is news of the country where the paper is made.
  const named = landsNamed(headline, code), told = named.length ? [] : landsNamed(split(summary)[0] ?? summary, code), local = told.filter((iso) => homes.includes(iso));
  const at = named.length ? named.slice(0, 2) : told.length ? (local.length ? local : told).slice(0, 2) : WORLDLY.test(lead.outlet) ? [] : [lead.country];
  return {
    id: hash([...docs].sort((a, b) => a.published - b.published)[0].url), topic, countries: at, place: at.map(countryName).join(', '), headline, summary, keyline: first, points, why: '', words: [],
    picture: photo?.picture ? { url: photo.picture, credit: photo.outlet, link: photo.url } : undefined,
    sources: sources.map((d) => ({ outlet: d.outlet, country: d.country, title: headOf(d), url: d.url })), outlets: c.outlets, nations: Math.max(1, lands.length),
    publishedAt: new Date(Math.min(...docs.map((d) => d.published))).toISOString(), updatedAt: new Date(c.newest).toISOString(), toldAt: new Date(lead.published).toISOString(),
  };
}

/** "You won't believe …!!" wants a click. A plain headline wants to tell. */
const shouts = (t: string) => (/[!?]\s*[!?.]|\.\.+\s*[!?]?$|!\s*$/.test(t) ? 0.6 : /[?？]\s*$|\.\.\s|…$/.test(t) ? 0.75 : 1);
/** How many stories about films, style and sport stand among the news, when only one paper has them. */
const LIGHT: Partial<Record<Topic, number>> = { entertainment: 1, lifestyle: 0, culture: 1, sport: 2, tech: 2, health: 2 };
/** The big stories in one language, the most important first. No paper and no country takes all the places. */
export function ownNews(articles: Article[], code: string, at: number): Story[] {
  const homes = HOMES[code] ?? [], docs = articles.filter((a) => !a.kind && a.country && FITS(code, a.lang) && !NO_NEWS.test(a.title) && !NO_NEWS.test(a.summary.slice(0, 160)) && !NO_PAGE.test(a.url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]));
  if (docs.length < 8) return [];
  const papers = new Map<string, number>(), lands = new Map<string, number>(), light = new Map<Topic, number>(), out: Story[] = [];
  // The big news of the world is already there, in translation. This is for what happens at home, so that comes first.
  const local = (c: Cluster) => { const n = landsNamed(c.docs.slice(0, 3).map((d) => d.title).join(' | '), code); return n.some((iso) => homes.includes(iso)) || (!n.length && !WORLDLY.test(c.docs[0].outlet)) ? 1 : 0.5; };
  const soft = (c: Cluster) => (c.docs.filter((d) => /^(entertainment|lifestyle|culture)$/.test(partOf(d.url) ?? d.topic ?? '')).length > c.docs.length / 2 ? 0.6 : 1);
  const order = rank(group(docs), at).map((c) => ({ c, worth: c.score * local(c) * soft(c) * (c.outlets > 1 ? 1.5 : shouts(c.docs[0].title)) })).sort((a, b) => b.worth - a.worth);
  // Where few papers write in a language, each of them gets more room, so that the page is not empty.
  const taken = new Set<Cluster>(), { told, same } = comparer(code, order.slice(0, 3000).map(({ c }) => `${c.docs[0].title} ${c.docs[0].summary.slice(0, 200)}`)), had: { t: Told; at: string[] }[] = [];
  for (const [room, most] of [[2, MOST], [5, 12]]) for (const { c } of order) {
    if (out.length >= most) break;
    if (taken.has(c)) continue;
    const s = storyOf(c, code, homes);
    if (!s) continue;
    const paper = s.sources[0].outlet, land = s.sources[0].country;
    // One paper alone gets two places. What several papers report always gets one.
    if (c.outlets < 2 && (light.get(s.topic) ?? 0) >= (LIGHT[s.topic] ?? MOST)) continue;
    // The same event under another headline stays away, or the page tells it twice.
    const t = told(s.headline, toldBy(s));
    if (had.some((x) => same(x.t, t, where(x.at, s.countries) === 'far' ? 'far' : ''))) { taken.add(c); continue; }
    if (c.outlets < 2 && ((papers.get(paper) ?? 0) >= room || (homes.length > 1 && (lands.get(land) ?? 0) >= 6))) continue;
    papers.set(paper, (papers.get(paper) ?? 0) + 1);
    lands.set(land, (lands.get(land) ?? 0) + 1);
    light.set(s.topic, (light.get(s.topic) ?? 0) + 1);
    taken.add(c);
    had.push({ t, at: s.countries });
    out.push(s);
  }
  return out;
}
