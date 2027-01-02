export type Topic = 'world' | 'politics' | 'business' | 'tech' | 'science' | 'health' | 'climate' | 'sport' | 'culture' | 'lifestyle' | 'entertainment';
/** What an entertainment story is about. */
export type Show = 'film' | 'series' | 'music' | 'games' | 'stage' | 'people';
export type Region =
  | 'africa' | 'asia' | 'middle-east' | 'europe' | 'north-america' | 'south-america' | 'oceania';

/** One outlet's article about a story. `title` is the outlet's own headline. `lang` is the English name of the language, only when it is not English. */
export interface SourceRef { outlet: string; country: string; title: string; url: string; lang?: string; /** The first lines of the report, where the reader should learn something from it at once. */ text?: string }
/** What the drawing shows when no photo fits a story. */
export type Scene =
  | 'flood' | 'storm' | 'heat' | 'fire' | 'quake' | 'volcano' | 'snow' | 'weather'
  | 'strike' | 'soldiers' | 'talks' | 'vote' | 'government' | 'court' | 'protest' | 'police' | 'border' | 'people'
  | 'ship' | 'plane' | 'train' | 'car' | 'bus'
  | 'oil' | 'power' | 'wind' | 'nuclear' | 'factory' | 'mine' | 'money' | 'market' | 'food' | 'shop' | 'farm'
  | 'chip' | 'phone' | 'robot' | 'lock' | 'space' | 'lab' | 'virus' | 'health' | 'hospital' | 'medicine'
  | 'animal' | 'forest' | 'sea' | 'football' | 'cricket' | 'race' | 'trophy'
  | 'house' | 'school' | 'book' | 'paper' | 'museum' | 'faith' | 'city' | 'world';
export interface Picture {
  url: string;
  /** A small copy for lists. */
  small?: string;
  /** Where the photo comes from, for when our own copy cannot be loaded. */
  back?: string;
  /** What the photo shows, with the year for an old one. */
  caption?: string;
  credit: string;
  license?: string;
  link?: string;
  /** The height of what matters most, from 0 at the top to 1 at the bottom. */
  focusY?: number;
}
export interface Word { term: string; meaning: string }
/** A sentence word for word from an outlet, or from Wikipedia, and the way to it. */
export interface Said { text: string; by: string; url: string }
/** Someone in the story and what they posted on X, put in plain words. */
export interface XPost { name: string; role?: string; handle?: string; text: string; url: string }
/** A picture of the facts: a timeline, who says what, or bars. */
export type Aid =
  | { kind: 'steps'; title: string; items: { when: string; text: string }[] }
  | { kind: 'sides'; title: string; items: { who: string; text: string }[] }
  | { kind: 'bars'; title: string; items: { label: string; value: number; shown: string }[]; note?: string };
export interface Question { q: string; options: string[]; answer: number; why: string; /** The story that has the answer. */ storyId?: string }

/** A line with the paper that says it. Without `by`, most of the reports agree on it. */
export interface Line { text: string; by?: string; url?: string; /** The question that it answers, when somebody wrote one. */ ask?: string; /** It tells what came before, and gives no reason in so many words. */ old?: boolean }

export interface Story {
  id: string;
  topic: Topic;
  show?: Show;
  /** What a drawing for this story shows, when no photo fits. */
  scene?: Scene;
  /** ISO 3166 codes of where the story happens. The first one leads. */
  countries: string[];
  place: string;
  headline: string;
  /** What happened, in short plain sentences. Fits one screen. */
  summary: string;
  /** The part of `summary` to highlight. Always an exact piece of it. */
  keyline: string;
  /** The headline and the text are in our own words, written by the small AI of the newsroom from the text of the first source. */
  ours?: true;
  points: string[];
  why: string;
  /** What came before, so the news makes sense. */
  background?: string;
  /** Without a writer: the reason, the context and the facts in the words of those who reported them. See src/lib/explain.ts. */
  known?: { why?: Said; context?: Said[]; facts?: Said[] };
  /** Who, what, when, where, why and how, each in one line. */
  ws?: { who?: Line; what?: Line; when?: Line; where?: Line; why?: Line; how?: Line };
  /** The five whys: why it happened, why that, step by step towards the root. As many as the reports really give. */
  whys?: Line[];
  /** The reason in one line that makes you want to read on. */
  hook?: string;
  /** What changes: how it was, and how it is now. */
  shift?: { before: string; now: string };
  /** Who feels it in daily life, and how. */
  who?: { name: string; text: string; art?: Scene | Show }[];
  next?: string;
  /** What happened on the days before, one step a day, the oldest first. */
  trail?: { date: string; text: string }[];
  number?: { value: string; label: string };
  aid?: Aid;
  words: Word[];
  picture?: Picture;
  /** The story read aloud by the newsroom: where the recordings are, and which voices are ready. See src/lib/voices.ts. */
  voice?: { at: string; by: string[]; /** How many seconds the first one of them takes. */ sec?: number };
  posts?: XPost[];
  /** Encyclopedia articles for readers who want to know more. */
  more?: { title: string; url: string }[];
  sources: SourceRef[];
  /** How many outlets report it in total. Can be more than `sources.length`. */
  outlets: number;
  nations: number;
  publishedAt: string;
  updatedAt?: string;
  /** When the article came out that the headline and the text are from. */
  toldAt?: string;
}

