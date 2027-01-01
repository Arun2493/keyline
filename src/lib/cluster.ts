/**
 * Groups articles from many outlets into stories, and ranks the stories.
 * Words that few articles share count most, so "Havana" links two articles and "says" does not.
 */
export interface Doc {
  id: string;
  title: string;
  summary: string;
  outlet: string;
  country: string;
  url: string;
  published: number;
  /** 0 for the top item of a feed, 1 for the last one. */
  depth: number;
  topic?: string;
  picture?: string;
  author?: string;
  magazine?: boolean;
  /** From a page about the paper's own country, so a text without a place is about home. */
  home?: boolean;
  /** Title and summary split into words, for languages written without spaces. */
  key?: [string, string];
}
export interface Cluster {
  docs: Doc[];
  weights: Map<string, number>;
  outlets: number;
  countries: number;
  newest: number;
  score: number;
}

const STOP = new Set(
  ('a an the and or but if then than that this these those is are was were be been being am do does did done has have had having will would can could should may might must shall not no nor so as at by for from in into of off on onto out over per to too under until up upon via with without within about above after again against all almost also although always among amid another any around because before behind below between both during each either else ever every few first following four five six seven eight nine ten get gets getting give given goes going gone got here how however i it its itself just last least less let like made make makes many me more most much my near need needs never new next now old once one only other others our ours own said same say says saying second see seen since some something still such take takes taken tell than their them they think three through thus time times today tomorrow tonight two us use used using very want wants was way we week well went what whats when where which while who whom whose why win yes yet you your year years day days month months monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december news report reports reported reporting according live update updates updated latest video watch photos read analysis opinion explainer exclusive breaking people man men woman women amid could told ' +
    'he she his her hers him set back down part show shows look looks big top best good great world global country countries state states official officials').split(' '),
);

