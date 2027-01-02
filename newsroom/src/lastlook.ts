import type { Story, Topic } from '../../src/types';
import type { Claude } from './claude';
import { StopWriting } from './claude';

const SUBJECTS: Topic[] = ['world', 'politics', 'business', 'tech', 'science', 'health', 'climate', 'sport', 'culture', 'lifestyle', 'entertainment'];
const LOOK = `You are the last editor who looks over the list of stories in a news app before it goes out. You get numbered headlines, each with its subject, the countries and how many hours ago it was last reported. Some stand under "Good news".

You give back four lists. Each may be empty, and only clear cases belong in them. Read the list once, decide quickly, and do not weigh the others.
1. "subjects": stories under a wrong subject, with the right one. The subjects:
   world: war, diplomacy, disasters, accidents, crime, police, courts, aviation incidents, religion, and everything that fits nowhere else.
   politics: governments, elections, parliaments, laws and parties. business: companies, markets, trade, jobs, prices. tech: technology, AI, cyberattacks, gadgets. science: research, space, nature. health: illness, medicine, hospitals as such. climate: weather, storms, floods, the environment. sport: everything about matches, players, coaches and clubs, also their deaths and honours. culture: books, art, museums, traditions. lifestyle: food, travel, home, fashion, family. entertainment: films, series, music and famous entertainers.
   A plane that leaves the runway is world. Air strikes are world. A cricket catch is sport. When the subject it has fits as well, leave it.
2. "over": a story that a later one in the list has overtaken, so that a reader would now be misled. "He considers an attack" is over once "He attacks" is there. "Rescuers look for ten" is over once "All ten are found" is there. Give its number and the number of the story that overtakes it. A warning, a reaction or another event of the same conflict is not over.
3. "twice": two headlines that tell the very same event. Give the number that can go and the number that stays. Two events of one conflict are not the same.
4. "sad": stories under "Good news" that are not good news: a place that closes, a loss, a complaint, an advertisement, or nothing that would make anybody glad.`;
const pair = { type: 'array', items: { type: 'object', properties: { story: { type: 'integer' }, by: { type: 'integer' } }, required: ['story', 'by'], additionalProperties: false } };
const SHAPE = { type: 'object', properties: { subjects: { type: 'array', items: { type: 'object', properties: { story: { type: 'integer' }, subject: { type: 'string', enum: SUBJECTS } }, required: ['story', 'subject'], additionalProperties: false } }, over: pair, twice: pair, sad: { type: 'array', items: { type: 'integer' } } }, required: ['subjects', 'over', 'twice', 'sad'], additionalProperties: false };
interface Answer { subjects: { story: number; subject: Topic }[]; over: { story: number; by: number }[]; twice: { story: number; by: number }[]; sad: number[] }

const when = (s: Story) => Date.parse(s.updatedAt ?? s.publishedAt);
/** How many of the first stories always stay, and how many may go at most. */
const SAFE = 3, MOST = 12;

/** One last look at the whole list: wrong subjects, stories that newer ones have overtaken, the same news twice, and good news that is none. It only moves and takes away, it writes nothing. */
export async function lastLook(stories: Story[], good: Story[], at: number, log: (s: string) => void, claude: Pick<Claude, 'ask' | 'usd' | 'reasonStopped'>): Promise<{ stories: Story[]; good: Story[] }> {
  const same = { stories, good };
  if (claude.reasonStopped || stories.length < 10) return same;
  const only = good.filter((g) => !stories.some((s) => s.id === g.id)), all = [...stories, ...only], before = claude.usd;
  const row = (s: Story, i: number) => `${i + 1}. [${s.topic}] ${s.headline} (${s.countries.join(', ') || '-'}, ${Math.max(0, Math.round((at - when(s)) / 36e5))} h)`;
  let data: Answer;
  try {
    ({ data } = await claude.ask<Answer>({ system: LOOK, schema: SHAPE, effort: 'low', maxTokens: 16000 }, [{ role: 'user', content: `${stories.map(row).join('\n')}\n\nGood news:\n${good.map((g) => row(g, all.findIndex((x) => x.id === g.id))).join('\n')}` }]));
  } catch (e) { if (!(e instanceof StopWriting)) log(`The last look: ${(e as Error).message}`); return same; }
  const show: string[] = [], gone = new Set<Story>(), stay = new Set<Story>();
  for (const x of data.subjects) {
    const s = all[x.story - 1];
    if (!s || !SUBJECTS.includes(x.subject) || s.topic === x.subject) continue;
    show.push(`${s.topic} > ${x.subject} | ${s.headline}`);
    s.topic = x.subject;
  }
  const near = (a: Story, b: Story) => a.countries.some((c) => b.countries.includes(c)) || !a.countries.length || !b.countries.length;
  const out = (kind: string, n: number, by: number) => {
    const s = stories[n - 1], b = stories[by - 1];
    const no = !s || !b || s === b ? 'no such story' : n <= SAFE ? 'one of the first' : gone.has(b) ? 'the other one is gone' : stay.has(s) ? 'another one leans on it' : !near(s, b) ? 'another country' : kind === 'over' && when(b) < when(s) - 2 * 36e5 ? 'the other one is older' : gone.size >= MOST ? 'enough' : '';
    show.push(`${no ? `stays (${no})` : kind} | ${s?.headline} | ${b?.headline}`);
    if (!no) { gone.add(s); stay.add(b); }
  };
  for (const x of data.over) out('over', x.story, x.by);
  // Of two that tell the same, the lower one goes.
  for (const x of data.twice) out('twice', Math.max(x.story, x.by), Math.min(x.story, x.by));
  const sad = new Set(data.sad.map((n) => all[n - 1]?.id).filter(Boolean)), glad = good.filter((g) => !sad.has(g.id) && !gone.has(g));
  const enough = glad.length >= Math.min(6, good.length);
  for (const g of good) if (sad.has(g.id)) show.push(`${enough ? 'not good' : 'stays, too few are left'} | ${g.headline}`);
  log(`The last look: ${data.subjects.length} subjects, ${gone.size} stories gone, ${enough ? good.length - glad.length : 0} out of the good news. $${(claude.usd - before).toFixed(4)}`);
  console.log(`::group::The last look\n${show.join('\n')}\n::endgroup::`);
  return { stories: stories.filter((s) => !gone.has(s)), good: enough ? glad : good };
}
