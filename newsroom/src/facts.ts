import { countryName } from '../../src/lib/geo';
import { DRAWINGS } from '../../src/lib/scenes';
import { hash, shorten, wordCount } from '../../src/lib/text';
import { takeTurns } from '../../src/lib/world';
import type { FactCheck } from '../../src/types';
import { copied, strangeNumbers, tidy } from './check';
import { Claude, inParallel, StopWriting } from './claude';
import { languageName } from './language';
import { FACT } from './prompts';
import type { Article } from './read';
import { settings } from './settings';
import type { State } from './state';

type Raw = Pick<FactCheck, 'claim' | 'verdict' | 'truth' | 'topic' | 'scene'> & { skip: boolean };

/** What people share online and what fact-checkers in different countries found out. */
export async function writeFacts(list: Article[], claude: Claude, state: State, at: number, log: (s: string) => void): Promise<FactCheck[]> {
  const line = takeTurns(list.filter((a) => a.title.length > 15 && state.facts[a.id]?.fact !== null).map((a) => ({ a, outlet: a.outlet, country: a.country, publishedAt: new Date(a.published).toISOString() })), 3, settings.facts + 4).map((x) => x.a);
  let made = 0;
  const safe = (s: string) => s.replace(/</g, '‹').replace(/>/g, '›');
  await inParallel(line.filter((a) => !state.facts[a.id]), 4, async (a) => {
    const text = shorten(a.summary, 180);
    try {
      const { data } = await claude.ask<Raw>(FACT, [{ role: 'user', content: `<factcheck outlet="${safe(a.outlet)}"${a.country ? ` country="${countryName(a.country)}"` : ''}>\n<title>${safe(a.title)}</title>\n<extract>${safe(text)}</extract>\n</factcheck>` }]);
      const claim = tidy(data.claim), truth = tidy(data.truth), all = `${a.title}\n${a.summary}`;
      const good = !data.skip && wordCount(claim) >= 3 && wordCount(claim) <= 22 && wordCount(truth) >= 5 && wordCount(truth) <= 60 && !strangeNumbers(`${claim} ${truth}`, all, [a.published, at]).length && !copied(truth, [all]);
      const lang = languageName(a.lang);
      state.facts[a.id] = { at, fact: good ? { id: hash(a.url), claim: /[.?!]$/.test(claim) ? claim : `${claim}.`, verdict: data.verdict, truth, topic: data.topic, ...(data.scene && DRAWINGS[data.scene] ? { scene: data.scene } : {}), outlet: a.outlet, country: a.country, url: a.url, publishedAt: new Date(a.published).toISOString(), ...(lang ? { lang } : {}) } : null };
      if (good) made++;
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`A fact check could not be written: ${(e as Error).message}`);
    }
  });
  if (line.length) log(`Wrote ${made} new fact checks`);
  return line.map((a) => state.facts[a.id]?.fact).filter((f): f is FactCheck => !!f).slice(0, settings.facts);
}
