import { claimOf, without } from '../../src/lib/takeaway';
import { countryName } from '../../src/lib/geo';
import { webLink } from '../../src/lib/address';
import type { Edition, Opinion, Story } from '../../src/types';
import { settings } from './settings';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MARK: Record<string, string> = { world: '#FFE84D', politics: '#A9C6FF', lifestyle: '#EBD59B', business: '#FFC46B', tech: '#8BE6FF', science: '#CFC3FF', health: '#FFB5D5', climate: '#B6F07A', sport: '#FFAF9B', culture: '#F0B6FF', entertainment: '#86F2C6' };
/** Changes only when the policy itself changes. */
const POLICY_DATE = '30 December 2026';

/** The look of every page. It is a file of its own, because there is a page for every story. */
export const pageCss = `@font-face { font-family: Schibsted; src: url(app/fonts/SchibstedGrotesk_400Regular.woff2); font-weight: 400; font-display: swap; }
@font-face { font-family: Schibsted; src: url(app/fonts/SchibstedGrotesk_700Bold.woff2); font-weight: 700; font-display: swap; }
@font-face { font-family: Schibsted; src: url(app/fonts/SchibstedGrotesk_800ExtraBold.woff2); font-weight: 800; font-display: swap; }
:root { color-scheme: light dark; --bg: #fff; --ink: #000; --soft: #5b5f66; --line: #dcdfe4; --pen: #1b3bd6; }
@media (prefers-color-scheme: dark) { :root { --bg: #17181c; --ink: #f4f5f7; --soft: #a9adb6; --line: #33363d; --pen: #9db0ff; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 400 18px/1.55 Schibsted, system-ui, sans-serif; }
main { max-width: 42rem; margin: 0 auto; padding: 40px 22px 64px; }
h1 { font-size: clamp(34px, 8vw, 52px); line-height: 1.06; letter-spacing: -.02em; font-weight: 800; margin: 0 0 18px; text-wrap: balance; }
h2 { font-size: 24px; line-height: 1.2; font-weight: 800; margin: 44px 0 8px; }
p { margin: 0 0 14px; }
a { color: var(--pen); }
a:focus-visible { outline: 3px solid var(--pen); outline-offset: 3px; }
mark { background: #ffe84d; color: #000; padding: 0 .15em; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
.open { display: inline-block; background: var(--ink); color: var(--bg); text-decoration: none; font-weight: 700; padding: 14px 22px; border-radius: 8px; margin: 8px 0 0; }
ol { list-style: none; margin: 0; padding: 0; }
li.story { border-top: 1px solid var(--line); padding: 16px 0; }
li.story b { display: block; font-weight: 700; font-size: 20px; line-height: 1.3; }
li.story span { color: var(--soft); font-size: 16px; }
li.story i { font-style: normal; font-weight: 700; color: #000; padding: 1px 6px; margin-right: 8px; }
footer { border-top: 1px solid var(--line); margin-top: 48px; padding-top: 18px; color: var(--soft); font-size: 16px; }
.top { font-weight: 800; font-size: 20px; margin: 0 0 22px; }
.top a { color: var(--ink); text-decoration: none; background: linear-gradient(#ffe84d, #ffe84d) 0 78% / 100% 34% no-repeat; }
@media (prefers-color-scheme: dark) { .top a { background: none; } }
.photo { margin: 0 0 20px; }
.photo img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 12px; background: var(--line); }
.photo figcaption, .small { color: var(--soft); font-size: 15px; margin-top: 6px; }
.tag i { font-style: normal; font-weight: 700; color: #000; padding: 2px 7px; margin-right: 9px; }
h1.story { font-size: clamp(28px, 7.4vw, 42px); line-height: 1.12; margin: 0 0 14px; }
.story a { color: var(--ink); text-decoration: none; }
.story a:hover { text-decoration: underline; }
.big { font-size: 21px; line-height: 1.5; }
.from { list-style: none; margin: 0; padding: 0; }
.from li { border-top: 1px solid var(--line); padding: 12px 0; }
.from b { display: block; font-size: 16px; }
`;