export interface Opinion {
  id: string;
  kind: 'Editorial' | 'Opinion' | 'Analysis' | 'Magazine';
  topic: Topic;
  outlet: string;
  country: string;
  author?: string;
  headline: string;
  summary: string;
  keyline: string;
  points: string[];
  words: Word[];
  /** English name of the language it was written in, when it is not English. */
  lang?: string;
  /** What the drawing on its card shows. Without it, the app picks one from the words. */
  scene?: Scene;
  /** The one point to remember. A sentence of the piece itself is marked as a quotation. */
  takeaway?: string;
  quoted?: boolean;
  /** What could follow from it: the author's own sentence, or one from a free report on the same subject. */
  means?: Said;
  /** The photo that the publication itself puts on top of the piece. */
  picture?: Picture;
  /** What stands behind it, for readers without a subscription: what it is about, and what free news sites report on the subject. */
  known?: Story['known'];
  /** Free reports on the same subject, and the story of this edition that it speaks of. */
  reads?: SourceRef[];
  /** Another paper that prints the very same article. */
  same?: SourceRef;
  story?: string;
  /** What someone on the other side argues, with a link. */
  other?: { text: string; outlet: string; url: string };
  url: string;
  publishedAt: string;
}

/** A headline of a news site near the reader. The text stays with the outlet: we show its title and the way there. */
export interface Headline {
  id: string;
  title: string;
  outlet: string;
  url: string;
  at: string;
  /** From the reader's own city or state, not only from the country. */
  local?: boolean;
}

/** Something people share online, and what fact-checkers found out. */
export interface FactCheck {
  id: string;
  /** The claim in a few plain words. */
  claim: string;
  verdict: 'False' | 'True' | 'Misleading' | 'No proof' | 'Faked' | 'Made with AI';
  /** What the drawing on its card shows. */
  scene?: Scene;
  /** What is true, and how we know. */
  truth: string;
  topic: Topic;
  outlet: string;
  country: string;
  url: string;
  publishedAt: string;
  lang?: string;
}
/** Something that is planned for the days and weeks ahead. */
export interface ComingUp {
  /** Used for the order: YYYY-MM-DD. */
  date: string;
  /** What the reader sees when there is no exact day, such as "Mid-January". */
  when?: string;
  text: string;
  countries: string[];
  storyId?: string;
  topic?: Topic;
}
/** Something nature does now or did in the last days. */
export type EarthKind = 'storm' | 'flood' | 'fire' | 'drought' | 'heat' | 'snow' | 'volcano' | 'quake' | 'dust' | 'slide' | 'ice';
export interface EarthEvent {
  id: string;
  kind: EarthKind;
  title: string;
  lat: number;
  lng: number;
  /** The latest report. */
  at: string;
  /** When it began, if it lasts for more than a moment. */
  since?: string;
  /** Magnitude of an earthquake, wind of a storm in km/h, or land in square km. */
  size?: number;
  /** How many of these there are in the same country. The largest one is shown. */
  count?: number;
  countries?: string[];
  /** 2: serious. 3: severe. */
  level?: 2 | 3;
  url: string;
}
/** A city somebody chose for its weather. */
export interface Place { id: string; name: string; country: string; state?: string; lat: number; lng: number; zone: string }
export type Sky = 'clear' | 'fair' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'downpour' | 'sleet' | 'snow' | 'thunder';
/** Times are the clock of the place itself, such as 2026-12-30T16:00. */
export interface WeatherHour { at: string; temp: number; sky: Sky; day: boolean; chance?: number }
export interface WeatherDay { date: string; low: number; high: number; sky: Sky; chance?: number; mm?: number; gust?: number }
/** An official warning of a weather service. */
export interface Warning { title: string; until?: string; url: string; severe: boolean }
/** Degrees Celsius, km/h and millimetres. The screen turns them into what the reader is used to. */
export interface Weather {
  at: string;
  /** Seconds between the clock of the place and UTC. */
  offset: number;
  temp: number;
  feels?: number;
  sky: Sky;
  day: boolean;
  wind: number;
  humidity?: number;
  /** Air quality on the US scale: under 50 is good, over 150 is unhealthy. */
  air?: number;
  hours: WeatherHour[];
  days: WeatherDay[];
  warnings: Warning[];
  from: string;
}
/** A story that most of the world covered. `urls` are its articles, so the newsroom knows the event again. */
export interface BigNews { id: string; at: string; topic: Topic; headline: string; text: string; place: string; outlets: number; nations: number; urls: string[] }
export interface Fact { value: string; label: string; storyId?: string }
export interface DayRecap {
  date: string;
  lead: string;
  keyline: string;
  lines: { region: Region; text: string; storyId?: string }[];
  numbers: Fact[];
}
export interface WeekRecap {
  from: string;
  to: string;
  lead: string;
  keyline: string;
  threads: {
    title: string;
    topic: Topic;
    countries: string[];
    steps: { date: string; text: string }[];
    next?: string;
    storyIds: string[];
  }[];
  more: { topic: Topic; text: string; storyId?: string }[];
  numbers: Fact[];
  quiz?: Question[];
}

