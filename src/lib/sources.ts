import type { Topic } from '../types';

export interface Source {
  outlet: string;
  country: string;
  url: string;
  topic: Topic;
  opinion?: boolean;
  magazine?: boolean;
  /** Checks what people share online. */
  checks?: boolean;
  /** Content the outlet lets others republish under an open licence or as public domain. */
  open?: boolean;
}

/**
 * The outlets the app reads by itself when no newsroom is set up.
 * One line each: outlet | country | feed | topic | flags (o = opinion, m = magazine, f = fact checks, c = open licence).
 * The newsroom reads many more. See newsroom/sources.json.
 */
const RAW = `
BBC News|GB|https://feeds.bbci.co.uk/news/world/rss.xml|world
The Guardian|GB|https://www.theguardian.com/world/rss|world
Al Jazeera|QA|https://www.aljazeera.com/xml/rss/all.xml|world
NPR|US|https://feeds.npr.org/1004/rss.xml|world
CBS News|US|https://www.cbsnews.com/latest/rss/world|world
Fox News|US|https://moxie.foxnews.com/google-publisher/world.xml|world
PBS News|US|https://www.pbs.org/newshour/feeds/rss/world|world
CBC News|CA|https://www.cbc.ca/webfeed/rss/rss-world|world
DW|DE|https://rss.dw.com/rdf/rss-en-all|world
France 24|FR|https://www.france24.com/en/rss|world
Politico Europe|BE|https://www.politico.eu/feed/|world
RTE News|IE|https://www.rte.ie/feeds/rss/?index=%2Fnews%2F|world
The Kyiv Independent|UA|https://kyivindependent.com/news-archive/rss/|world
Balkan Insight|BA|https://balkaninsight.com/feed/|world
Daily Sabah|TR|https://www.dailysabah.com/rss/politics|world
Arab News|SA|https://www.arabnews.com/cat/2/rss.xml|world
The National|AE|https://www.thenationalnews.com/arc/outboundfeeds/rss/?outputType=xml|world
The Times of Israel|IL|https://www.timesofisrael.com/feed/|world
Middle East Eye|GB|https://www.middleeasteye.net/rss|world
The Hindu|IN|https://www.thehindu.com/news/international/feeder/default.rss|world
The Indian Express|IN|https://indianexpress.com/section/world/feed/|world
Dawn|PK|https://www.dawn.com/feeds/home|world
The Daily Star|BD|https://www.thedailystar.net/frontpage/rss.xml|world
Daily Mirror|LK|https://www.dailymirror.lk/rss/breaking_news/108|world
The Japan Times|JP|https://www.japantimes.co.jp/feed/|world
Yonhap|KR|https://en.yna.co.kr/RSS/news.xml|world
The Korea Herald|KR|https://www.koreaherald.com/rss/newsAll|world
South China Morning Post|HK|https://www.scmp.com/rss/91/feed|world
Taipei Times|TW|https://www.taipeitimes.com/xml/index.rss|world
CNA|SG|https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6511|world
The Straits Times|SG|https://www.straitstimes.com/news/asia/rss.xml|world
Bangkok Post|TH|https://www.bangkokpost.com/rss/data/most-recent.xml|world
VnExpress|VN|https://e.vnexpress.net/rss/news.rss|world
Antara News|ID|https://en.antaranews.com/rss/news.xml|world
Rappler|PH|https://www.rappler.com/feed/|world
ABC News Australia|AU|https://www.abc.net.au/news/feed/2942460/rss.xml|world
RNZ|NZ|https://www.rnz.co.nz/rss/world.xml|world
Africanews|CG|https://www.africanews.com/feed/|world
Daily Maverick|ZA|https://www.dailymaverick.co.za/dmrss|world
Premium Times|NG|https://www.premiumtimesng.com/feed|world
Nation|KE|https://nation.africa/kenya/rss.xml|world
The EastAfrican|KE|https://www.theeastafrican.co.ke/rss.xml|world
Addis Standard|ET|https://addisstandard.com/feed/|world
MercoPress|UY|https://en.mercopress.com/rss/|world
The Rio Times|BR|https://riotimesonline.com/feed/|world
The Tico Times|CR|https://ticotimes.net/feed|world
Global Voices|NL|https://globalvoices.org/feed/|world|c
BBC News|GB|https://feeds.bbci.co.uk/news/world/africa/rss.xml|world
BBC News|GB|https://feeds.bbci.co.uk/news/world/latin_america/rss.xml|world
BBC News|GB|https://feeds.bbci.co.uk/news/world/asia/rss.xml|world
BBC News|GB|https://feeds.bbci.co.uk/news/world/middle_east/rss.xml|world
BBC News|GB|https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml|world
The Guardian|GB|https://www.theguardian.com/world/africa/rss|world
The Guardian|GB|https://www.theguardian.com/world/americas/rss|world
The Guardian|GB|https://www.theguardian.com/australia-news/rss|world
The Guardian|GB|https://www.theguardian.com/world/pacific-islands/rss|world
RNZ|NZ|https://www.rnz.co.nz/rss/pacific.xml|world
Colombia Reports|CO|https://colombiareports.com/feed/|world
Buenos Aires Times|AR|https://www.batimes.com.ar/feed|world
AllAfrica|ZA|https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf|world
UN News|UN|https://news.un.org/feed/subscribe/en/news/all/rss.xml|world
BBC News|GB|https://feeds.bbci.co.uk/news/business/rss.xml|business
CNBC|US|https://www.cnbc.com/id/100727362/device/rss/rss.html|business
TechCrunch|US|https://techcrunch.com/feed/|tech
Ars Technica|US|https://feeds.arstechnica.com/arstechnica/index|tech
Rest of World|US|https://restofworld.org/feed/latest|tech|m
BBC News|GB|https://feeds.bbci.co.uk/news/science_and_environment/rss.xml|science
NASA|US|https://www.nasa.gov/feed/|science|c
ScienceDaily|US|https://www.sciencedaily.com/rss/top/science.xml|science
Carbon Brief|GB|https://www.carbonbrief.org/feed/|climate
Mongabay|US|https://news.mongabay.com/feed/|climate|c
WHO|CH|https://www.who.int/rss-feeds/news-english.xml|health
KFF Health News|US|https://kffhealthnews.org/feed/|health|c
STAT|US|https://www.statnews.com/feed/|health
BBC Sport|GB|https://feeds.bbci.co.uk/sport/rss.xml|sport
ESPNcricinfo|IN|https://www.espncricinfo.com/rss/content/story/feeds/0.xml|sport
The Guardian|GB|https://www.theguardian.com/culture/rss|culture
BBC News|GB|https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml|entertainment
The Guardian|GB|https://www.theguardian.com/uk/film/rss|entertainment
The Guardian|GB|https://www.theguardian.com/music/rss|entertainment
NME|GB|https://www.nme.com/news/music/feed|entertainment
Eurogamer|GB|https://www.eurogamer.net/feed|entertainment
Variety|US|https://variety.com/feed/rss/|entertainment
Billboard|US|https://www.billboard.com/c/music/music-news/feed/|entertainment
The Hindu|IN|https://www.thehindu.com/entertainment/feeder/default.rss|entertainment
Bollywood Hungama|IN|https://www.bollywoodhungama.com/rss/news.xml|entertainment
Soompi|KR|https://www.soompi.com/feed|entertainment
Japan Today|JP|https://japantoday.com/category/entertainment/feed|entertainment
South China Morning Post|HK|https://www.scmp.com/rss/325971/feed|entertainment
Rappler|PH|https://www.rappler.com/entertainment/feed/|entertainment
The Punch|NG|https://punchng.com/topics/entertainment/feed/|entertainment
BellaNaija|NG|https://www.bellanaija.com/feed/|entertainment
The Citizen|ZA|https://www.citizen.co.za/lifestyle/entertainment/feed/|entertainment
7NEWS|AU|https://7news.com.au/entertainment/feed|entertainment
NZ Herald|NZ|https://www.nzherald.co.nz/arc/outboundfeeds/rss/section/entertainment/?outputType=xml|entertainment
Daily Sabah|TR|https://www.dailysabah.com/rssFeed/arts|entertainment
The Guardian|GB|https://www.theguardian.com/commentisfree/rss|world|o
The Conversation|AU|https://theconversation.com/global/articles.atom|world|oc
The Hindu|IN|https://www.thehindu.com/opinion/editorial/feeder/default.rss|world|o
The Indian Express|IN|https://indianexpress.com/section/opinion/editorials/feed/|world|o
The Tribune|IN|https://publish.tribuneindia.com/opinions/editorials/feed/|world|o
Ghanaian Times|GH|https://ghanaiantimes.com.gh/category/editorial/feed/|world|o
Viet Nam News|VN|https://vietnamnews.vn/rss/opinion.rss|world|o
VERA Files|PH|https://verafiles.org/section/commentary/feed/|world|o
The Business Times|SG|https://www.businesstimes.com.sg/rss/opinion-features|world|o
Dawn|PK|https://www.dawn.com/feeds/opinion|world|o
Fox News|US|https://moxie.foxnews.com/google-publisher/opinion.xml|world|o
National Review|US|https://www.nationalreview.com/feed/|world|o
Los Angeles Times|US|https://www.latimes.com/opinion/rss2.0.xml|world|o
The Hill|US|https://thehill.com/opinion/feed/|world|o
The Straits Times|SG|https://www.straitstimes.com/news/opinion/rss.xml|world|o
The Standard|KE|https://www.standardmedia.co.ke/rss/columnists.php|world|o
The Diplomat|US|https://thediplomat.com/feed/|world|m
Smithsonian|US|https://www.smithsonianmag.com/rss/latest_articles/|science|m
Quanta Magazine|US|https://www.quantamagazine.org/feed/|science|m
PolitiFact|US|https://www.politifact.com/rss/factchecks/|world|f
Snopes|US|https://www.snopes.com/feed/|world|f
FactCheck.org|US|https://www.factcheck.org/feed/|world|f
Full Fact|GB|https://fullfact.org/feed/all/|world|f
VERA Files|PH|https://verafiles.org/section/fact-check/feed/|world|f
Dubawa|NG|https://dubawa.org/feed/|world|f
Alt News|IN|https://www.altnews.in/feed/|world|f
`;

export const SOURCES: Source[] = RAW.trim().split('\n').map((line) => {
  const [outlet, country, url, topic, flags = ''] = line.split('|');
  return { outlet, country, url, topic: topic as Topic, opinion: flags.includes('o') || undefined, magazine: flags.includes('m') || undefined, checks: flags.includes('f') || undefined, open: flags.includes('c') || undefined };
});