const page = (title: string, about: string, body: string, { up = '', head = '' } = {}) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' https:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="icon" href="${up}app/icon.png">
<link rel="stylesheet" href="${up}page.css">
${head}</head>
<body>
<main>
${body}
<footer>
<p>${esc(settings.app)} is published by ${esc(settings.publisher)}.</p>
<p><a href="${up || './'}">Home</a>, <a href="${up}support.html">Help and contact</a>, <a href="${up}privacy.html">Privacy</a></p>
</footer>
</main>
</body>
</html>
`;

export function homePage(e: Edition, hasWeb: boolean): string {
  const top = e.stories.slice(0, 12);
  return page(`${settings.app}, the world’s news in plain words`, 'The important news and editorials from around the world, in plain words, updated all through the day.', `
<h1>The world’s news, in <mark>plain words</mark></h1>
<p>${esc(settings.app)} reads news sites around the world all through the day. It shows you what matters, what it means, and who reports it.</p>
${hasWeb ? '<p><a class="open" href="app/">Read it now</a></p>' : ''}
<h2>Right now</h2>
<ol>
${top.map((s) => `<li class="story"><b><a href="s/${esc(s.id)}.html">${esc(s.headline)}</a></b><span><i style="background:${MARK[s.topic]}">${esc(s.topic[0].toUpperCase() + s.topic.slice(1))}</i>${esc(s.place || s.countries.slice(0, 1).map(countryName).join(''))}${s.outlets > 1 ? `, reported by ${s.outlets} outlets` : ''}</span></li>`).join('\n')}
</ol>
<p style="color:var(--soft)">Updated ${esc(new Date(e.generatedAt).toLocaleString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))} UTC.</p>`, { head: preview('', `${settings.app}, the world’s news in plain words`, 'What matters today, what it means, and who reports it.', undefined, true, 'website') });
}

export function supportPage(e: Edition): string {
  return page(`Help and contact, ${settings.app}`, `How to reach the people behind ${settings.app}, report a mistake and get help.`, `
<h1>Help and contact</h1>
<p>${esc(settings.app)} is published by ${esc(settings.publisher)}. Write to <a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>.</p>
<h2>Report a mistake</h2>
<p>Open the story, tap the list button, then tap “Report a mistake”. Or write to us with the headline. If something is wrong, we correct the story or take it down.</p>
<h2>For news outlets</h2>
<p>We link to your own report from every story that uses it. If you do not want to be included, write to us and we will remove your site.</p>
<h2>How stories are made</h2>
<p>All through the day a program reads the public news feeds of outlets around the world. In the latest edition it found ${e.counts.articles.toLocaleString('en-GB')} recent articles from ${e.counts.outlets.toLocaleString('en-GB')} outlets. It groups reports about the same event and ranks each by how many outlets and countries carry it. At most one story in five may come from a single outlet, except where only one outlet reports from that part of the world.</p>
${e.mode === 'direct' && !e.stories.some((s) => s.ours) ? '<p>The words on each story come from the outlet named under it.</p>' : '<p>AI then writes each story in plain words from the reports listed under it, and a set of checks looks for numbers no report mentions and for copied sentences. AI can still make mistakes, so every story links to the original reports.</p>'}
<h2>Common questions</h2>
<p><b>No reminders?</b> Open You, then Reminders, and check that the recap is on. Then check that your phone allows notifications for ${esc(settings.app)}.</p>
<p><b>News looks old?</b> Open the app with a connection. It checks for a new edition every time you open it. In the background, the phone decides when an app may update.</p>
<p><b>Want to start again?</b> Delete the app. Everything it kept was on your phone, so it is gone too.</p>`);
}

export function privacyPage(): string {
  const a = esc(settings.app);
  return page(`Privacy, ${settings.app}`, `What ${settings.app} does and does not do with your data.`, `
