// Builds src/data/gazetteer.json: words that place a story in a country (names, demonyms, capitals, big cities).
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const all = require('world-countries');
const geo = JSON.parse(readFileSync('src/data/geo.json'));
const out = {};
const add = (w, iso) => { const k = w.toLowerCase().trim(); if (k.length > 2 && !(k in out)) out[k] = iso; };
const skip = new Set(['american samoa', 'jersey', 'guernsey', 'niue', 'saint helena, ascension and tristan da cunha', 'united states minor outlying islands']);
const ordered = all.filter((c) => geo.countries[c.cca2]).sort((a, b) => b.population - a.population || b.area - a.area);
for (const c of ordered) {
  if (skip.has(c.name.common.toLowerCase())) continue;
  add(c.name.common, c.cca2); add(geo.countries[c.cca2].name, c.cca2);
}
const extra = {
  US: 'american,americans,washington,white house,pentagon,trump,new york,california,texas,florida,chicago,los angeles,u.s.,usa,nasa,fbi,senate,wall street',
  GB: 'british,britain,uk,u.k.,london,england,scotland,wales,northern ireland,scottish,welsh,downing street,westminster',
  RU: 'russian,russians,moscow,kremlin,putin', UA: 'ukrainian,ukrainians,kyiv,kiev,kharkiv,odesa,zelenskyy,zelensky,donetsk',
  CN: 'chinese,beijing,shanghai,xi jinping,shenzhen', HK: 'hong kong', TW: 'taiwanese,taipei', JP: 'japanese,tokyo,osaka', KR: 'south korean,seoul', KP: 'north korean,pyongyang,kim jong un',
  IN: 'indian,indians,new delhi,delhi,mumbai,modi,kerala,bengaluru,chennai,kolkata,hyderabad', PK: 'pakistani,islamabad,karachi,lahore', BD: 'bangladeshi,dhaka', LK: 'sri lankan,colombo', NP: 'nepali,nepalese,kathmandu', AF: 'afghan,kabul,taliban',
  IL: 'israeli,israelis,jerusalem,tel aviv,netanyahu', PS: 'palestinian,palestinians,gaza,west bank,ramallah,hamas', LB: 'lebanese,beirut,hezbollah', SY: 'syrian,damascus,aleppo', IQ: 'iraqi,baghdad,basra', IR: 'iranian,iranians,tehran,hormuz', SA: 'saudi,riyadh,jeddah', AE: 'emirati,dubai,abu dhabi,united arab emirates', QA: 'qatari,doha', YE: 'yemeni,sanaa,houthi,houthis,aden', TR: 'turkish,ankara,istanbul,erdogan,türkiye', JO: 'jordanian,amman', KW: 'kuwaiti', OM: 'omani,muscat',
  EG: 'egyptian,cairo', LY: 'libyan,tripoli', TN: 'tunisian,tunis', DZ: 'algerian,algiers', MA: 'moroccan,rabat,casablanca', SD: 'sudanese,khartoum,darfur', SS: 'south sudanese,juba', ET: 'ethiopian,addis ababa,tigray', SO: 'somali,mogadishu,al-shabaab', KE: 'kenyan,nairobi', UG: 'ugandan,kampala', TZ: 'tanzanian,dar es salaam', RW: 'rwandan,kigali', CD: 'congolese,kinshasa,goma,drc', NG: 'nigerian,abuja,lagos,boko haram', GH: 'ghanaian,accra', CI: "ivorian,abidjan,côte d'ivoire", SN: 'senegalese,dakar', ML: 'malian,bamako', BF: 'burkinabe,ouagadougou', NE: 'nigerien,niamey', CM: 'cameroonian,yaounde', ZA: 'south african,johannesburg,pretoria,cape town', ZW: 'zimbabwean,harare', ZM: 'zambian,lusaka', MZ: 'mozambican,maputo', MG: 'malagasy',
  FR: 'french,paris,macron,marseille', DE: 'german,germans,berlin,munich,frankfurt,merz', IT: 'italian,rome,milan,meloni', ES: 'spanish,madrid,barcelona,catalan', PT: 'portuguese,lisbon', NL: 'dutch,amsterdam,the hague', BE: 'belgian', AT: 'austrian,vienna', CH: 'swiss,geneva,zurich', SE: 'swedish,stockholm', NO: 'norwegian,oslo', DK: 'danish,copenhagen,greenlandic', FI: 'finnish,helsinki', PL: 'polish,warsaw', CZ: 'czech,prague', SK: 'slovak,bratislava', HU: 'hungarian,budapest,orban', RO: 'romanian,bucharest', BG: 'bulgarian,sofia', GR: 'greek,athens', RS: 'serbian,belgrade', HR: 'croatian,zagreb', IE: 'irish,dublin', BY: 'belarusian,minsk', LT: 'lithuanian,vilnius', LV: 'latvian,riga', EE: 'estonian,tallinn', MD: 'moldovan,chisinau',
  CA: 'canadian,canadians,ottawa,toronto,montreal,vancouver', MX: 'mexican,mexico city', BR: 'brazilian,brasilia,rio de janeiro,sao paulo,lula,amazon rainforest', AR: 'argentine,argentinian,buenos aires,milei', CL: 'chilean,santiago', PE: 'peruvian,lima', CO: 'colombian,bogota', VE: 'venezuelan,caracas,maduro', EC: 'ecuadorian,quito', BO: 'bolivian,la paz', CU: 'cuban,cubans,havana', HT: 'haitian,port-au-prince', DO: 'dominican', GT: 'guatemalan', HN: 'honduran', SV: 'salvadoran,bukele', PA: 'panamanian,panama canal', JM: 'jamaican',
  AU: 'australian,australians,sydney,melbourne,canberra,brisbane,queensland', NZ: 'new zealander,wellington,auckland', PG: 'papua', FJ: 'fijian',
  ID: 'indonesian,jakarta,bali', MY: 'malaysian,kuala lumpur', SG: 'singaporean', TH: 'thai,bangkok', VN: 'vietnamese,hanoi', PH: 'filipino,philippine,manila,marcos', MM: 'burmese,myanmar,yangon', KH: 'cambodian,phnom penh', LA: 'laotian', MN: 'mongolian,ulaanbaatar', KZ: 'kazakh,astana,almaty', UZ: 'uzbek,tashkent',
  GE: 'georgian,tbilisi', AM: 'armenian,yerevan', AZ: 'azerbaijani,baku', CY: 'cypriot,nicosia', XK: 'kosovar,pristina', AL: 'albanian,tirana', BA: 'bosnian,sarajevo', MK: 'macedonian,skopje', SI: 'slovenian,ljubljana', IS: 'icelandic,reykjavik',
};
for (const [iso, words] of Object.entries(extra)) for (const w of words.split(',')) out[w] = iso;
delete out['jordan']; delete out['chad']; delete out['georgia']; delete out['guinea']; delete out['dominica'];
out['jordan'] = 'JO'; out['lake chad'] = 'TD'; out['guinea'] = 'GN';
writeFileSync('src/data/gazetteer.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'words', JSON.stringify(out).length, 'bytes');
