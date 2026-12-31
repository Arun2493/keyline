// Builds newsroom/sources.json: news sites from every region.
// Base list: github.com/kagisearch/kite-public (MIT licence, kept up to date by its community), plus our own picks.
// Usage: node tools/build-sources.mjs path/to/kite-public
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const world = require('world-countries');
const dir = process.argv[2];
const kite = JSON.parse(readFileSync(`${dir}/kite_feeds.json`));
const media = JSON.parse(readFileSync(`${dir}/media_data.json`));
const own = readFileSync('src/lib/sources.ts', 'utf8').match(/const RAW = `\n([\s\S]*?)`;/)[1].trim().split('\n').map((l) => l.split('|'));

const nameOf = new Map(media.flatMap((m) => m.domains.map((d) => [d.replace(/^www\./, ''), m.organization])));
const iso = {};
for (const c of world) { iso[c.name.common.toLowerCase()] = c.cca2; for (const a of c.altSpellings) if (a.length > 3) iso[a.toLowerCase()] ??= c.cca2; }
Object.assign(iso, { usa: 'US', uk: 'GB', 'dr congo': 'CD', 'the netherlands': 'NL', palestine: 'PS', 'hong kong': 'HK', macau: 'MO', 'czech republic': 'CZ', turkey: 'TR', 'south korea': 'KR', 'north macedonia': 'MK', 'switzerland (de)': 'CH', 'switzerland (fr)': 'CH', 'switzerland (it)': 'CH', kosovo: 'XK' });
const topics = { Economy: 'business', Finance: 'business', Retail: 'business', Energy: 'business', AI: 'tech', Cybersecurity: 'tech', Robotics: 'tech', Space: 'science', 'Quantum Physics': 'science', Psychology: 'health', Medicine: 'health', 'Climate Change': 'climate', Soccer: 'sport', Cricket: 'sport', 'Formula 1': 'sport', Movies: 'entertainment', Music: 'entertainment' };
const wide = { Africa: 1, Asia: 1, Europe: 1, 'Middle East': 1, Caribbean: 1, 'Central and South America': 1 };

// Where a site is based: from the media list, or else from the ending of its address (.ke is Kenya).
const based = new Map(media.flatMap((m) => m.domains.map((d) => [d.replace(/^www\./, ''), iso[m.country?.toLowerCase()] ?? ''])));
const byEnding = new Map(world.map((c) => [c.cca2 === 'GB' ? 'uk' : c.cca2.toLowerCase(), c.cca2]));
for (const t of ['tv', 'me', 'io', 'co', 'ai', 'fm', 'am', 'cc', 'ws', 'to', 'la', 'ly', 'gg', 'sh', 'ac', 'eu', 'su', 'st', 'nu', 'pw', 'vc', 'sc', 'gs', 'ms', 'tk', 'ml', 'ga', 'cf', 'gq']) byEnding.delete(t);
const KNOWN = {
  MA: 'hespress.com moroccoworldnews.com', KE: 'businessdailyafrica.com nation.africa', GB: 'autosport.com planetf1.com racefans.net crash.net astronomynow.com african.business africanbusinessmagazine.com bmj.com digitalspy.com nme.com cerncourier.com physicsworld.com risk.net football-italia.net football-espana.net', FR: 'jeuneafrique.com euractiv.com africa24tv.com afrik.com touteleurope.eu',
  ZA: 'cnbcafrica.com howwemadeitinafrica.com memeburn.com', ET: 'addisfortune.news', MZ: 'aimnews.org', ER: 'awate.com', HK: 'asiasentinel.com asiatimes.com hongkongfp.com', BT: 'dailybhutan.com', SG: 'asiaone.com', TH: 'chiangraitimes.com khaosodenglish.com asianews.network', JP: 'asia.nikkei.com',
  BD: 'dhakatribune.com', NP: 'thetimesofnepal.com onlinekhabar.com english.onlinekhabar.com khojsamachar.com', KH: 'cambodiadaily.com english.cambodiadaily.com', JM: 'jamaicaobserver.com', TT: 'ebuzztt.com', VC: 'iwnsvg.com', KN: 'winnmediaskn.com wicnews.com', BS: 'thenassauguardian.com', AG: 'antigua.news', BB: 'nationnews.com cananewsonline.com',
  LC: 'stluciachronicle.com', SV: 'elsalvadortimes.com', NI: 'confidencial.digital', EC: 'elcomercio.com', DO: 'elnacional.com', UY: 'es.mercopress.com', GT: 'prensalibre.com', CR: 'nacion.com', PA: 'prensa.com', CO: 'eltiempo.com', PR: 'elnuevodia.com', AR: 'infobae.com', LV: 'baltictimes.com', BE: 'eurreporter.co eureporter.co europeannewsroom.com commission.europa.eu',
  AU: 'newatlas.com', IN: 'livemint.com', LA: 'laotiantimes.com', HR: 'helpnetsecurity.com', DE: 'motorsport-total.com', SE: 'thelocal.com', BG: 'actualno.com', US: 'pitchfork.com consequence.net vibe.com racer.com therobotreport.com krebsonsecurity.com earthsky.org thetransmitter.org bleepingcomputer.com cyberscoop.com darkreading.com bankingdive.com kiplinger.com deadline.com indiewire.com spin.com billboard.com hollywoodreporter.com neurosciencenews.com neurologylive.com astrobiology.com astronomy.com americaspace.com ama-assn.org singularityhub.com', PH: 'goodnewspilipinas.com',
};
for (const [cc, hosts] of Object.entries(KNOWN)) for (const h of hosts.split(' ')) based.set(h, cc);
const placeOf = (h) => based.get(h) || byEnding.get(h.split('.').pop()) || '';