<h1>Privacy</h1>
<p><mark>Nothing about you comes to us.</mark> ${a} has no accounts, no ads and no tracking.</p>
<h2>What stays on your phone</h2>
<p>The stories you read and save, the words, topics and places you choose, the sites and the companies you add, your reminders and your settings are kept on your phone. We never see them. When you delete the app, they are deleted. If you back up your phone, the backup may contain them.</p>
<h2>Your location</h2>
<p>The app works without it. If you tap “Use my location”, your phone tells the app roughly where you are. The app looks for the nearest town on the phone itself and keeps only that town. Your position is never sent to us or to anyone else.</p>
<p>The town is used for two things. A weather service is asked for the weather of the town. And the app loads the news of that area from this website; on a phone it may also read a few news sites there directly. You can type a city instead, choose another one, or tap “Forget it” in the app: You, then Your place. You can take the permission back in the settings of your phone.</p>
<h2>What your phone downloads</h2>
<p>To show the news and read it aloud, the app downloads text, photos and sound from the internet. As with any website, the servers that send them can see your IP address and the time. They are:</p>
<p>GitHub, which hosts our news file, our copies of the photos and the recordings of the stories (<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">its privacy statement</a>). Wikimedia, when we have no copy of a photo (<a href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy">its privacy policy</a>). The US Geological Survey, when you open “Earth now”, and NASA and the disaster service GDACS when our news file cannot be reached. Open-Meteo or MET Norway, when you choose a place for its weather, and the US National Weather Service for places in the US. They get the position of the town, not yours. TradingView, only when you add companies of your own in the web version: it sends their prices and learns which companies the list has (<a href="https://www.tradingview.com/privacy-policy/">its privacy policy</a>). News sites: those of your area when you set your place, those you add yourself, and a wider list when our news file cannot be reached.</p>
<h2>Links</h2>
<p>When you open an article, a post on X or a search, you visit that company’s site, and its own privacy rules apply.</p>
<h2>Reminders</h2>
<p>Reminders are made on your phone. We do not send them, and we cannot see whether you open them.</p>
<h2>AI</h2>
<p>Computers choose the stories, translate them and read them aloud, and AI may help to write them. They get news reports only. Nothing about you is sent to them.</p>
<h2>Children</h2>
<p>The app is made for a general audience. It does not knowingly collect data from anyone, and that includes children.</p>
<h2>Changes and questions</h2>
<p>If this policy changes, the new version is on this page with a new date. Questions: see <a href="support.html">Help and contact</a>.</p>
<p style="color:var(--soft)">In force since ${POLICY_DATE}.</p>`);
}

const cut = (t: string, n = 200) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);
/** What WhatsApp and others show under a link. Words that are not ours stay out of the search engines. */
const preview = (path: string, title: string, about: string, picture: string | undefined, ours: boolean, type = 'article') => `${ours ? '' : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${esc(`${settings.site}/${path}`)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(settings.app)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:url" content="${esc(`${settings.site}/${path}`)}">
<meta property="og:image" content="${esc(picture ?? `${settings.site}/app/share.png`)}">
<meta name="twitter:card" content="summary_large_image">
`;
/** The same for a link to the app itself. */
export const appPreview = () => preview('app/', settings.app, 'The world’s news in plain words. See what matters, what it means, and who reports it.', undefined, true, 'website');
const top = `<p class="top"><a href="../app/">${esc(settings.app)}</a></p>`;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });

/** The page behind a shared story: its picture, what happened, who reports it, and the way into the app. `now` says if the app has it. */
export function storyPage(s: Story, now: string | undefined, mode: boolean): string {
  const ours = mode || !!s.ours || s.known?.why?.by === 'Keyline';
  const picture = webLink(s.picture?.url), why = s.why ? { text: s.why, by: '' } : s.known?.why, i = s.keyline ? s.summary.indexOf(s.keyline) : -1;
  const text = i < 0 ? esc(s.summary) : `${esc(s.summary.slice(0, i))}<mark>${esc(s.keyline)}</mark>${esc(s.summary.slice(i + s.keyline.length))}`;
  const from = s.sources.filter((r) => webLink(r.url)).slice(0, 6);
  return page(`${s.headline} | ${settings.app}`, cut(s.summary), `
${top}
${picture ? `<figure class="photo"><img src="${esc(picture)}" alt=""><figcaption>${esc(s.picture!.credit)}</figcaption></figure>` : ''}
<p class="tag"><i style="background:${MARK[s.topic] ?? MARK.world}">${esc(s.topic[0].toUpperCase() + s.topic.slice(1))}</i>${esc(s.place)}</p>
<h1 class="story">${esc(s.headline)}</h1>
<p class="big">${text}</p>
${why ? `<h2>Why it matters</h2>\n<p>${esc(why.text)}${why.by && why.by !== 'Keyline' ? ` <span class="small">${esc(why.by)}</span>` : ''}</p>` : ''}
<p><a class="open" href="../app/${now ? `?s=${esc(now)}` : ''}">${now ? 'Open the story in the app' : 'See the news of today'}</a></p>
${s.ours && s.sources[0] ? `<p class="small">AI tells this story in easy words, from the report of ${esc(s.sources[0].outlet)}. AI can make mistakes, so have a look at the reports as well.</p>\n` : ''}<h2>Who reports it</h2>
<ul class="from">
${from.map((r) => `<li><b>${esc(r.outlet)}</b><a href="${esc(r.url)}" rel="noopener">${esc(r.title || 'Read the report')}</a></li>`).join('\n')}
</ul>
<p class="small">${s.outlets > 1 ? `${s.outlets} outlets in ${s.nations} ${s.nations === 1 ? 'country' : 'countries'}, ` : ''}${esc(day(s.updatedAt ?? s.publishedAt))}</p>`, { up: '../', head: preview(`s/${s.id}.html`, s.headline, cut(s.summary), picture, ours) });
}

/** The page behind a shared editorial or magazine piece. */
export function viewPage(o: Opinion, ours: boolean): string {
  return page(`${o.headline} | ${settings.app}`, cut(o.summary), `
${top}
<p class="tag"><i style="background:${MARK[o.topic] ?? MARK.world}">${esc(o.kind)}</i>${esc([o.outlet, o.author].filter(Boolean).join(', '))}</p>
<h1 class="story">${esc(o.headline)}</h1>
${o.takeaway ? `<h2>${claimOf(o.takeaway) <= 0.5 ? 'In one line' : o.kind === 'Magazine' ? 'The big idea' : 'The argument'}</h2>\n<p class="big"><mark>${esc(o.quoted ? `“${o.takeaway}”` : o.takeaway)}</mark></p>\n` : ''}${!o.takeaway || without(o.summary, o.takeaway) ? `<p class="big">${esc(o.takeaway ? without(o.summary, o.takeaway) : o.summary)}</p>` : ''}
<p><a class="open" href="${esc(webLink(o.url) ?? '../app/')}" rel="noopener">Read it at ${esc(o.outlet)}</a></p>
<p><a href="../app/">More editorials and magazines in ${esc(settings.app)}</a></p>
<p class="small">${esc(day(o.publishedAt))}</p>`, { up: '../', head: preview(`s/${o.id}.html`, `${o.outlet}: ${o.headline}`, cut(o.summary), webLink(o.picture?.url), ours) });
}

/** Shared stories stay for about a week. After that the link leads here. */
export function gonePage(): string {
  const home = `${new URL(settings.site).pathname.replace(/\/+$/, '')}/`;
  return page(`Not here any more, ${settings.app}`, 'This page is gone. The news of today is one tap away.', `
<h1>This page is gone</h1>
<p>Shared stories stay for about a week. The news of today is one tap away.</p>
<p><a class="open" href="${esc(home)}app/">See the news of today</a></p>`, { up: home });
}
