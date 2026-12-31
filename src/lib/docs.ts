import type { Doc } from './cluster';
import { parseFeed } from './rss';
import type { Source } from './sources';
import { fromPaper, hash } from './text';

/** Turns one downloaded feed into articles, newest rules applied. */
export function docsFrom(xml: string, src: Pick<Source, 'outlet' | 'country' | 'topic'>, at: number, maxAgeH = 40): Doc[] {
  const items = parseFeed(xml).items.slice(0, 30);
  return items
    .map((it, i) => ({
      id: hash(it.link), title: it.title, summary: fromPaper(it.summary, it.title, src.outlet), outlet: src.outlet, country: src.country, url: it.link,
      published: Math.min(it.published ?? at - 6 * 3.6e6, at), depth: i / Math.max(items.length, 1), topic: src.topic, picture: it.picture, author: it.author,
    }))
    .filter((d) => at - d.published < maxAgeH * 3.6e6);
}
