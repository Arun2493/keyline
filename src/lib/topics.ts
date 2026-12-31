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
