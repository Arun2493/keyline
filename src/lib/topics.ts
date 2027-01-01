import type { Show, Topic } from '../types';

export const TOPICS: { key: Topic; name: string }[] = [
  { key: 'world', name: 'World' },
  { key: 'politics', name: 'Politics' },
  { key: 'business', name: 'Business' },
  { key: 'tech', name: 'Tech' },
  { key: 'science', name: 'Science' },
  { key: 'health', name: 'Health' },
  { key: 'climate', name: 'Climate' },
  { key: 'sport', name: 'Sport' },
  { key: 'entertainment', name: 'Entertainment' },
  { key: 'lifestyle', name: 'Lifestyle' },
  { key: 'culture', name: 'Culture' },
];
/** For readers who choose it. The front page, the World page and the maps are about news. */
export const isSoft = (t: Topic | undefined) => t === 'entertainment' || t === 'lifestyle';
export const topicName = (t: Topic) => TOPICS.find((x) => x.key === t)?.name ?? 'World';

const HINTS: [Topic, RegExp][] = [
  ['sport', /\b(cricket|football|soccer|rugby|tennis|olympic|world cup|premier league|la liga|nba|nfl|formula 1|grand prix|wicket|innings|striker|goalkeeper|quarter-?finals?|semi-?finals?|coach(?! (?:carrying|bound|crash\w*|trip|operator|passengers|plung\w*|overturn\w*|lost))|championship)\b/i],
  ['health', /\b(vaccin|virus|outbreak|cancer|hospital|disease|ebola|cholera|measles|malaria|patients?|who chief|world health|epidemic|pandemic|clinical trial|obesity|surgeon|infections?\b|mers\b|h5n1|bird flu|mpox|zika|dengue|polio\b|tuberculosis|aerobic exercise|mental health|dementia|alzheimer['’]?s|diabetes|heart disease|blood pressure|antibiotics?|antidepressants?|(?:easing|treating|against|with) depression)/i],
  ['climate', /\b(climate|emissions?|carbon|heatwave|drought|flood|wildfire|deforestation|glacier|cop3\d|biodiversity|cyclone|hurricane|typhoon|(?:super )?el ni[ñn]o|la ni[ñn]a|storms?\b(?! (parliament|the\b|into|out|off|back|past|embass|offices?|stage|palace|to (victory|win|power)))|snowstorm|rainstorm|renewable|solar power|wind farm)/i],
  ['science', /\b(scientists?|researchers?|telescope|nasa|spacecraft|asteroid|galaxy|fossil(?! fuel)|physic(s|ists?)\b|quantum|astronom|species|archaeolog|dna\b|genome|moon mission|rocket launch|meteor showers?|(?:solar|lunar) eclipses?|skywatch\w*|stargaz\w*|supermoons?|night sky|northern lights|geomagnetic storm)/i],
  ['politics', /\b(elections?|electoral|voters?|ballots?|opinion polls?|referendum|candidates? for (president|prime minister|governor|mayor)|presidential (candidates?|race|election|bid|run|nominee|campaign)|nominee|primar(y|ies) (race|election|debate)|parliament\w*|lawmakers?|legislat(ors?|ure|ion)|congress(man|woman|ional)?|senat(e|ors?)|(cabinet|government) reshuffle|reshuffles? cabinet|new cabinet|cabinet ministers?|coalition (government|talks|partners?|deal)|opposition (leaders?|party|parties|mps?|figures?)|ruling party|(vice[- ]president|president-elect|governor|mayor|prime minister|premier|minister) (resigns?|quits|sworn in|steps down|ousted|sacked|fired|elected)|sworn in as|inauguration|impeach\w*|no-confidence|confidence vote|republicans?|democrats?|gop|tories|labour party|constitution(al)? (court|council|amendment|change|reform|crisis)|supreme court|signs? (a |the )?(new )?(bill|law|order|legislation|executive order)|executive orders?|(senate|house|parliament|congress|mps) (passes|approves|votes|rejects|backs|blocks)|far[- ]right|left[- ]wing|right[- ]wing|party (leader|chief|congress|conference)|political (party|parties|crisis|deadlock|rivals?|future|prisoners?))\b/i],
  ['tech', /\b(artificial intelligence|\bai\b|chatbot|chatgpt|openai|google|apple|microsoft|nvidia|snapchat|instagram|whatsapp|semiconductor|chips?\b|smartphone|software|cyber\w*|hackers?|crypto|bitcoin|startup|robot|social media|tiktok|data cent(er|re))/i],
  ['business', /\b(stocks?|shares(?! (?:her|his|their|its|my|the|a|an|how|why|what|photos?|pictures?|videos?|tips|secrets|stor(?:y|ies)|glimpses?|details|views|memories|advice|first|new|heartfelt|emotional)\b)|markets?|inflation|interest rates?|central bank|the fed\b|federal reserve|gdp|tariffs?|trade deal|earnings|profits?|prices|economy|economic|bond yields?|layoffs?|merger|imf|currency|billionaires?|investors?|investments?|ceos?|luxury (?:brands?|group|house))\b/i],
  ['entertainment', /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|k-?pop|k-?drama|anime|music|albums?|singers?|rapper|songs?|concerts?|actor|actress|oscars?|grammys?|golden globes?|emmys?|netflix|hbo|hulu|disney\+|prime video|tv (series|shows?|drama)|season (finale|\d+)|episodes?|premieres?|showrunner|viewers|red carpet|trailer|video ?games?|playstation|xbox|nintendo|musical|broadway|comedian|girl groups?|boy bands?|rock (?:bands?|groups?|stars?)|pop stars?|singer-songwriters?|songwriters?|hit[- ]?makers?|guitarist|drummer|bassist|chart-topping|JYP|HYBE|(?:SM|YG) Entertainment)\b/i],
  ['lifestyle', /\b(recipes?|cooking|cookbooks?|celebrity chefs?|restaurants?|cuisine|baking|cocktails?|travel (tips?|guide|destinations?|trends?)|holiday destinations?|best (beaches|hotels|places to)|skincare|beauty (tips?|trends?|products?)|make-?up (tips?|artist)|fashion (week|trends?|show)|wardrobe|home decor|gardening|interior design|parenting|dating (apps?|advice)|wedding (dress|trends?)|dog owners?|cat owners?|workouts?|yoga|weight loss|healthy eating|wellness|self-care|new year(?:['’]?s)? resolutions?|resolutions? stick)\b/i],
  ['culture', /\b(festival|museum|novel|author|book|poet|painter|artist|exhibition|heritage|archaeolog|temple|monument|language)\b/i],
];
export const SHOWS: { key: Show; name: string }[] = [
  { key: 'film', name: 'Films' }, { key: 'series', name: 'Series' }, { key: 'music', name: 'Music' }, { key: 'games', name: 'Games' }, { key: 'stage', name: 'Stage' }, { key: 'people', name: 'People' },
];
export const showName = (s: Show) => ({ film: 'Film', series: 'Series', music: 'Music', games: 'Games', stage: 'Stage', people: 'People' })[s];
const KINDS: [Show, RegExp][] = [
  ['games', /\b(video ?games?|gam(ing|ers?)|playstation|xbox|nintendo|steam deck|esports?|grand theft auto|gta)\b/i],
  ['music', /\b(music|albums?|singers?|rappers?|songs?|concerts?|k-?pop|bands?|billboard|grammys?|tour|dj|orchestra|hot 100)\b/i],
  ['series', /\b(series|netflix|k-?drama|tv|television|season|episodes?|emmys?|sitcom|streaming|soap)\b/i],
  ['stage', /\b(theatre|theater|broadway|west end|musical|opera|ballet|stand-?up|comedian)\b/i],
  ['film', /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|oscars?|golden globes?|director|trailer|sequel|anime)\b/i],
];
/** Film, music, games and so on, judged by the words. */
export const guessShow = (title: string, body: string): Show => KINDS.find(([, re]) => re.test(title))?.[0] ?? KINDS.find(([, re]) => re.test(body))?.[0] ?? 'people';

/** A concert can be the place of a disaster. That is news, not entertainment. */
const HARD = /\b(kill(s|ed|ing)?|dead|death toll|stampede|crush|bomb(s|ed|ing)?|shoot(s|ing|out)?|shot|missiles?|hostages?|troops|crash(es|ed)?|earthquake|floods?)\b/i;

/** Clubs, cups and words that only sport uses. Capitals count here: the Arsenal that wins is not a nuclear arsenal, and a third Test is not a third test. */
const GAME = new RegExp([
  /\b(EPL|Premier League|La Liga|Serie A|Bundesliga|Ligue 1|Champions League|Europa League|Afcon|FA Cup|Carabao Cup|Super Bowl|World Cup|World Series|Grand Slam|Grand Prix|Formula (1|One)|F1|MotoGP|NBA|NFL|NHL|MLB|WNBA|MLS|UFC|ATP|WTA|IPL|PSL|BBL|ODIs?|T20Is?|T20|Ashes|AFCON|Olympics?|Olympians?|Paralympics?|Wimbledon|Roland Garros|(Australian|French|US) Open)\b/,
  /\b(Man(chester)? (Utd|United)|Man(chester)? City(?! (Council|centre|center|Hall|police|mayor))|Tottenham|Aston Villa|Newcastle United|West Ham|Crystal Palace|Real Madrid|Atl[eé]tico Madrid|FC Barcelona|Bayern( Munich)?|Ajax|Borussia Dortmund|Juventus|AC Milan|Inter Milan|Inter Miami|Paris Saint-Germain|PSG|Al[- ]Nassr|Al[- ]Hilal|Lakers|Celtics|Yankees|Dodgers|Cowboys|Chiefs|Springboks|All Blacks|Wallabies|Super Eagles|Bafana Bafana|Black Stars|Harambee Stars)\b/,
  /(?:^|[,:;.!?“"(–—-]\s*|\b(?!(?:nuclear|weapons|missile|military|its|his|their|Nuclear|Weapons|Missile|Military|Its|His|Their)\b)[A-Za-z]{2,} )Arsenal\b/,
  /\b(Djokovic|Alcaraz|Sinner|Swiatek|Sabalenka|Gauff|Messi|Ronaldo|McIlroy|Scheffler|Tiger Woods|Mbapp[eé]|Haaland|Verstappen|Lewis Hamilton|LeBron|Ohtani|Kohli|Bumrah|Neymar)\b/,
  /\b([Ff]irst|[Ss]econd|[Tt]hird|[Ff]ourth|[Ff]ifth|[Mm]en[’']?s|[Ww]omen[’']?s|Boxing Day|MCG|SCG) Test\b(?! ([Ff]light|[Ll]aunch|[Oo]f|[Ss]hows?|[Rr]esults?|[Pp]ositive|[Ss]core|[Ss]ite))/,
  /\b(PGA|LIV Golf|Ryder Cup|golf(?! (?:course|club|resort))|[Gg]olfers?)\b/,
  /\b(Adelaide Strikers|Sydney (Sixers|Thunder)|Melbourne (Stars|Renegades)|Perth Scorchers|Brisbane Heat|Hobart Hurricanes|Six Kings Slam|Leeds United|Everton|Fulham|Brentford|Sunderland AFC|Musetti|Medvedev|Zverev|Rublev|Rybakina|Osaka Naomi|[Bb]all[- ]tampering|[Aa]ll-round(er|ers| show)|[Ss]trikers? (signs|scores|joins)|signs new (contract|deal) with (high-flying )?(Leeds|Chelsea|Liverpool|Everton|Rangers|Celtic|Spurs))\b/,
  /\b(Big Bash|[Hh]alf-century|\p{Lu}[\p{L}]+ FC|FC \p{Lu}[\p{L}]+|(?:[Gg]oal|[Tt]itle|[Tt]rophy|[Ww]inless) (?:drought|streak))\b/u,
  /\b([Cc]ricket(ers?)?|[Ff]ootball(ers?)?|[Ss]occer|[Rr]ugby|[Tt]ennis|[Hh]at-?tricks?|[Pp]oints clear|[Cc]omeback win|[Ii]njury (blow|time)|[Tt]itle race|[Rr]elegation|[Tt]ransfer window|[Mm]idfielders?|[Gg]oalkeepers?|[Qq]uarterbacks?|[Tt]ouchdowns?|[Hh]ome runs?|[Pp]enalty shoot-?out|[Cc]lean sheet|[Bb]atsm[ae]n|[Bb]owlers?|[Ww]ickets?|[Ii]nnings|[Hh]eavyweight|[Ss]emi-?finals?|[Qq]uarter-?finals?|[Mm]atch(day| report| preview)|[Kk]ick-?off|(MCG|SCG) (draw|fightback|win))\b/,
].map((r) => r.source).join('|'), 'u');
/** "beat Lakers 112-104" is sport. "won the vote 52-48" is not. */
const SCORE = /\b(beats?|win|wins|won|edge|thrash(es|ed)?|defeats?|draws?|drew|holds?|held|lose|loses|lost|down)\b.{0,60}\b\d{1,3}[-–]\d{1,3}\b/i, VOTE = /\b(votes?|voted|voting|senate|house|courts?|parliament|poll|bill|ruling|justices?)\b/i;
/** A scientist who was killed is not science news. */
const GRIEF = /\b(martyr\w*|funerals?|farewell|assassinat\w*|killed|murder\w*)\b/i;

/** Social media in an election campaign is about the election, and solar power in a quarrel between countries is about the quarrel. */
const POLL = /\b(voters?|elections?|polls?|ballots?|campaign rally)\b/i, QUARREL = /\b(strikes? (on|threaten|against)|troops|war|spying|spies|missiles?|sanctions|embargo|blockade)\b/i;

/** A hospital stands in many reports about a crime, and a lab finds out whose bones they are. That is no news about health or science. */
const CRIME = /\b(police|custody|firecrackers?|stabb\w+|shooting|gunm[ae]n|arrest(s|ed)?|assault\w*|murder\w*|kidnap\w*|missing (?:\w+ians?|people|persons?|man|woman|girl|boy|child(?:ren)?|hikers?|tourists?)|remains (?:found|identified))\b|\bDNA of\b/i;
const SICK = /\b(virus\w*|diseases?|vaccin\w*|outbreaks?|cancer|epidemic|pandemic|ebola|cholera|malaria|measles|drugs?|medicines?|treatments?|clinic\w*|overdose|mental health|stud(?:y|ies)|scientists?|scientific|doctors?|nurses?)\b/i;
const GADGET = /\b(iOS|iPhones?|iPads?|Android|Galaxy (?:phones?|S\d+|Watch|Z|A\d+)|Samsung|Pixel \d+|Wi-?Fi|[Hh]ackers?|[Mm]alware|[Ss]martphones?|Windows 1\d|macOS|[Ll]aptops?)\b/;
const MONEY = /\b(exports?|imports?|gdp|econom(?:y|ic)|trade (?:surplus|deficit)|inflation|interest rates?|(?:mortgage|lending) rates?)\b/i;
/** Best guess from the words, used when a feed does not say. */
export function guessTopic(title: string, body: string, hint?: string): Topic {
  const t = byWords(title, body, hint);
  if ((t === 'health' || t === 'science') && CRIME.test(title) && !SICK.test(title)) return 'world';
  if ((t === 'health' || t === 'science' || t === 'lifestyle' || t === 'culture' || t === 'world') && GADGET.test(title) && !HARD.test(title)) return 'tech';
  // "Taiwan-made and China-made are different: President Lai" is a quarrel between countries, also when it began with chips.
  if (t === 'tech' && /\b(?:president|prime minister|premier|chancellor|foreign minister)\b/i.test(title) && !/\b(AI|artificial|chips?|cyber\w*|tech\w*|software|data|internet|apps?|social media|semiconductors?|digital|online|hack\w*|robots?|satellites?)\b/i.test(title)) return 'politics';
  // "Cyberattackers used the wildfire system to breach personal data" is no news about the climate.
  if ((t === 'climate' || t === 'health') && /\b(cyber\w*|hackers?|ransomware|data breach)\b/i.test(title)) return 'tech';
  if ((t === 'tech' || t === 'world') && MONEY.test(title) && !/\b(export (?:controls?|curbs?|bans?|licen[cs]es?)|sanctions|war|strikes?|troops)\b/i.test(title)) return 'business';
  // "Author discusses what's next for Taiwan": he has a book, and the talk is about politics.
  if (t === 'culture' && /^(?:author|writer|historian|professor)\b.{0,60}\b(?:discuss(?:es)?|explains?|talks?|on)\b/i.test(title) && /\b(president|policy|war|elections?|government)\b/i.test(body)) return 'politics';
  return t;
}
function byWords(title: string, body: string, hint?: string): Topic {
  // The ashes of somebody are no cricket.
  title = title.replace(/\b(where|his|her|whose|their) ashes\b/gi, ' ');
  const hard = HARD.test(title);
  // A list of honours has all kinds of people on it, and a paper's page for science also has the weather.
  if (/\bhono(u)?rs list\b/i.test(title)) return 'culture';
  // A bus that goes off the road has a coach in it, but no sport.
  if (HARD.test(title) && /\b(bus|coach|minibus|truck|lorry|train|plane|aircraft|helicopter|boat|ferry|ship)\b/i.test(title) && !GAME.test(title)) return 'world';
  if (/\b(bitcoin|ethereum|cryptocurrenc\w+|stablecoins?)\b/i.test(title) && !/\b(sentenced|jailed|arrested|charged|murder\w*|kidnap\w*)\b/i.test(title)) return 'business';
  if (/\b(weather (warning|alert)|(yellow|amber|red) (weather|snow|ice|wind|rain) warning|cold health alert|heatwave)\b/i.test(title)) return 'climate';
  if (/\b(OpenAI|Anthropic|ChatGPT|Gemini|Claude|AI (model|chip|job|agent|lab|boss|research\w*)s?)\b/.test(title) && hint !== 'business' && !QUARREL.test(title)) return 'tech';
  if (hint && /^(entertainment|lifestyle|sport|science|culture)$/.test(hint) && /\b(gov(ernorship)? candidate|governorship|APC|PDP|INEC|polls|by-election|senator|lawmakers?|ballot)\b/.test(title) && !GAME.test(title)) return 'politics';
  // The page of a paper for sport has other things on it as well.
  if (hint === 'sport' && !GAME.test(`${title} ${body}`) && !/\b(sport\w*|match|team|club|coach|player|league|cup|season|goal|champion\w*|race|medal|athlet\w*|squad|captain|title)\b/i.test(`${title} ${body}`)) hint = undefined;
  if (GAME.test(title) || (SCORE.test(title) && !VOTE.test(title))) return 'sport';
  if (hint && hint !== 'world' && !(hard && (hint === 'entertainment' || hint === 'politics' || hint === 'lifestyle')) && !(hint === 'politics' && QUARREL.test(title))) return hint as Topic;
  for (const [t, re] of HINTS) if (re.test(title) && !(hard && t === 'entertainment') && !(t === 'science' && GRIEF.test(title)) && !(t === 'tech' && POLL.test(title)) && !(t === 'climate' && (QUARREL.test(title) || /\b(warship|submarine|aircraft carrier)\b/i.test(title))) && !((t === 'politics' || t === 'lifestyle') && (hard || QUARREL.test(title)))) return t;
  let best: Topic = 'world', n = 1;
  for (const [t, re] of HINTS) {
    const c = body.match(new RegExp(re.source, 'gi'))?.length ?? 0;
    if (c > n && !(hard && (t === 'entertainment' || t === 'politics' || t === 'lifestyle'))) { n = c; best = t; }
  }
  return best;
}

/** What opinion pieces are about. They use other words than news does, and politics is only one of the topics. */
const VIEWS: [Topic, RegExp][] = [
  ['politics', /\b(elections?|voters?|vot(e|es|ing)|parliament|congress|senate|president(s|ial)?|prime minister|ministers?|constitution(al)?|politic(s|al|ians?)|opposition|leftists?|socialists?|far[- ]right|courts?|judges?|judiciary|corruption|impunity|impeach(ed|ment)|protest(s|ers)?|democra(cy|tic|cies)|republicans?|democrats?|governments?|bureaucracy|laws?|legislation|candidates?|coalition|disqualified)\b/gi],
  ['world', /\b(wars?|military|troops|army|air ?strikes?|strikes? (on|in|against)|invasion|sovereignty|diploma(cy|tic|ts?)|foreign (policy|ministers?|affairs)|regimes?|dictators?|nato|united nations|u\.?n\.?|peacekeep(ing|ers?)|humanitarians?|borders?|refugees?|migrants?|immigration|ceasefire|treaty|alliance|geopolitic(s|al)|defen[cs]e|security|kremlin|putin|gaza|hamas|junta|militias?|militants?|coup|doctrine|imperialis[mt])\b/gi],
  ['business', /\b(stocks?|shares(?! (?:her|his|their|its|my|the|a|an|how|why|what|photos?|pictures?|videos?|tips|secrets|stor(?:y|ies)|glimpses?|details|views|memories|advice|first|new|heartfelt|emotional)\b)|markets?|inflation|interest rates?|central banks?|gdp|tariffs?|trade|earnings|profits?|oil prices?|econom(y|ics?|ies|ically)|layoffs?|merger|imf|currency|loans?|lend(ing|ers?)|borrow(ing|ers?)|debts?|budgets?|tax(es|ation)?|vat|prices?|cost[- ]of[- ]living|savings?|wages?|salar(y|ies)|jobs?|employe(rs?|es)|workers?|workplace|unemployment|poverty|inequality|billionaires?|wealth|invest(ors?|ments?|ing)|industr(y|ies|ial)|textiles?|banks?|banking|cash|cashless|consumers?|private equity|infrastructure|mining|miners?|supply chains?|pensions?|housing|compan(y|ies)|corporate|entrepreneurs?|privati[sz]ation)\b/gi],
  ['health', /\b(vaccin\w*|virus(es)?|outbreaks?|cancer|hospitals?|diseases?|ebola|malaria|patients|epidemics?|pandemic|obesity|surgeons?|(mental|public|world) health|health ?care|healthy?|doctors|nurses?|medicines?|drugs?|therap(y|ies)|age?ing|births?|baby bust|fertility|diets?|sleep|addiction|abortion|disabilit(y|ies)|dementia|well-?being)\b/gi],
  ['climate', /\b(climate|emissions?|carbon|heatwaves?|droughts?|floods?|wildfires?|deforestation|glaciers?|cop3\d|biodiversity|cyclones?|hurricanes?|typhoons?|storms?|renewables?|solar|wind farms?|nuclear (power|energy)|energy|endangered|pollution|conservation|environment(al)?|sea levels?|coal|fossil fuels?|natural beauty|wildlife|rainforests?)\b/gi],
  ['science', /\b(scien(ces?|tists?|tific)|researchers?|telescope|nasa|spacecraft|asteroids?|galax(y|ies)|fossils?|physics|quantum|astronom\w+|species|archaeolog\w+|dna|genom\w+|evolution|mathematics|brains?|neuroscien\w+|psycholog\w+)\b/gi],
  ['tech', /\b(artificial intelligence|a\.?i\.?|chatbots?|openai|google|apple|microsoft|nvidia|semiconductors?|chips?|smartphones?|software|cyber\w*|hackers?|crypto\w*|bitcoin|startups?|robots?|social media|tiktok|data cent(er|re)s?|algorithms?|internet|online|digital|tech(nolog(y|ies))?)\b/gi],
  ['sport', /\b(cricket|football(ers?)?|soccer|rugby|tennis|olympics?|world cup|premier league|nba|nfl|athletes?|coach(es)?|hockey|championships?|stadiums?|sports?|marathon|golf|boxing)\b/gi],
  ['entertainment', /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|k-?pop|anime|music(al|ians?)?|albums?|singers?|rappers?|songs?|concerts?|actor|actress(es)?|oscars?|grammys?|netflix|tv|television|documentar(y|ies)|video ?games?|broadway|comed(y|ians?)|celebrit(y|ies)|supervillains?|superhero(es)?)\b/gi],
  ['lifestyle', /\b(cuisine|food|recipes?|cooking|restaurants?|fashion|beauty|hotels?|travel(l?ers?)?|tourists?|holidays?|marriage|dating|parent(s|ing|hood)|friendship|pleasure|pets?|dogs?|self-help|resolutions?|habits?|happiness|wellness|gardens?|weddings?)\b/gi],
  ['culture', /\b(festivals?|museums?|novel(s|ists?)?|authors?|books?|poe(ts?|try)|painters?|artists?|exhibitions?|heritage|temples?|monuments?|languages?|histor(y|ians?|ical)|awards?|litera(ture|ry)|writers?|theatre|religio(n|us)|church|clergy|christmas|santa claus|hind(us?|utva)|mosque|education|schools?|universit(y|ies)|students?|scholarships?|child(hood|care)|teenagers?|masculinity|architecture|philosoph(y|ers?|ical)|cultur(es?|al)|nostalgia|traditions?)\b/gi],
];

/** One clear word in the headline decides, or two in the text. The topic with the most words wins. */
export function viewTopic(title: string, body: string): Topic {
  let best: Topic = 'world', top = 1;
  for (const [t, re] of VIEWS) {
    const n = 2 * (title.match(re)?.length ?? 0) + (body.match(re)?.length ?? 0);
    if (n > top) { top = n; best = t; }
  }
  return best;
}
