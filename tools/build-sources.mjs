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
The Moscow Times|RU|https://www.themoscowtimes.com/rss/opinion|o
National Post|CA|https://nationalpost.com/category/opinion/feed.xml|o
Toronto Star|CA|https://www.thestar.com/search/?f=rss&t=article&c=opinion*&l=50&s=start_time&sd=desc|o
Hindustan Times|IN|https://www.hindustantimes.com/feeds/rss/opinion/rssfeed.xml|o
The Japan Times|JP|https://www.japantimes.co.jp/opinion/feed/|o
NZ Herald|NZ|https://www.nzherald.co.nz/arc/outboundfeeds/rss/section/opinion/?outputType=xml&_website=nzh|o
The National|AE|https://www.thenationalnews.com/arc/outboundfeeds/rss/category/opinion/?outputType=xml|o
Daily News Egypt|EG|https://www.dailynewsegypt.com/category/opinion/feed/|o
The Jerusalem Post|IL|https://www.jpost.com/rss/rssfeedsopinion.aspx|o
Premium Times|NG|https://www.premiumtimesng.com/category/opinion/feed|o
The Punch|NG|https://punchng.com/topics/editorial/feed/|o
The Nation|US|https://www.thenation.com/feed/?post_type=article|m
Jacobin|US|https://jacobin.com/feed/|m
Mother Jones|US|https://www.motherjones.com/feed/|m
The American Conservative|US|https://www.theamericanconservative.com/feed/|m
Commentary|US|https://www.commentary.org/feed/|m
The Dispatch|US|https://thedispatch.com/feed/|m
UnHerd|GB|https://unherd.com/feed/|m
Inside Story|AU|https://insidestory.org.au/feed/|m
New African|GB|https://newafricanmagazine.com/feed/|m
African Arguments|GB|https://africanarguments.org/feed/|m
New Eastern Europe|PL|https://neweasterneurope.eu/feed/|m
Social Europe|DE|https://www.socialeurope.eu/feed|m
IEEE Spectrum|US|https://spectrum.ieee.org/feeds/feed.rss|m||tech
Undark|US|https://undark.org/feed/|m||science
Science News|US|https://www.sciencenews.org/feed|m||science
Big Think|US|https://bigthink.com/feed/|m||science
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
Nippon.com|JP|https://www.nippon.com/en/rss-all/|m||culture
Tokyo Weekender|JP|https://www.tokyoweekender.com/feed/|m||culture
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

// Free analysis that readers asked for. Some of these sites have no feed, there `links` says how the address of an article looks.
for (const x of [
 {
  "url":"https://www.theguardian.com/profile/editorial/rss",
  "outlet":"The Guardian",
  "country":"GB",
  "topic":"world",
  "kind":"opinion"
 },
 {
  "url":"https://www.cfr.org/feed",
  "outlet":"Council on Foreign Relations",
  "country":"US",
  "topic":"world",
  "kind":"opinion",
  "slow":true
 },
 {
  "url":"https://cepr.org/rss/vox-content",
  "outlet":"VoxEU",
  "country":"GB",
  "topic":"business",
  "kind":"opinion",
  "slow":true
 },
 {
  "url":"https://www.imf.org/en/Blogs/index.md",
  "outlet":"IMF Blog",
  "country":"US",
  "topic":"business",
  "kind":"opinion",
  "slow":true,
  "links":"^https://www\\.imf\\.org/en/blogs/articles/20\\d\\d/\\d\\d/\\d\\d/[\\w-]+$"
 },
 {
  "url":"https://www.brookings.edu/",
  "outlet":"Brookings",
  "country":"US",
  "topic":"world",
  "kind":"opinion",
  "slow":true,
  "links":"^https://www\\.brookings\\.edu/articles/[\\w-]+/?$"
 },
 {
  "outlet":"Foreign Policy Research Institute",
  "country":"US",
  "topic":"world",
  "kind":"opinion",
  "slow":true,
  "links":"^https://www\\.fpri\\.org/article/20\\d\\d/\\d\\d/[\\w-]+/?$"
 },
 {
  "outlet":"Foreign Policy Research Institute",
  "country":"US",
  "topic":"world",
  "kind":"opinion",
  "slow":true
 }
]) add(x);