/** One question of the daily map game: a headline with "this country" where the name stood. */
export interface Round { id: string; iso: string; text: string; headline: string; outlet: string; url: string }
/** The same five questions for everybody, all day long. */
export interface Game { day: string; n: number; rounds: Round[] }
/** One result. `a` stands first: the team at home where the report says so, or else the winner. Cricket and tennis have words instead of two numbers. */
export interface Match { id: string; sport: string; league: string; a: string; b: string; x?: number; y?: number; how?: string; /** The runs of both sides in cricket, as "167/7". */ xs?: string; ys?: string; at: string; url: string; by: string; /** How many papers report it. */ n: number }

/** The table of a league, or of one of its groups: the place, the team, and the numbers under `cols`. */
export interface League { key: string; sport: string; name: string; group?: string; cols: string[]; rows: { pos: number; team: string; vals: string[] }[]; at: string; url: string }

/** One number of the markets. `pct` is the change since the day before. Money tells what one US dollar costs, with the last weeks in `line`. */
export interface Quote { key: string; name: string; land: string; kind: 'index' | 'goods' | 'money'; unit?: string; value?: number; pct?: number; at: string; by: string; url: string; line?: number[] }

/** Something good to know on one day: a word, what happened on this day, and a fact that surprises. */
export interface Daily { day: string; word?: { term: string; kind: string; meaning: string; url: string; /** The word in a sentence. */ use?: string }; then: { year: number; text: string; url: string }[]; fact?: { text: string; url: string } }

export interface Edition {
  version: 1;
  generatedAt: string;
  mode: 'newsroom' | 'direct' | 'preview';
  /** Only its first stories. A phone that opens the app for the first time gets them at once, and the whole edition a moment later. */
  part?: true;
  counts: { outlets: number; countries: number; articles: number };
  stories: Story[];
  /** The top story of every country that has none among `stories`, so that no country is left out. */
  lands?: Story[];
  /** What is said between the stories of the radio: greetings, "In sport." and the end. Where the recordings are, in which voices, and which there are. */
  radio?: { at: string; by: string[]; has: string[] };
  /** Only good news, for a page of its own. Some of it also stands among the stories. */
  good?: Story[];
  opinions: Opinion[];
  day?: DayRecap;
  week?: WeekRecap;
  facts?: FactCheck[];
  coming?: ComingUp[];
  /** What nature does right now. The phone adds the newest earthquakes itself. */
  earth?: EarthEvent[];
  /** The big news of the last week, the newest first. */
  big?: BigNews[];
  /** Where did it happen? Five headlines of the day, for the map. */
  game?: Game;
  /** Five questions about the news of today. */
  quiz?: Question[];
  /** Results of the last two days, each with the report that tells it. The most important first. */
  scores?: Match[];
  /** The tables of the big leagues. */
  tables?: League[];
  /** What the stock markets, oil, gold and the exchange rates did. */
  markets?: Quote[];
  /** The days around today, so that every time zone finds its own. */
  daily?: Daily[];
  /** Languages besides English that this edition can be read in. Their words are in lang/<code>.json. */
  tongues?: string[];
  /** Sites that phones leave out as well: a host such as "example.com" for an outlet that asked for it, or the address of a local feed that is gone. */
  skip?: string[];
  /** Only in the preview, which cannot read local news sites or ask a weather service. */
  near?: { lat: number; lng: number; list: Headline[] }[];
  weather?: { name: string; lat: number; lng: number; weather: Weather }[];
}
