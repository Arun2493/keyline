import type { Show, Topic } from '../types';

export const TOPICS: { key: Topic; name: string }[] = [
  { key: 'world', name: 'World' },
  { key: 'business', name: 'Business' },
  { key: 'tech', name: 'Tech' },
  { key: 'science', name: 'Science' },
  { key: 'health', name: 'Health' },
  { key: 'climate', name: 'Climate' },
  { key: 'sport', name: 'Sport' },
  { key: 'entertainment', name: 'Entertainment' },
  { key: 'culture', name: 'Culture' },
];
export const topicName = (t: Topic) => TOPICS.find((x) => x.key === t)?.name ?? 'World';

const HINTS: [Topic, RegExp][] = [
  ['sport', /\b(cricket|football|soccer|rugby|tennis|olympic|world cup|premier league|la liga|nba|nfl|formula 1|grand prix|wicket|innings|striker|goalkeeper|quarter-?finals?|semi-?finals?|coach|championship)\b/i],
  ['health', /\b(vaccin|virus|outbreak|cancer|hospital|disease|ebola|cholera|measles|malaria|patients?|who chief|world health|epidemic|pandemic|clinical trial|obesity|surgeon)/i],
  ['climate', /\b(climate|emissions?|carbon|heatwave|drought|flood|wildfire|deforestation|glacier|cop3\d|biodiversity|cyclone|hurricane|typhoon|storm|renewable|solar power|wind farm)/i],
  ['science', /\b(scientists?|researchers?|telescope|nasa|spacecraft|asteroid|galaxy|fossil|physic|quantum|astronom|species|archaeolog|dna|genome|moon mission|rocket launch)/i],
  ['tech', /\b(artificial intelligence|\bai\b|chatbot|openai|google|apple|microsoft|nvidia|semiconductor|chips?\b|smartphone|software|cyber|hackers?|crypto|bitcoin|startup|robot|social media|tiktok|data cent(er|re))/i],
  ['business', /\b(stocks?|shares|markets?|inflation|interest rates?|central bank|fed\b|gdp|tariffs?|trade deal|earnings|profits?|oil prices?|economy|economic|bond yields?|layoffs?|merger|imf|currency)\b/i],
  ['entertainment', /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|k-?pop|k-?drama|anime|music|albums?|singers?|rapper|songs?|concerts?|actor|actress|oscars?|grammys?|golden globes?|emmys?|netflix|tv series|season finale|trailer|video ?games?|playstation|xbox|nintendo|musical|broadway|comedian)\b/i],
  ['culture', /\b(festival|museum|novel|author|book|poet|painter|artist|exhibition|heritage|archaeolog|cuisine|fashion|temple|monument|language)\b/i],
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

/** Best guess from the words, used when a feed does not say. */
export function guessTopic(title: string, body: string, hint?: string): Topic {
  const hard = HARD.test(title);
  if (hint && hint !== 'world' && !(hard && hint === 'entertainment')) return hint as Topic;
  for (const [t, re] of HINTS) if (re.test(title) && !(hard && t === 'entertainment')) return t;
  let best: Topic = 'world', n = 1;
  for (const [t, re] of HINTS) {
    const c = body.match(new RegExp(re.source, 'gi'))?.length ?? 0;
    if (c > n && !(hard && t === 'entertainment')) { n = c; best = t; }
  }
  return best;
}