// Food, travel, home and family, for the section Lifestyle.
const life = `
The Guardian|GB|https://www.theguardian.com/lifeandstyle/rss
The Guardian|GB|https://www.theguardian.com/food/rss
The Guardian|GB|https://www.theguardian.com/travel/rss
The Independent|GB|https://www.independent.co.uk/life-style/rss
The Independent|GB|https://www.independent.co.uk/travel/rss
BBC Travel|GB|https://www.bbc.com/travel/feed.rss
Good Food|GB|https://www.bbcgoodfood.com/feed
Dezeen|GB|https://www.dezeen.com/feed/
Wanderlust|GB|https://www.wanderlustmagazine.com/feed/
NPR|US|https://feeds.npr.org/1053/rss.xml
HuffPost|US|https://www.huffpost.com/section/life/feed
Fox News|US|https://moxie.foxnews.com/google-publisher/travel.xml
CBS News|US|https://www.cbsnews.com/latest/rss/moneywatch/travel
Bon Appétit|US|https://www.bonappetit.com/feed/rss
Epicurious|US|https://www.epicurious.com/feed/rss
Eater|US|https://www.eater.com/rss/index.xml
The Kitchn|US|https://www.thekitchn.com/main.rss
Apartment Therapy|US|https://www.apartmenttherapy.com/main.rss
Delish|US|https://www.delish.com/rss/all.xml/
Good Housekeeping|US|https://www.goodhousekeeping.com/rss/all.xml/
House Beautiful|US|https://www.housebeautiful.com/rss/all.xml/
Men’s Health|US|https://www.menshealth.com/rss/all.xml/
Women’s Health|US|https://www.womenshealthmag.com/rss/all.xml/
Runner’s World|US|https://www.runnersworld.com/rss/all.xml/
ELLE|US|https://www.elle.com/rss/all.xml/
GQ|US|https://www.gq.com/feed/rss
Allure|US|https://www.allure.com/feed/rss
SELF|US|https://www.self.com/feed/rss
Well+Good|US|https://www.wellandgood.com/feed/
Hindustan Times|IN|https://www.hindustantimes.com/feeds/rss/lifestyle/rssfeed.xml
The Times of India|IN|https://timesofindia.indiatimes.com/rssfeeds/2886704.cms
The Hindu|IN|https://www.thehindu.com/life-and-style/feeder/default.rss
NDTV Food|IN|https://feeds.feedburner.com/ndtvcooks-latest
The Straits Times|SG|https://www.straitstimes.com/news/life/rss.xml
CNA Lifestyle|SG|https://cnalifestyle.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml
South China Morning Post|HK|https://www.scmp.com/rss/94/feed
Malay Mail|MY|https://www.malaymail.com/feed/rss/life
Malay Mail|MY|https://www.malaymail.com/feed/rss/eat-drink
Bangkok Post|TH|https://www.bangkokpost.com/rss/data/life.xml
Inquirer|PH|https://lifestyle.inquirer.net/feed
Philstar|PH|https://www.philstar.com/rss/lifestyle
Rappler|PH|https://www.rappler.com/life-and-style/feed/
The Daily Star|BD|https://www.thedailystar.net/life-living/rss.xml
Daily Sabah|TR|https://www.dailysabah.com/rssFeed/life
Euronews|FR|https://www.euronews.com/rss?format=mrss&level=vertical&name=travel
RTE News|IE|https://www.rte.ie/feeds/rss/?index=/lifestyle/
NZ Herald|NZ|https://www.nzherald.co.nz/arc/outboundfeeds/rss/section/lifestyle/?outputType=xml&_website=nzh
RNZ|NZ|https://www.rnz.co.nz/rss/life.xml
The South African|ZA|https://www.thesouthafrican.com/lifestyle/feed/
The Guardian Nigeria|NG|https://guardian.ng/life/feed/
The Punch|NG|https://punchng.com/topics/lifestyle/feed/
The Standard|KE|https://www.standardmedia.co.ke/rss/evewoman.php
The National|AE|https://www.thenationalnews.com/arc/outboundfeeds/rss/category/lifestyle/?outputType=xml`.trim().split('\n').map((l) => l.split('|'));
for (const [outlet, country, url] of life) add({ url, outlet, country, topic: 'lifestyle' });