const seen = new Set(), out = [];
const host = (u) => new URL(u).hostname.replace(/^(www|feeds?|rss|en)\./, '');
// Sites that do not want to be in other apps, and personal blogs.
const skip = /nytimes|feedburner|blogspot|europeantimes|theloop\.ecpr|officialblogofunio|europrospects|euroculturer|eu-startups|europeansting|polishexpress|eupoliticalreport|tass\.com/i;
// Topic lists mix news sites with company blogs and fan pages, so only known news sites come from there.
const trusted = new RegExp(`(^|\.)(${('bankingdive.com kiplinger.com livemint.com retailgazette.co.uk bleepingcomputer.com cyberscoop.com darkreading.com citizenlab.ca krebsonsecurity.com helpnetsecurity.com therobotreport.com newatlas.com singularityhub.com techxplore.com ' +
  'phys.org cerncourier.com physicsworld.com americaspace.com astrobiology.com astronomy.com astronomynow.com earthsky.org ama-assn.org bmj.com imt.ie aerzteblatt.de neurosciencenews.com neurologylive.com thetransmitter.org ' +
  'nzherald.co.nz autosport.com motorsport-total.com racefans.net planetf1.com crash.net racer.com cbssports.com football-italia.net football-espana.net ' +
  'deadline.com indiewire.com digitalspy.com hollywoodreporter.com spin.com billboard.com nme.com vibe.com consequence.net pitchfork.com').replace(/\./g, '\.').replace(/ /g, '|')})$`);
const junk = /news\.google|reddit|youtube|podcast|forum|\/tag\/|\/topic\/|mastodon|bsky|medium\.com|substack|github|comments|weather|jobs|horoscop/i;
const add = (x) => { if (seen.has(x.url)) return false; seen.add(x.url); out.push(x); return true; };