/** What opinion pieces are about. They use other words than news does, and politics is only one of the topics. */
const VIEWS: [Topic, RegExp][] = [
  ['world', /\b(wars?|military|troops|army|air ?strikes?|strikes? (on|in|against)|invasion|sovereignty|diploma(cy|tic|ts?)|foreign (policy|ministers?|affairs)|regimes?|dictators?|elections?|voters?|parliament|congress|senate|president(s|ial)?|prime minister|ministers?|constitution(al)?|politic(s|al|ians?)|opposition|leftists?|socialists?|far[- ]right|nato|united nations|u\.?n\.?|peacekeep(ing|ers?)|humanitarians?|borders?|refugees?|migrants?|immigration|ceasefire|treaty|alliance|geopolitic(s|al)|defen[cs]e|security|kremlin|putin|trump|gaza|hamas|junta|militias?|militants?|coup|courts?|judges?|judiciary|corruption|impunity|impeach(ed|ment)|protest(s|ers)?|doctrine|imperialis[mt])\b/gi],
  ['business', /\b(stocks?|shares|markets?|inflation|interest rates?|central banks?|gdp|tariffs?|trade|earnings|profits?|oil prices?|econom(y|ics?|ies|ically)|layoffs?|merger|imf|currency|loans?|lend(ing|ers?)|borrow(ing|ers?)|debts?|budgets?|tax(es|ation)?|vat|prices?|cost[- ]of[- ]living|savings?|wages?|salar(y|ies)|jobs?|employe(rs?|es)|workers?|workplace|unemployment|poverty|inequality|billionaires?|wealth|invest(ors?|ments?|ing)|industr(y|ies|ial)|textiles?|banks?|banking|cash|cashless|consumers?|private equity|infrastructure|mining|miners?|supply chains?|pensions?|housing|compan(y|ies)|corporate|entrepreneurs?|privati[sz]ation)\b/gi],
  ['health', /\b(vaccin\w*|virus(es)?|outbreaks?|cancer|hospitals?|diseases?|ebola|malaria|patients|epidemics?|pandemic|obesity|surgeons?|(mental|public|world) health|health ?care|healthy?|doctors|nurses?|medicines?|drugs?|therap(y|ies)|age?ing|births?|baby bust|fertility|diets?|sleep|addiction|abortion|disabilit(y|ies)|dementia|well-?being)\b/gi],
  ['climate', /\b(climate|emissions?|carbon|heatwaves?|droughts?|floods?|wildfires?|deforestation|glaciers?|cop3\d|biodiversity|cyclones?|hurricanes?|typhoons?|storms?|renewables?|solar|wind farms?|nuclear (power|energy)|energy|endangered|pollution|conservation|environment(al)?|sea levels?|coal|fossil fuels?|natural beauty|wildlife|rainforests?)\b/gi],
  ['science', /\b(scien(ces?|tists?|tific)|researchers?|telescope|nasa|spacecraft|asteroids?|galax(y|ies)|fossils?|physics|quantum|astronom\w+|species|archaeolog\w+|dna|genom\w+|evolution|mathematics|brains?|neuroscien\w+|psycholog\w+)\b/gi],
  ['tech', /\b(artificial intelligence|a\.?i\.?|chatbots?|openai|google|apple|microsoft|nvidia|semiconductors?|chips?|smartphones?|software|cyber\w*|hackers?|crypto\w*|bitcoin|startups?|robots?|social media|tiktok|data cent(er|re)s?|algorithms?|internet|online|digital|tech(nolog(y|ies))?)\b/gi],
  ['sport', /\b(cricket|football(ers?)?|soccer|rugby|tennis|olympics?|world cup|premier league|nba|nfl|athletes?|coach(es)?|hockey|championships?|stadiums?|sports?|marathon|golf|boxing)\b/gi],
  ['entertainment', /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|k-?pop|anime|music(al|ians?)?|albums?|singers?|rappers?|songs?|concerts?|actors?|actress(es)?|oscars?|grammys?|netflix|tv|television|documentar(y|ies)|video ?games?|broadway|comed(y|ians?)|celebrit(y|ies)|supervillains?|superhero(es)?)\b/gi],
  ['culture', /\b(festivals?|museums?|novel(s|ists?)?|authors?|books?|poe(ts?|try)|painters?|artists?|exhibitions?|heritage|cuisine|food|fashion|temples?|monuments?|languages?|histor(y|ians?|ical)|awards?|litera(ture|ry)|writers?|theatre|religio(n|us)|church|clergy|christmas|santa claus|hind(us?|utva)|mosque|education|schools?|universit(y|ies)|students?|scholarships?|child(hood|care)|marriage|parent(s|ing|hood)|teenagers?|masculinity|beauty|pleasure|friendship|travel(l?ers?)?|architecture|philosoph(y|ers?|ical)|cultur(es?|al)|nostalgia|traditions?)\b/gi],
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