// Pages about politics at home, for the section Politics.
const polit = `
BBC News|GB|https://feeds.bbci.co.uk/news/politics/rss.xml
The Guardian|GB|https://www.theguardian.com/politics/rss
The Guardian|US|https://www.theguardian.com/us-news/us-politics/rss
Sky News|GB|https://feeds.skynews.com/feeds/rss/politics.xml
The Independent|GB|https://www.independent.co.uk/news/uk/politics/rss
Politico|US|https://rss.politico.com/politics-news.xml
Politico|US|https://rss.politico.com/congress.xml
The Hill|US|https://thehill.com/homenews/feed/
NPR|US|https://feeds.npr.org/1014/rss.xml
CBS News|US|https://www.cbsnews.com/latest/rss/politics
ABC News|US|https://abcnews.go.com/abcnews/politicsheadlines
NBC News|US|https://feeds.nbcnews.com/nbcnews/public/politics
Fox News|US|https://moxie.foxnews.com/google-publisher/politics.xml
PBS News|US|https://www.pbs.org/newshour/feeds/rss/politics
RNZ|NZ|https://www.rnz.co.nz/rss/political.xml
India Today|IN|https://www.indiatoday.in/rss/1206550
Premium Times|NG|https://www.premiumtimesng.com/category/news/headlines/feed`.trim().split('\n').map((l) => l.split('|'));
for (const [outlet, country, url] of polit) add({ url, outlet, country, topic: 'politics' });