const kindOf = (f) => (f.includes('o') ? 'opinion' : f.includes('m') ? 'magazine' : f.includes('f') ? 'fact' : undefined);
for (const [outlet, country, url, topic, flags = ''] of own) add({ url, outlet, country, topic, ...(kindOf(flags) ? { kind: kindOf(flags) } : {}) });
// More editorials and magazines, left, right and centre, from several continents.
const extra = `
The Economist|GB|https://www.economist.com/leaders/rss.xml|o
Financial Times|GB|https://www.ft.com/opinion?format=rss|o
The Globe and Mail|CA|https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/opinion/|o
Project Syndicate|CZ|https://www.project-syndicate.org/rss|o
The Indian Express|IN|https://indianexpress.com/section/opinion/feed/|o
The Standard|KE|https://www.standardmedia.co.ke/rss/opinion.php|o
Nairobi Leo|KE|https://nairobileo.co.ke/feed/opinions|o
CGTN|CN|https://www.cgtn.com/subscribe/rss/section/opinion.xml|o
Le Temps|CH|https://www.letemps.ch/opinions.rss|o|fr
Yomiuri Shimbun|JP|https://assets.wor.jp/rss/rdf/yomiuri/editorial.rdf|o|ja
Mainichi Shimbun|JP|https://mainichi.jp/rss/etc/opinion.rss|o|ja
Liberty Times|TW|https://news.ltn.com.tw/rss/opinion.xml|o|zh-Hant
Ekonomichna Pravda|UA|https://epravda.com.ua/rss/column/|o|uk
Danas|RS|https://www.danas.rs/kolumna/feed/|o|sr
The Spectator|GB|https://www.spectator.co.uk/feed|m
New Statesman|GB|https://www.newstatesman.com/feed|m
The Atlantic|US|https://www.theatlantic.com/feed/all/|m
TIME|US|https://time.com/feed/|m
Foreign Policy|US|https://foreignpolicy.com/feed/|m
Foreign Affairs|US|https://www.foreignaffairs.com/rss.xml|m
Reason|US|https://reason.com/latest/feed/|m
Noema|US|https://www.noemamag.com/feed/|m
New Lines|US|https://newlinesmag.com/feed/|m
Americas Quarterly|US|https://www.americasquarterly.org/feed/|m
WIRED|US|https://www.wired.com/feed/rss|m||tech
MIT Technology Review|US|https://www.technologyreview.com/feed/|m||tech
Scientific American|US|https://www.scientificamerican.com/platform/syndication/rss/|m||science
Nautilus|US|https://nautil.us/feed/|m||science
Popular Science|US|https://www.popsci.com/feed/|m||science
Fortune|US|https://fortune.com/feed/|m||business
New Scientist|GB|https://www.newscientist.com/feed/home/|m||science
Aeon|AU|https://aeon.co/feed.rss|m
Der Spiegel International|DE|https://www.spiegel.de/international/index.rss|m
Frontline|IN|https://frontline.thehindu.com/feeder/default.rss|m
India Today|IN|https://www.indiatoday.in/rss/home|m
The Africa Report|FR|https://www.theafricareport.com/feed/|m
The Independent|GB|https://www.independent.co.uk/voices/rss|o
The Telegraph|GB|https://www.telegraph.co.uk/opinion/rss.xml|o
Le Monde|FR|https://www.lemonde.fr/en/opinion/rss_full.xml|o
The Kyiv Independent|UA|https://kyivindependent.com/tag/opinion/rss/|o
The Moscow Times|RU|https://www.themoscowtimes.com/rss/opinion|o
National Post|CA|https://nationalpost.com/category/opinion/feed.xml|o
Toronto Star|CA|https://www.thestar.com/search/?f=rss&t=article&c=opinion*&l=50&s=start_time&sd=desc|o
Jamaica Gleaner|JM|https://jamaica-gleaner.com/feed/commentary.xml|o
Stabroek News|GY|https://www.stabroeknews.com/category/opinion/editorial/feed/|o
Hindustan Times|IN|https://www.hindustantimes.com/feeds/rss/opinion/rssfeed.xml|o
The Japan Times|JP|https://www.japantimes.co.jp/opinion/feed/|o
Taipei Times|TW|https://www.taipeitimes.com/xml/editorials.rss|o
East Asia Forum|AU|https://eastasiaforum.org/feed/|o
The Sydney Morning Herald|AU|https://www.smh.com.au/rss/opinion.xml|o
NZ Herald|NZ|https://www.nzherald.co.nz/arc/outboundfeeds/rss/section/opinion/?outputType=xml&_website=nzh|o
The National|AE|https://www.thenationalnews.com/arc/outboundfeeds/rss/category/opinion/?outputType=xml|o
Daily News Egypt|EG|https://www.dailynewsegypt.com/category/opinion/feed/|o
The Jerusalem Post|IL|https://www.jpost.com/rss/rssfeedsopinion.aspx|o
Premium Times|NG|https://www.premiumtimesng.com/category/opinion/feed|o
The Punch|NG|https://punchng.com/topics/editorial/feed/|o
Daily Maverick|ZA|https://www.dailymaverick.co.za/section/opinionista/feed/|o
The Nation|US|https://www.thenation.com/feed/?post_type=article|m
Jacobin|US|https://jacobin.com/feed/|m
Mother Jones|US|https://www.motherjones.com/feed/|m
The American Conservative|US|https://www.theamericanconservative.com/feed/|m
Commentary|US|https://www.commentary.org/feed/|m
The Dispatch|US|https://thedispatch.com/feed/|m
Harper’s Magazine|US|https://harpers.org/feed/|m
The Spectator World|US|https://thespectator.com/feed/|m
UnHerd|GB|https://unherd.com/feed/|m
The Critic|GB|https://thecritic.co.uk/feed/|m
The Walrus|CA|https://thewalrus.ca/feed/|m
Maclean’s|CA|https://macleans.ca/feed/|m
Inside Story|AU|https://insidestory.org.au/feed/|m
The Spinoff|NZ|https://thespinoff.co.nz/feed|m
New African|GB|https://newafricanmagazine.com/feed/|m
African Arguments|GB|https://africanarguments.org/feed/|m
Worldcrunch|FR|https://worldcrunch.com/feeds/feed.rss|m
New Eastern Europe|PL|https://neweasterneurope.eu/feed/|m
Social Europe|DE|https://www.socialeurope.eu/feed|m
IEEE Spectrum|US|https://spectrum.ieee.org/feeds/feed.rss|m||tech
Undark|US|https://undark.org/feed/|m||science
Science News|US|https://www.sciencenews.org/feed|m||science
Big Think|US|https://bigthink.com/feed/|m||science
Cosmos|AU|https://cosmosmagazine.com/feed/|m||science
Our World in Data|GB|https://ourworldindata.org/atom.xml|m||science
Grist|US|https://grist.org/feed/|m||climate
Yale Environment 360|US|https://e360.yale.edu/feed.xml|m||climate
Psyche|AU|https://psyche.co/feed.rss|m||health
Fast Company|US|https://www.fastcompany.com/latest/rss|m||business
Inc.|US|https://www.inc.com/rss/|m||business
Entrepreneur|US|https://www.entrepreneur.com/latest.rss|m||business
Literary Hub|US|https://lithub.com/feed/|m||culture
Atlas Obscura|US|https://www.atlasobscura.com/feeds/latest|m||culture
The Paris Review|US|https://www.theparisreview.org/blog/feed/|m||culture
Saveur|US|https://www.saveur.com/feed/|m||culture
Vogue|US|https://www.vogue.com/feed/rss|m||culture
Vanity Fair|US|https://www.vanityfair.com/feed/rss|m||culture
Condé Nast Traveler|US|https://www.cntraveler.com/feed/rss|m||culture
London Review of Books|GB|https://www.lrb.co.uk/feeds/rss|m||culture
History Today|GB|https://www.historytoday.com/feed/rss.xml|m||culture
ArtReview|GB|https://artreview.com/feed/|m||culture
Nippon.com|JP|https://www.nippon.com/en/rss-all/|m||culture
Tokyo Weekender|JP|https://www.tokyoweekender.com/feed/|m||culture
Little White Lies|GB|https://lwlies.com/feed/|m||entertainment
World Soccer|GB|https://www.worldsoccer.com/feed|m||sport
Mexico News Daily|MX|https://mexiconewsdaily.com/feed/|n
The Moscow Times|RU|https://www.themoscowtimes.com/rss/news|n
Notes from Poland|PL|https://notesfrompoland.com/feed/|n
Focus Taiwan|TW|https://focustaiwan.tw/rss/news.xml|n
The Kathmandu Post|NP|https://kathmandupost.com/rss|n
Buenos Aires Times|AR|https://www.batimes.com.ar/feed|n
Jamaica Gleaner|JM|https://jamaica-gleaner.com/feed/rss.xml|n
Fiji Times|FJ|https://www.fijitimes.com.fj/feed/|n
Post-Courier|PG|https://www.postcourier.com.pg/feed/|n
Islands Business|FJ|https://islandsbusiness.com/feed/|n
Cook Islands News|CK|https://www.cookislandsnews.com/feed/|n
Solomon Star|SB|https://www.solomonstarnews.com/feed/|n
Kaniva Tonga|TO|https://www.kanivatonga.co.nz/feed/|n
Tatoli|TL|https://en.tatoli.tl/feed/|n
Daily Monitor|UG|https://www.monitor.co.ug/uganda/rss.xml|n
The Herald|ZW|https://www.herald.co.zw/feed/|n
New Zimbabwe|ZW|https://www.newzimbabwe.com/feed/|n
Lusaka Times|ZM|https://www.lusakatimes.com/feed/|n
The Namibian|NA|https://www.namibian.com.na/feed/|n
Nyasa Times|MW|https://www.nyasatimes.com/feed/|n
Sudan Tribune|SD|https://sudantribune.com/feed/|n
Journal du Cameroun|CM|https://www.journalducameroun.com/en/feed/|n
Libya Herald|LY|https://libyaherald.com/feed/|n
Club of Mozambique|MZ|https://clubofmozambique.com/feed/|n
Agence de Presse Sénégalaise|SN|https://aps.sn/feed/|n|fr
Tunisie Numérique|TN|https://www.tunisienumerique.com/feed/|n|fr
The Haitian Times|HT|https://haitiantimes.com/feed/|n
Khaama Press|AF|https://www.khaama.com/feed/|n
The Astana Times|KZ|https://astanatimes.com/feed/|n
Gazeta.uz|UZ|https://www.gazeta.uz/en/rss/|n
Lead Stories|US|https://leadstories.com/atom.xml|f
PesaCheck|KE|https://pesacheck.org/feed|f
Dubawa Ghana|GH|https://ghana.dubawa.org/category/fact-check/feed/|f
Science Feedback|FR|https://science.feedback.org/feed/|f
StopFake|UA|https://www.stopfake.org/en/feed/|f
Chequeado|AR|https://chequeado.com/feed/|f|es
Maldita|ES|https://maldita.es/feed/|f|es
Aos Fatos|BR|https://www.aosfatos.org/noticias/feed/|f|pt
Correctiv|DE|https://correctiv.org/faktencheck/feed/|f|de
Factual|RO|https://www.factual.ro/feed/|f|ro`.trim().split('\n').map((l) => l.split('|'));
for (const [outlet, country, url, k, lang, topic] of extra) add({ url, outlet, country, topic: topic || 'world', ...(lang ? { lang } : {}), ...(kindOf(k) ? { kind: kindOf(k) } : {}) });

