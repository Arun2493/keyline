import { regionsOf } from '../../src/lib/geo';
import { dayRecap, weekRecap } from '../../src/lib/recap';
import type { DayRecap, Question, Region, Story, Topic, WeekRecap } from '../../src/types';
import { realKeyline, strangeNumbers, tidy } from './check';
import { Claude, StopWriting } from './claude';
import { DAY, WEEK } from './prompts';
import type { State } from './state';

const HOUR = 3.6e6;
const isoDay = (iso: string) => iso.slice(0, 10);
const weigh = (s: Story) => Math.log2(1 + s.outlets) + 1.3 * Math.log2(1 + s.nations);
const brief = (s: Story) => ({ id: s.id, date: isoDay(s.updatedAt ?? s.publishedAt), topic: s.topic, regions: regionsOf(s.countries), countries: s.countries, headline: s.headline, summary: s.summary, ...(s.next ? { next: s.next } : {}), ...(s.number ? { number: s.number } : {}) });

/** The day on one page. Written again every hour, so the evening reminder always opens on tonight's news. */
export async function makeDay(stories: Story[], claude: Claude, state: State, at: number, log: (s: string) => void): Promise<DayRecap | undefined> {
  const pool = stories.filter((s) => at - Date.parse(s.updatedAt ?? s.publishedAt) < 26 * HOUR);
  if (claude.client && pool.length >= 5) {
    try {
      const { data } = await claude.ask<{ lead: string; keyline: string; lines: { region: Region; text: string; id: string }[]; numbers: { value: string; label: string; id: string }[] }>(DAY, [
        { role: 'user', content: JSON.stringify({ now: new Date(at).toUTCString(), stories: pool.slice(0, 60).map(brief) }) },
      ]);
      const by = new Map(pool.map((s) => [s.id, s]));
      const source = pool.map((s) => `${s.headline} ${s.summary} ${s.points.join(' ')} ${s.number?.value ?? ''}`).join('\n');
      const dates = pool.map((s) => Date.parse(s.publishedAt)).concat(at);
      const fine = (t: string) => !strangeNumbers(t, source, dates).length;
      const lead = tidy(data.lead);
      const used = new Set<string>();
      const lines = data.lines.map((l) => ({ region: l.region, text: tidy(l.text), storyId: l.id })).filter((l) => by.has(l.storyId) && !used.has(l.storyId) && used.add(l.storyId) && l.text.length > 15 && fine(l.text))
        .filter((l, i, all) => all.findIndex((x) => x.region === l.region) === i);
      if (lead.length > 30 && fine(lead) && lines.length >= Math.min(3, pool.length)) {
        const recap: DayRecap = { date: new Date(at).toISOString(), lead, keyline: realKeyline(lead, data.keyline), lines, numbers: figures(data.numbers, by, source, dates).filter((n) => !used.has(n.storyId)) };
        state.day = { recap, at };
        return recap;
      }
      log('The day recap did not pass the checks, so the simple one is used');
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`Day recap: ${(e as Error).message}`);
    }
    if (state.day && at - state.day.at < 5 * HOUR) return state.day.recap;
  }
  return dayRecap(pool, at);
}

const figures = (list: { value: string; label: string; id: string }[], by: Map<string, Story>, source: string, dates: number[]) =>
  (list ?? []).map((n) => ({ value: tidy(n.value), label: tidy(n.label).replace(/\.$/, ''), storyId: n.id }))
    .filter((n) => by.has(n.storyId) && /\d/.test(n.value) && n.value.length <= 16 && n.label.split(' ').length <= 13 && !strangeNumbers(n.value, source, dates).length)
    // One figure for one story.
    .filter((n, i, all) => all.findIndex((x) => x.storyId === n.storyId || x.value === n.value) === i).slice(0, 3);

/** The week on one page, with a quiz. Written every six hours, and every three on Sundays. */
export async function makeWeek(state: State, claude: Claude, at: number, log: (s: string) => void, hidden = new Set<string>()): Promise<WeekRecap | undefined> {
  const week = Object.values(state.briefs).map((b) => b.story).filter((s) => !hidden.has(s.id) && at - Date.parse(s.updatedAt ?? s.publishedAt) < 7 * 24 * HOUR);
  const every = new Date(at).getUTCDay() === 0 ? 3 : 6;
  if (state.week && at - state.week.at < every * HOUR - 10 * 60000) return state.week.recap;
  if (claude.client && week.length >= 12) {
    const pool = [...week].sort((a, b) => weigh(b) - weigh(a)).slice(0, 130).sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt));
    try {
      const { data } = await claude.ask<{
        lead: string; keyline: string; more: { topic: Topic; text: string; id: string }[]; numbers: { value: string; label: string; id: string }[]; quiz: Question[];
        threads: { title: string; topic: Topic; countries: string[]; steps: { date: string; text: string }[]; next: string | null; ids: string[] }[];
      }>(WEEK, [{ role: 'user', content: JSON.stringify({ now: new Date(at).toUTCString(), stories: pool.map(brief) }) }]);
      const by = new Map(pool.map((s) => [s.id, s]));
      const source = pool.map((s) => `${s.headline} ${s.summary} ${s.points.join(' ')} ${s.next ?? ''} ${s.number?.value ?? ''}`).join('\n');
      const dates = [...new Set(pool.map((s) => Date.parse(isoDay(s.publishedAt)))), at];
      const fine = (t: string) => !strangeNumbers(t, source, dates).length;
      const days = new Set(pool.flatMap((s) => [isoDay(s.publishedAt), isoDay(s.updatedAt ?? s.publishedAt)]));
      const lead = tidy(data.lead);
      const threads = data.threads.map((t) => ({
        title: tidy(t.title).replace(/\.$/, ''), topic: t.topic, countries: [...new Set(t.countries.map((c) => c.toUpperCase()))].slice(0, 6),
        steps: t.steps.filter((s) => days.has(s.date) && fine(s.text)).map((s) => ({ date: `${s.date}T12:00:00Z`, text: tidy(s.text) })).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 5),
        ...(t.next && fine(t.next) ? { next: tidy(t.next) } : {}), storyIds: t.ids.filter((id) => by.has(id)),
      })).filter((t) => t.steps.length && t.storyIds.length && t.title).slice(0, 6);
      const topics = new Set<string>();
      const more = data.more.map((m) => ({ topic: m.topic, text: tidy(m.text), storyId: m.id })).filter((m) => by.has(m.storyId) && fine(m.text) && !topics.has(m.topic) && topics.add(m.topic)).slice(0, 6);
      const quiz = data.quiz.map((q) => ({ q: tidy(q.q), options: q.options.map(tidy), answer: q.answer, why: tidy(q.why) }))
        .filter((q) => q.q.length > 10 && q.options.length >= 2 && q.options.length <= 4 && new Set(q.options).size === q.options.length && q.options[q.answer] && q.why && fine(`${q.q} ${q.options[q.answer]} ${q.why}`)).slice(0, 5);
      if (lead.length > 30 && fine(lead) && threads.length >= 3) {
        const recap: WeekRecap = {
          from: new Date(at - 6 * 24 * HOUR).toISOString(), to: new Date(at).toISOString(), lead, keyline: realKeyline(lead, data.keyline), threads, more,
          numbers: figures(data.numbers, by, source, dates), ...(quiz.length >= 3 ? { quiz } : {}),
        };
        state.week = { recap, at };
        return recap;
      }
      log('The week recap did not pass the checks');
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`Week recap: ${(e as Error).message}`);
    }
  }
  if (state.week && at - state.week.at < 30 * HOUR) return state.week.recap;
  return weekRecap(week, at);
}