// Papers in English from countries that had none or few. The app gives every country its own story, so each one needs a voice.
// The first ones are the national pages of large countries, from many papers, so that none of them speaks for the whole country.
const everywhere = `
NPR|US|https://feeds.npr.org/1003/rss.xml|h
CBS News|US|https://www.cbsnews.com/latest/rss/us|h
PBS News|US|https://www.pbs.org/newshour/feeds/rss/nation|h
Fox News|US|https://moxie.foxnews.com/google-publisher/us.xml|h
ABC News|US|https://abcnews.go.com/abcnews/usheadlines|h
NBC News|US|https://feeds.nbcnews.com/nbcnews/public/news
Los Angeles Times|US|https://www.latimes.com/world-nation/rss2.0.xml
Los Angeles Times|US|https://www.latimes.com/california/rss2.0.xml|h
The Guardian|US|https://www.theguardian.com/us-news/rss|h
The Christian Science Monitor|US|https://rss.csmonitor.com/feeds/usa|h
Newsweek|US|https://www.newsweek.com/rss
Axios|US|https://api.axios.com/feed/
ProPublica|US|https://www.propublica.org/feeds/propublica/main|h
Stateline|US|https://stateline.org/feed/|h
The 19th|US|https://19thnews.org/feed/|h
New York Post|US|https://nypost.com/news/feed/|h
The Washington Times|US|https://www.washingtontimes.com/rss/headlines/news/national/|h
NewsNation|US|https://www.newsnationnow.com/us-news/feed/|h
Semafor|US|https://www.semafor.com/rss.xml
USA TODAY|US|https://rssfeeds.usatoday.com/UsatodaycomNation-TopStories|h
BBC News|GB|https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml
BBC News|GB|https://feeds.bbci.co.uk/news/uk/rss.xml|h
The Guardian|GB|https://www.theguardian.com/uk-news/rss|h
The Independent|GB|https://www.independent.co.uk/news/uk/rss|h
Sky News|GB|https://feeds.skynews.com/feeds/rss/uk.xml|h
CBC News|CA|https://www.cbc.ca/webfeed/rss/rss-canada|h
The Hindu|IN|https://www.thehindu.com/news/national/feeder/default.rss|h
Ver Angola|AO|https://www.verangola.net/va/en/rss
The Voice|BW|https://thevoicebw.com/feed/
Sunday Standard|BW|https://www.sundaystandard.info/feed/
Iwacu|BI|https://www.iwacu-burundi.org/englishnews/feed/
Swaziland News|SZ|https://www.swazilandnews.co.za/rss
The Standard|GM|https://standard.gm/feed/
The Fatu Network|GM|https://fatunetwork.net/feed/
Kerr Fatou|GM|https://www.kerrfatou.com/feed/
FrontPageAfrica|LR|https://frontpageafricaonline.com/feed/
Liberian Observer|LR|https://www.liberianobserver.com/search/?f=rss
The New Dawn|LR|https://thenewdawnliberia.com/feed/
Mauritius Times|MU|https://www.mauritiustimes.com/mt/feed/
Seychelles News Agency|SC|https://www.seychellesnewsagency.com/rss
Sierraloaded|SL|https://sierraloaded.sl/feed/
The Sierra Leone Telegraph|SL|https://www.thesierraleonetelegraph.com/feed/
Somali Guardian|SO|https://somaliguardian.com/feed/
Horseed Media|SO|https://horseedmedia.net/feed/
Shabelle Media|SO|https://shabellemedia.com/feed/
Radio Tamazuj|SS|https://www.radiotamazuj.org/en/feed
Eye Radio|SS|https://www.eyeradio.org/feed/
Sudans Post|SS|https://www.sudanspost.com/feed/
Togo First|TG|https://www.togofirst.com/en?format=feed&type=rss
APA News|SN|https://apanews.net/feed/
Ecofin Agency|CH|https://www.ecofinagency.com/?format=feed&type=rss
The North Africa Post|MA|https://northafricapost.com/feed
Business in Cameroon|CM|https://www.businessincameroon.com/?format=feed&type=rss
Deutsche Welle|DE|https://rss.dw.com/rdf/rss-en-africa
Deutsche Welle|DE|https://rss.dw.com/rdf/rss-en-ger
Algeria Press Service|DZ|https://www.aps.dz/en/?format=feed&type=rss
Carthage Magazine|TN|https://carthagemagazine.com/feed/
The New Times|RW|https://www.newtimes.co.rw/rssFeed/1
KT Press|RW|https://www.ktpress.rw/feed/
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/centralafrica/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/westafrica/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/southernafrica/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/eastafrica/headlines.rdf
Armenpress|AM|https://armenpress.am/en/rss
CivilNet|AM|https://www.civilnet.am/en/feed/
News.am|AM|https://news.am/eng/rss/
The Armenian Weekly|AM|https://armenianweekly.com/feed/
Azernews|AZ|https://www.azernews.az/feed.php
Report|AZ|https://report.az/en/rss/
Trend|AZ|https://en.trend.az/feeds/index.rss
OC Media|GE|https://oc-media.org/feed/
JAMnews|GE|https://jam-news.net/feed/
Georgia Today|GE|https://georgiatoday.ge/feed/
Agenda.ge|GE|https://agenda.ge/en/rss
Borneo Bulletin|BN|https://borneobulletin.com.bn/feed/
The Scoop|BN|https://thescoop.co/feed/
24.kg|KG|https://24.kg/english/rss/
The Times of Central Asia|KG|https://timesca.com/feed/
Asia-Plus|TJ|https://www.asiaplustj.info/en/rss.xml
Chronicles of Turkmenistan|TM|https://en.hronikatm.com/feed/
Eurasianet|US|https://eurasianet.org/rss
Montsame|MN|https://montsame.mn/en/rss
News.mn|MN|https://news.mn/en/feed/
NK News|KR|https://www.nknews.org/feed/
Daily NK|KR|https://www.dailynk.com/english/feed/
The Irrawaddy|MM|https://www.irrawaddy.com/feed|h
Mizzima|MM|https://eng.mizzima.com/feed
Myanmar Now|MM|https://myanmar-now.org/en/feed/
Global Times|CN|https://www.globaltimes.cn/rss/outbrain.xml
CGTN|CN|https://www.cgtn.com/subscribe/rss/section/china.xml
Sixth Tone|CN|https://www.sixthtone.com/rss
Malay Mail|MY|https://www.malaymail.com/feed/rss/malaysia|h
Free Malaysia Today|MY|https://www.freemalaysiatoday.com/feed/|h
Tirana Times|AL|https://www.tiranatimes.com/feed/
Euronews Albania|AL|https://euronews.al/en/feed/
All Andorra|AD|https://all-andorra.com/feed/
The Local|AT|https://feeds.thelocal.com/rss/at|h
Vindobona|AT|https://www.vindobona.org/rss|h
Belsat|BY|https://belsat.eu/en/feed
Charter97|BY|https://charter97.org/en/rss/all/
The Local|DK|https://feeds.thelocal.com/rss/dk|h
The Copenhagen Post|DK|https://cphpost.dk/feed/|h
ERR News|EE|https://news.err.ee/rss
Estonian World|EE|https://estonianworld.com/feed/
El País|ES|https://feeds.elpais.com/mrss-s/pages/ep/site/english.elpais.com/portada
The Olive Press|ES|https://www.theolivepress.es/feed/|h
Euro Weekly News|ES|https://euroweeklynews.com/feed/|h
Yle News|FI|https://feeds.yle.fi/uutiset/v1/recent.rss?publisherIds=YLE_NEWS|h
Helsinki Times|FI|https://www.helsinkitimes.fi/?format=feed&type=rss|h
Local.fo|FO|https://local.fo/feed/
Kathimerini|GR|https://www.ekathimerini.com/feed/|h
Greek Reporter|GR|https://greekreporter.com/feed/
Keep Talking Greece|GR|https://www.keeptalkinggreece.com/feed/|h
BBC News|GG|https://feeds.bbci.co.uk/news/world/europe/guernsey/rss.xml
BBC News|JE|https://feeds.bbci.co.uk/news/world/europe/jersey/rss.xml
BBC News|IM|https://feeds.bbci.co.uk/news/world/europe/isle_of_man/rss.xml
Gibraltar Chronicle|GI|https://www.chronicle.gi/feed/
Arctic Today|US|https://www.arctictoday.com/feed/
Iceland Review|IS|https://www.icelandreview.com/feed/
RÚV|IS|https://www.ruv.is/rss/english
RTL Today|LU|https://today.rtl.lu/rss/news
Luxembourg Times|LU|https://www.luxtimes.lu/rss
LRT|LT|https://www.lrt.lt/en/news-in-english?rss
Monaco Life|MC|https://monacolife.net/feed/
Monaco Tribune|MC|https://www.monaco-tribune.com/en/feed/
Moldova 1|MD|https://moldova1.md/rss/en
Vijesti|ME|https://en.vijesti.me/rss
CdM|ME|https://www.cdm.me/english/feed/
Meta.mk|MK|https://meta.mk/en/feed/
Republika|MK|https://english.republika.mk/feed/
Times of Malta|MT|https://timesofmalta.com/rss
MaltaToday|MT|https://www.maltatoday.com.mt/rss
Newsbook|MT|https://newsbook.com.mt/en/feed/
The Local|NO|https://feeds.thelocal.com/rss/no|h
News in English|NO|https://www.newsinenglish.no/feed/|h
The Portugal News|PT|https://www.theportugalnews.com/rss|h
Portugal Resident|PT|https://www.portugalresident.com/feed/|h
ECO News|PT|https://econews.pt/feed/|h
N1|RS|https://n1info.rs/english/feed/
Serbian Monitor|RS|https://www.serbianmonitor.com/en/feed/
The Slovenia Times|SI|https://sloveniatimes.com/feed
Vatican News|VA|https://www.vaticannews.va/en.rss.xml
Prishtina Insight|XK|https://prishtinainsight.com/feed/
Sarajevo Times|BA|https://sarajevotimes.com/feed/
The Brussels Times|BE|https://www.brusselstimes.com/feed
Hungary Today|HU|https://hungarytoday.hu/feed/
Novinite|BG|https://www.novinite.com/services/news_rdf.php
Romania Insider|RO|https://www.romania-insider.com/feed
NL Times|NL|https://nltimes.nl/rss.xml|h
DutchNews|NL|https://www.dutchnews.nl/feed/|h
ANSA|IT|https://www.ansa.it/english/english_rss.xml|h
The Local|IT|https://feeds.thelocal.com/rss/it|h
The Local|DE|https://feeds.thelocal.com/rss/de|h
The Local|FR|https://feeds.thelocal.com/rss/fr|h
The Local|SE|https://feeds.thelocal.com/rss/se|h
Total Croatia News|HR|https://total-croatia-news.com/feed/
Radio Prague International|CZ|https://english.radio.cz/rcz-rss/en|h
The Anguillian|AI|https://theanguillian.com/feed/
Aruba Today|AW|https://www.arubatoday.com/feed/
The Royal Gazette|BM|https://www.royalgazette.com/rss/
Bernews|BM|https://bernews.com/feed/
Breaking Belize News|BZ|https://www.breakingbelizenews.com/feed/
Amandala|BZ|https://amandala.com.bz/news/feed/
Love FM|BZ|https://lovefm.com/feed/
Curaçao Chronicle|CW|https://www.curacaochronicle.com/feed
Dominica News Online|DM|https://dominicanewsonline.com/news/feed/
Penguin News|FK|https://penguin-news.com/feed/
MercoPress|UY|https://en.mercopress.com/rss/falkland-islands
NOW Grenada|GD|https://nowgrenada.com/feed/
Stabroek News|GY|https://www.stabroeknews.com/feed/
Kaieteur News|GY|https://www.kaieteurnewsonline.com/feed/
News Room|GY|https://newsroom.gy/feed/
Cayman Compass|KY|https://www.caymancompass.com/feed/
Cayman News Service|KY|https://caymannewsservice.com/feed/
The Montserrat Reporter|MS|https://www.themontserratreporter.com/feed/
StMaartenNews|SX|https://stmaartennews.com/feed/
Magnetic Media|TC|https://magneticmediatv.com/feed/
BVI News|VG|https://bvinews.com/feed/
The BVI Beacon|VG|https://www.bvibeacon.com/feed/
St. Thomas Source|VI|https://stthomassource.com/feed/
Venezuelanalysis|VE|https://venezuelanalysis.com/feed/
Caracas Chronicles|VE|https://www.caracaschronicles.com/feed/
Colombia One|CO|https://colombiaone.com/feed/
Andina|PE|https://andina.pe/ingles/rss
Newsroom Panama|PA|https://newsroompanama.com/feed
Havana Times|CU|https://havanatimes.org/feed/
Global News|CA|https://globalnews.ca/feed/
National Post|CA|https://nationalpost.com/feed/
Samoa News|AS|https://www.samoanews.com/rss.xml
Talanei|AS|https://www.talanei.com/feed/
Pacific Island Times|GU|https://www.pacificislandtimes.com/blog-feed.xml
The Guam Daily Post|GU|https://www.postguam.com/search/?f=rss
The Marshall Islands Journal|MH|https://marshallislandsjournal.com/feed/
Marianas Variety|MP|https://www.mvariety.com/search/?f=rss
TV Niue|NU|https://tvniue.com/feed/
Island Times|PW|https://islandtimes.org/feed/
Vanuatu Daily Post|VU|https://www.dailypost.vu/search/?f=rss
Samoa Global News|WS|https://samoaglobalnews.com/feed/
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/benin/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/burkinafaso/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/centralafricanrepublic/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/congo_kinshasa/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/congo_brazzaville/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/comoros/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/djibouti/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/gabon/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/guinea/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/guineabissau/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/equatorialguinea/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/mali/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/mauritania/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/niger/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/saotomeandprincipe/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/chad/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/capeverde/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/madagascar/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/cotedivoire/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/togo/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/burundi/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/lesotho/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/eritrea/headlines.rdf
UN News|UN|https://news.un.org/feed/subscribe/en/news/region/africa/feed/rss.xml
UN News|UN|https://news.un.org/feed/subscribe/en/news/region/asia-pacific/feed/rss.xml
UN News|UN|https://news.un.org/feed/subscribe/en/news/region/americas/feed/rss.xml
UN News|UN|https://news.un.org/feed/subscribe/en/news/region/europe/feed/rss.xml
UN News|UN|https://news.un.org/feed/subscribe/en/news/region/middle-east/feed/rss.xml
PINA|FJ|https://pina.com.fj/feed/
CBC News|CA|https://rss.cbc.ca/lineup/canada.xml|h
CBC News|CA|https://www.cbc.ca/webfeed/rss/rss-politics|h
CBC News|CA|https://www.cbc.ca/webfeed/rss/rss-topstories
Global News|CA|https://globalnews.ca/canada/feed/|h
Global News|CA|https://globalnews.ca/politics/feed/|h
The Globe and Mail|CA|https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/politics/|h
The Globe and Mail|CA|https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/canada/|h
N1|HR|https://n1info.hr/english/feed/
N1|BA|https://n1info.ba/english/feed/
Total Slovenia News|SI|https://www.total-slovenia-news.com/politics?format=feed&type=rss
Chile Today|CL|https://chiletoday.cl/feed/|h
MercoPress|UY|https://en.mercopress.com/rss/uruguay
MercoPress|UY|https://en.mercopress.com/rss/paraguay
MercoPress|UY|https://en.mercopress.com/rss/chile
MercoPress|UY|https://en.mercopress.com/rss/latin-america
The Bruneian|BN|https://thebruneian.news/feed/
SIBC|SB|https://www.sibconline.com.sb/feed/
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/algeria/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/angola/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/botswana/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/cameroon/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/egypt/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/eswatini/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/ethiopia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/gambia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/ghana/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/kenya/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/liberia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/libya/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/malawi/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/mauritius/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/morocco/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/mozambique/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/namibia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/nigeria/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/rwanda/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/senegal/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/seychelles/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/sierraleone/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/somalia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/southafrica/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/southsudan/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/sudan/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/tanzania/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/tunisia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/uganda/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/zambia/headlines.rdf
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/zimbabwe/headlines.rdf
The Guardian|GB|https://www.theguardian.com/world/chile/rss
The Guardian|GB|https://www.theguardian.com/world/bolivia/rss
The Guardian|GB|https://www.theguardian.com/world/guatemala/rss
The Guardian|GB|https://www.theguardian.com/world/honduras/rss
The Guardian|GB|https://www.theguardian.com/world/croatia/rss
The Guardian|GB|https://www.theguardian.com/world/slovenia/rss
The Guardian|GB|https://www.theguardian.com/world/jordan/rss
The Guardian|GB|https://www.theguardian.com/world/bahrain/rss
The Guardian|GB|https://www.theguardian.com/world/mauritius/rss
The Guardian|GB|https://www.theguardian.com/world/seychelles/rss
The Guardian|GB|https://www.theguardian.com/world/laos/rss
The Guardian|GB|https://www.theguardian.com/world/brunei/rss
The Guardian|GB|https://www.theguardian.com/world/vanuatu/rss
The Guardian|GB|https://www.theguardian.com/world/solomonislands/rss
The Guardian|GB|https://www.theguardian.com/world/kiribati/rss
The Guardian|GB|https://www.theguardian.com/world/tuvalu/rss
The Guardian|GB|https://www.theguardian.com/world/nauru/rss
The Guardian|GB|https://www.theguardian.com/world/micronesia/rss
The Guardian|GB|https://www.theguardian.com/world/togo/rss
The Guardian|GB|https://www.theguardian.com/world/benin/rss
The Guardian|GB|https://www.theguardian.com/world/burkina-faso/rss
The Guardian|GB|https://www.theguardian.com/world/ivory-coast/rss
The Guardian|GB|https://www.theguardian.com/world/central-african-republic/rss
The Guardian|GB|https://www.theguardian.com/world/congo-brazzaville/rss
The Guardian|GB|https://www.theguardian.com/world/comoros/rss
The Guardian|GB|https://www.theguardian.com/world/djibouti/rss
The Guardian|GB|https://www.theguardian.com/world/guinea-bissau/rss
The Guardian|GB|https://www.theguardian.com/world/equatorial-guinea/rss
The Guardian|GB|https://www.theguardian.com/world/mauritania/rss
The Guardian|GB|https://www.theguardian.com/world/cape-verde/rss
The Guardian|GB|https://www.theguardian.com/world/liechtenstein/rss
The Guardian|GB|https://www.theguardian.com/world/san-marino/rss
InSight Crime|US|https://insightcrime.org/feed/
Croatia Week|HR|https://www.croatiaweek.com/feed/|h
Prensa Latina|CU|https://www.plenglish.com/feed/
Roya News|JO|https://en.royanews.tv/rss|h
MEED|AE|https://www.meed.com/countries/gcc/bahrain/rss/feed
MEED|AE|https://www.meed.com/countries/levant/jordan/rss/feed
News Moris|MU|https://newsmoris.com/feed/|h
VBTC News|VU|https://www.vbtc.vu/feed/|h
In-depth Solomons|SB|https://indepthsolomons.com.sb/feed/|h
The New Humanitarian|CH|https://www.thenewhumanitarian.org/rss/all.xml
South China Morning Post|HK|https://www.scmp.com/rss/519143/feed
Jordan News|JO|https://www.jordannews.jo/rss|h
`.trim().split('\n').map((l) => l.split('|'));
// With an h: it writes about its own country, also when it does not name it.
for (const [outlet, country, url, h] of everywhere) add({ url, outlet, country, topic: 'world', ...(h ? { home: true } : {}) });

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
// The Local has one edition for each country, all at the same address.
for (const x of out) { const land = /feeds\.thelocal\.com\/rss\/([a-z]{2})$/.exec(x.url)?.[1]; if (land) Object.assign(x, { outlet: 'The Local', country: land.toUpperCase() }); }
// Over an open connection somebody on the way could change the news.
for (const x of out) x.url = x.url.replace(/^http:/, 'https:');
// The Economist has a free feed for every section. Its leaders and business pages come from the lists above, and they are a magazine too.
for (const x of out) if (/economist\.com\/(business|leaders)\//.test(x.url)) x.kind = 'magazine';
for (const [part, topic] of [['briefing', 'world'], ['by-invitation', 'world'], ['international', 'world'], ['finance-and-economics', 'business'], ['science-and-technology', 'science'], ['culture', 'culture'], ['graphic-detail', 'world'], ['united-states', 'world'], ['europe', 'world'], ['britain', 'world'], ['the-americas', 'world'], ['middle-east-and-africa', 'world'], ['asia', 'world'], ['china', 'world'], ['special-report', 'world'], ['1843', 'culture']]) add({ url: `https://www.economist.com/${part}/rss.xml`, outlet: 'The Economist', country: 'GB', topic, kind: 'magazine', lang: 'en' });
// Papers that write in the languages of the app.
for (const l of readFileSync('tools/own-language.txt', 'utf8').split('\n')) { const [outlet, country, lang, url] = l.trim().split('|'); if (url && !l.startsWith('#')) add({ url, outlet, country, topic: 'world', lang }); }
// Results of matches, and the markets.
for (const l of readFileSync('tools/more-feeds.txt', 'utf8').split('\n')) { const [kind, outlet, country, lang, part, url] = l.trim().split('|'); if (url && !l.startsWith('#')) add({ url, outlet, country, topic: kind === 'score' ? 'sport' : 'business', ...(lang === 'en' ? {} : { lang }), kind, ...(part ? { part } : {}) }); }
writeFileSync('newsroom/sources.json', '[\n' + out.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
const nations = new Set(out.map((x) => x.country).filter(Boolean));
console.log(out.length, 'feeds,', nations.size, 'countries,', out.filter((x) => x.kind === 'opinion').length, 'opinion,', out.filter((x) => x.kind === 'magazine').length, 'magazines,', out.filter((x) => x.kind === 'fact').length, 'fact checks, languages', [...new Set(out.map((x) => x.lang).filter(Boolean))].length);