const fold = (s: string) => {
  try {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch {
    return s;
  }
};
/** In other scripts only the beginning of a word counts, because the ending changes: कोहरा and कोहरे, Москва and Москве. */
const root = (w: string) => {
  // Tamil, Telugu, Kannada and Malayalam hang one ending on the other: കശ്മീർ, കശ്മീരിൽ and കശ്മീരിലെയും are the same place.
  if (/[\u0b80-\u0d7f]/.test(w)) return (/^(?:\p{L}\p{M}*){1,4}/u.exec(w.replace(/[\u200c\u200d]/g, ''))?.[0] ?? w).replace(/\p{M}+$/u, '');
  const t = w.replace(/^(?:وال|بال|ال|لل|و)(?=.{3})/, '').replace(/\p{M}+$/u, '');
  return t.length > 5 ? t.slice(0, Math.max(4, Math.ceil(t.length * 0.72))) : t || w;
};
const stem = (w: string) => {
  if (/[^\u0000-\u024f]/.test(w)) return root(w);
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 5 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith('es') && !/(ss|x|sh|ch)es$/.test(w)) return w.slice(0, -1).replace(/e$/, '');
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w.length > 5 && w.endsWith('e') ? w.slice(0, -1) : w;
};
export function tokens(s: string): string[] {
  return (
    fold(s)
      .toLowerCase()
      .replace(/['’]s\b/g, '')
      .replace(/\bu\.\s?s\.?(?=\W|$)/g, 'usa')
      .replace(/\bu\.\s?k\.?(?=\W|$)/g, 'britain')
      // Hindi, Tamil and their neighbours write vowels as marks. Without them a word falls into single letters.
      .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  )
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

/** Whether two headlines tell the same news. */
export const sameNews = (a: string, b: string): boolean => alike(new Set(tokens(a)), new Set(tokens(b)));
const both = (A: Set<string>, B: Set<string>) => { let n = 0; for (const t of A) if (B.has(t)) n++; return n; };
const alike = (A: Set<string>, B: Set<string>) => { const n = both(A, B); return n >= 3 && n / Math.min(A.size, B.size) >= 0.7; };
/** The story of this hour and the one of the hour before can have another headline. Then they still name the same articles. */
const sameArticles = (A: Set<string>, B: Set<string>) => { const n = both(A, B); return n >= 2 || (n === 1 && Math.min(A.size, B.size) <= 2); };
/** The whole world celebrates on the same evening, and every paper writes about it. One story tells it. */
const PARTY = /\bnew year['’]?s?['’]? (eve|day|fireworks|celebrations?|part(y|ies)|countdown|concert)\b|\b(ring(s|ing)?|usher(s|ed|ing)?|sees?|saw|seeing|brings?|brought) in (the )?(new year|20\d\d)\b|\b(welcom(es?|ed|ing)|celebrat(es?|ed|ing|ions?)|greet(s|ed|ing)?|count(s|ed|ing)? down|countdown|fireworks|farewell|goodbye)\b.*\b(new year|20\d\d)\b|\bnew year\b.*\b(welcom(es?|ed|ing)|celebrat(es?|ed|ing|ions?)|fireworks|countdown|revell?ers)\b/i, SAD = /\b(killed|dead|dies|died|deaths?|injured|crash\w*|attack\w*|shooting|shot|stabbed|fire|explosion|blast|police|arrest\w*|ban(s|ned)?|storm)\b/i;
/** "Bidding farewell to a year of war" looks back on the same evening. */
const BYE = /\b(farewell|goodbye|adieu|good riddance) to (a|the|an? \w+) year\b|\byear (that was|in review)\b/i;
/** A New Year's party, but not a crash on New Year's Eve. */
export const isParty = (headline: string) => (PARTY.test(headline) && !SAD.test(headline)) || BYE.test(headline);
type Told = { id: string; headline: string; sources?: { url: string }[] };
/** Remembers what was told. Says whether a story is new, and then remembers it too. */
export function teller(): (s: Told) => boolean {
  const kept: { id: string; headline: string; words: Set<string>; urls: Set<string> }[] = [];
  let party = false;
  return (s) => {
    if (isParty(s.headline)) { if (party) return false; party = true; }
    const x = { id: s.id, headline: s.headline, words: new Set(tokens(s.headline)), urls: new Set((s.sources ?? []).map((q) => q.url)) };
    if (kept.some((k) => k.id === x.id || k.headline === x.headline || alike(k.words, x.words) || sameArticles(k.urls, x.urls))) return false;
    kept.push(x);
    return true;
  };
}
/** Every story once. The first of two that tell the same news stays. */
export const once = <T extends Told>(list: T[]): T[] => list.filter(teller());

export function group(docs: Doc[], { join = 0.3, merge = 0.36, hours = 72 } = {}): Cluster[] {
  const df = new Map<string, number>();
  const raw = docs.map((d) => {
    const tf = new Map<string, number>();
    for (const t of tokens(d.key?.[0] ?? d.title)) tf.set(t, (tf.get(t) ?? 0) + 2.4);
    for (const t of tokens(d.key?.[1] ?? d.summary).slice(0, 45)) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return tf;
  });
  const N = Math.max(docs.length, 30);
  const vecs = raw.map((tf) => {
    const v = new Map<string, number>();
    let sum = 0;
    for (const [t, f] of tf) {
      const w = (1 + Math.log(f)) * Math.log(1 + N / (df.get(t) ?? 1));
      if (w <= 0) continue;
      v.set(t, w);
      sum += w * w;
    }
    const n = Math.sqrt(sum) || 1;
    for (const [t, w] of v) v.set(t, w / n);
    return v;
  });

  type Work = { ids: number[]; sum: Map<string, number>; norm: number; newest: number };
  const work: Work[] = [];
  const index = new Map<string, Set<number>>();
  const common = Math.max(25, N * 0.06);
  const refresh = (w: Work) => {
    let s = 0;
    for (const x of w.sum.values()) s += x * x;
    w.norm = Math.sqrt(s) || 1;
  };
  const addTo = (k: number, i: number) => {
    const w = work[k];
    w.ids.push(i);
    w.newest = Math.max(w.newest, docs[i].published);
    for (const [t, x] of vecs[i]) {
      w.sum.set(t, (w.sum.get(t) ?? 0) + x);
      if ((df.get(t) ?? 0) <= common) {
        let set = index.get(t);
        if (!set) index.set(t, (set = new Set()));
        set.add(k);
      }
    }
    refresh(w);
  };
  // Long, prominent articles first: they make the best centres.
  const order = docs.map((_, i) => i).sort((a, b) => vecs[b].size - docs[b].depth * 10 - (vecs[a].size - docs[a].depth * 10));
  for (const i of order) {
    const hits = new Map<number, number>();
    for (const [t, x] of vecs[i]) {
      const set = index.get(t);
      if (set) for (const k of set) hits.set(k, (hits.get(k) ?? 0) + x);
    }
    let best = -1, bestSim = join;
    for (const k of hits.keys()) {
      const w = work[k];
      if (Math.abs(w.newest - docs[i].published) > hours * 3.6e6) continue;
      let dot = 0;
      for (const [t, x] of vecs[i]) dot += x * (w.sum.get(t) ?? 0);
      const sim = dot / w.norm;
      if (sim > bestSim) { bestSim = sim; best = k; }
    }
    if (best >= 0) addTo(best, i);
    else {
      work.push({ ids: [], sum: new Map(), norm: 1, newest: 0 });
      addTo(work.length - 1, i);
    }
  }
  // Second pass: join groups that turned out to be the same story.
  const dead = new Set<number>();
  const bySize = work.map((_, k) => k).sort((a, b) => work[b].ids.length - work[a].ids.length);
  for (const k of bySize) {
    if (dead.has(k)) continue;
    const near = new Map<number, number>();
    const heavy = [...work[k].sum].sort((a, b) => b[1] - a[1]).slice(0, 14);
    for (const [t] of heavy) for (const j of index.get(t) ?? []) if (j !== k && !dead.has(j)) near.set(j, (near.get(j) ?? 0) + 1);
    for (const [j, shared] of near) {
      if (shared < 2 || work[j].ids.length > work[k].ids.length || dead.has(j)) continue;
      if (Math.abs(work[j].newest - work[k].newest) > hours * 3.6e6) continue;
      let dot = 0;
      for (const [t, x] of work[j].sum) dot += x * (work[k].sum.get(t) ?? 0);
      if (dot / (work[j].norm * work[k].norm) >= merge) {
        for (const i of work[j].ids) addTo(k, i);
        dead.add(j);
      }
    }
  }
  return work.filter((_, k) => !dead.has(k)).map((w) => finish(w.ids.map((i) => docs[i]), w.sum));
}

function finish(docs: Doc[], weights: Map<string, number>): Cluster {
  const outlets = new Set(docs.map((d) => d.outlet)).size;
  const countries = landsOf(docs);
  return { docs, weights, outlets, countries, newest: Math.max(...docs.map((d) => d.published)), score: 0 };
}

/** In how many countries the papers sit. "The Local" has an edition in each of eight countries, and is still one paper. */
export const landsOf = (docs: { outlet: string; country: string }[]): number => new Set(new Map(docs.filter((d) => d.country).map((d) => [d.outlet, d.country])).values()).size || 1;

/** A story matters more when more outlets in more countries run it, near the top, and recently. */
export function rank(clusters: Cluster[], now: number): Cluster[] {
  for (const c of clusters) {
    const age = Math.max(0, now - c.newest) / 3.6e6;
    const top = Math.max(...c.docs.map((d) => 1 - d.depth));
    c.score = Math.log2(1 + c.outlets) + 1.3 * Math.log2(1 + c.countries) + 0.8 * top - age / 9;
  }
  return clusters.sort((a, b) => b.score - a.score);
}