// Films, series, music and games from every part of the world. Nearly all of these come from the entertainment list of the same project.
const fun = `
The Hollywood Reporter|US|https://www.hollywoodreporter.com/feed/rss/
Deadline|US|https://deadline.com/feed/rss/
TheWrap|US|https://www.thewrap.com/feed/
UPI|US|https://rss.upi.com/news/entertainment_news.rss
NPR|US|https://feeds.npr.org/1045/rss.xml
NPR|US|https://feeds.npr.org/1039/rss.xml
Rolling Stone|US|https://www.rollingstone.com/music/music-news/feed/
Polygon|US|https://www.polygon.com/feed/
Digital Spy|GB|https://www.digitalspy.com/rss/all.xml
GamesIndustry.biz|GB|https://www.gamesindustry.biz/feed
CBC News|CA|https://www.cbc.ca/webfeed/rss/rss-arts
Pinkvilla|IN|https://www.pinkvilla.com/rss.xml
Times Now|IN|https://www.timesnownews.com/feeds/gns-en-entertainment.xml
The Asian Age|IN|https://www.asianage.com/category/entertainment/google_feeds.xml
Telly Express|IN|https://www.tellyexpress.com/feed/
The Express Tribune|PK|https://tribune.com.pk/feed/life-style
Koreaboo|KR|https://www.koreaboo.com/feed/
The Dong-A Ilbo|KR|https://rss.donga.com/show.xml|ko
Hankyung|KR|https://www.hankyung.com/feed/entertainment|ko
Nifty News|JP|https://news.nifty.com/rss/topics_entame.xml|ja
Famitsu|JP|https://www.famitsu.com/rss/fcom_all.rdf|ja
Dimsum Daily|HK|https://www.dimsumdaily.hk/category/entertainment/feed/
8days|SG|https://www.8days.sg/rss
Detik|ID|https://hot.detik.com/rss|id
Liputan6|ID|https://feed.liputan6.com/rss/showbiz|id
CNN Indonesia|ID|https://www.cnnindonesia.com/hiburan/rss|id
Media Hiburan|MY|https://www.mediahiburan.my/feed|ms
Daily News|TH|https://www.dailynews.co.th/news/news_group/entertainment/feed|th
Philippine Daily Inquirer|PH|https://entertainment.inquirer.net/feed
Nine|AU|https://celebrity.nine.com.au/rss
Pedestrian|AU|https://www.pedestrian.tv/entertainment/feed/
IOL|ZA|https://iol.co.za/rss/iol/entertainment/
News24|ZA|https://feeds.24.com/articles/life/life/arts-and-entertainment/rss
Legit.ng|NG|https://www.legit.ng/rss/entertainment.rss
Arise News|NG|https://www.arise.tv/category/entertainment/feed/
Ripples Nigeria|NG|https://www.ripplesnigeria.com/entertainment/feed/
Graphic Online|GH|https://www.graphic.com.gh/entertainment.feed?type=rss
The Kenya Times|KE|https://thekenyatimes.com/culture/feed/
The Standard|KE|https://www.standardmedia.co.ke/rss/entertainment.php
Africanews|CG|https://www.africanews.com/feed/rss?themes=culture
Rolling Stone Africa|ZA|https://rollingstoneafrica.com/feed/
Afrique Showbiz|CM|https://afriqueshowbiz.com/feed/|fr
Metrópoles|BR|https://www.metropoles.com/entretenimento/feed|pt
Jovem Pan|BR|https://jovempan.com.br/entretenimento/feed|pt
IstoÉ|BR|https://istoe.com.br/entretenimento/feed|pt
Infobae|AR|https://www.infobae.com/arc/outboundfeeds/rss/category/entretenimiento/|es
El Espectador|CO|https://www.elespectador.com/arc/outboundfeeds/discover/category/entretenimiento/?outputType=xml|es
Le HuffPost|FR|https://www.huffingtonpost.fr/divertissement/rss_headline.xml|fr
franceinfo|FR|https://www.franceinfo.fr/culture/musique.rss|fr
t-online|DE|https://www.t-online.de/unterhaltung/feed.rss|de
De Telegraaf|NL|https://www.telegraaf.nl/entertainment/rss|nl
HLN|BE|https://www.hln.be/showbizz/rss.xml|nl
Expressen|SE|https://feeds.expressen.se/noje/|sv
TV 2|NO|https://www.tv2.no/rss/underholdning|no
Iltalehti|FI|https://www.iltalehti.fi/rss/viihdeuutiset.xml|fi
Libertatea|RO|https://www.libertatea.ro/entertainment/feed|ro
Kurir|RS|https://www.kurir.rs/rss/zabava|sr
o2|PL|https://rozrywka.o2.pl/rss/aktualnosci|pl
Soul Arabia|EG|https://soularabia.net/ar/category/%d8%aa%d8%b1%d9%81%d9%8a%d9%87/feed/|ar`.trim().split('\n').map((l) => l.split('|'));
for (const [outlet, country, url, lang] of fun) add({ url, outlet, country, topic: 'entertainment', ...(lang ? { lang } : {}) });

