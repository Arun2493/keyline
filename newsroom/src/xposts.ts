import { tokens } from '../../src/lib/cluster';
import type { Story, XPost } from '../../src/types';
import { tidy } from './check';
import { Claude, StopWriting } from './claude';
import { POSTS } from './prompts';
import { settings } from './settings';
import { State, utcDay } from './state';

/**
 * What people in the story say on X, for the biggest stories of the day. Needs an X API key, which X charges per post read,
 * so it stops after a few stories a day. Without a key the app still has a button that opens live posts on X.
 */
export async function addPosts(stories: Story[], claude: Claude, state: State, at: number, log: (s: string) => void): Promise<void> {
  if (!settings.xToken || !claude.client) return;
  const day = utcDay(at);
  if (state.x.day !== day) state.x = { day, stories: 0 };
  for (const s of stories.slice(0, 12)) {
    if (state.x.stories >= settings.xStoriesADay) return;
    if (s.posts || s.nations < 3) continue;
    state.x.stories++;
    try {
      const key = [...new Set(tokens(s.headline))].filter((t) => t.length > 3).slice(0, 3);
      const q = new URLSearchParams({
        query: `${key.join(' ')} -is:retweet -is:reply lang:en is:verified`, max_results: '10', sort_order: 'relevancy',
        'tweet.fields': 'author_id,created_at', expansions: 'author_id', 'user.fields': 'name,username,description',
      });
      const res = await fetch(`${settings.xApi}/tweets/search/recent?${q}`, { headers: { Authorization: `Bearer ${settings.xToken}` }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) { log(`X: HTTP ${res.status}. No posts this hour.`); return; }
      const j = (await res.json()) as any;
      const people = new Map<string, any>((j.includes?.users ?? []).map((u: any) => [u.id, u]));
      const posts = (j.data ?? []).map((p: any) => ({ p, u: people.get(p.author_id) })).filter((x: any) => x.u);
      if (!posts.length) continue;
      const { data } = await claude.ask<{ posts: { n: number; role: string; text: string }[] }>(POSTS, [{
        role: 'user',
        content: JSON.stringify({ story: { headline: s.headline, summary: s.summary }, posts: posts.map((x: any, n: number) => ({ n, name: x.u.name, profile: x.u.description, text: x.p.text })) }),
      }]);
      const picked: XPost[] = data.posts.filter((x) => posts[x.n]).slice(0, 4).map((x) => {
        const { p, u } = posts[x.n];
        return { name: tidy(u.name), role: tidy(x.role) || undefined, handle: u.username, text: tidy(x.text), url: `https://x.com/${u.username}/status/${p.id}` };
      });
      if (picked.length) s.posts = picked;
    } catch (e) {
      if (e instanceof StopWriting) return;
      log(`X: ${(e as Error).message}`);
    }
  }
}