const take = (feeds, limit, base) => {
  const hosts = new Map();
  const scored = feeds.filter((u) => typeof u === 'string' && /^https?:/.test(u) && !junk.test(u) && !skip.test(u) && (base.topic === 'world' || nameOf.has(host(u)) || trusted.test(host(u))))
    .map((u, i) => ({ u, s: (nameOf.has(host(u)) ? -100 : 0) + new URL(u).pathname.length + i * 0.2 })).sort((a, b) => a.s - b.s);
  let n = 0;
  for (const { u } of scored) {
    const h = host(u);
    if (n >= limit) break;
    if ((hosts.get(h) ?? 0) >= 1 || out.some((x) => host(x.url) === h && x.topic === base.topic)) continue;
    if (add({ url: u, outlet: nameOf.get(h) ?? '', ...base, country: base.country || placeOf(h) })) { hosts.set(h, 1); n++; }
  }
  return n;
};
const report = {};
for (const [name, v] of Object.entries(kite)) {
  const cc = iso[name.toLowerCase()];
  if (cc) report[cc] = (report[cc] ?? 0) + take(v.feeds, 9, { country: cc, topic: 'world', lang: v.source_language });
  else if (topics[name]) take(v.feeds, 9, { country: '', topic: topics[name] });
  else if (wide[name]) take(v.feeds, 30, { country: '', topic: 'world' });
}
writeFileSync('newsroom/sources.json', '[\n' + out.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
const nations = new Set(out.map((x) => x.country).filter(Boolean));
console.log(out.length, 'feeds,', nations.size, 'countries,', out.filter((x) => x.kind === 'opinion').length, 'opinion,', out.filter((x) => x.kind === 'magazine').length, 'magazines,', out.filter((x) => x.kind === 'fact').length, 'fact checks, languages', [...new Set(out.map((x) => x.lang).filter(Boolean))].length);
