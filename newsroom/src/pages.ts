import { countryName } from '../../src/lib/geo';
import type { Edition } from '../../src/types';
import { settings } from './settings';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MARK: Record<string, string> = { world: '#FFE84D', business: '#FFC46B', tech: '#8BE6FF', science: '#CFC3FF', health: '#FFB5D5', climate: '#B6F07A', sport: '#FFAF9B', culture: '#F0B6FF', entertainment: '#86F2C6' };
/** Changes only when the policy itself changes. */
const POLICY_DATE = '30 December 2026';

const page = (title: string, about: string, body: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="icon" href="app/icon.png">
<style>
@font-face { font-family: Schibsted; src: url(app/fonts/SchibstedGrotesk_400Regular.ttf); font-weight: 400; font-display: swap; }
@font-face { font-family: Schibsted; src: url(app/fonts/SchibstedGrotesk_700Bold.ttf); font-weight: 700; font-display: swap; }
@font-face { font-family: Schibsted; src: url(app/fonts/SchibstedGrotesk_800ExtraBold.ttf); font-weight: 800; font-display: swap; }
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
</style>
</head>
<body>
<main>
${body}
<footer>
<p>${esc(settings.app)} is published by ${esc(settings.publisher)}. Contact: <a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></p>
<p><a href="./">Home</a>, <a href="support.html">Help and contact</a>, <a href="privacy.html">Privacy</a></p>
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
${top.map((s) => `<li class="story"><b>${esc(s.headline)}</b><span><i style="background:${MARK[s.topic]}">${esc(s.topic[0].toUpperCase() + s.topic.slice(1))}</i>${esc(s.place || s.countries.slice(0, 1).map(countryName).join(''))}${s.outlets > 1 ? `, reported by ${s.outlets} outlets` : ''}</span></li>`).join('\n')}
</ol>
<p style="color:var(--soft)">Updated ${esc(new Date(e.generatedAt).toLocaleString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))} UTC.</p>`);
}

export function supportPage(e: Edition): string {
  return page(`Help and contact, ${settings.app}`, `How to reach the people behind ${settings.app}, report a mistake and get help.`, `
<h1>Help and contact</h1>
<p>Write to <a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>.</p>
<h2>Report a mistake</h2>
<p>Open the story, tap the list button, then tap “Report a mistake”. Or write to us with the headline. If something is wrong, we correct the story or take it down.</p>
<h2>For news outlets</h2>
<p>We link to your own report from every story that uses it. If you do not want to be included, write to us and we will remove your site.</p>
<h2>How stories are made</h2>
<p>All through the day a program reads the public news feeds of outlets around the world. In the latest edition it found ${e.counts.articles.toLocaleString('en-GB')} recent articles from ${e.counts.outlets.toLocaleString('en-GB')} outlets. It groups reports about the same event and ranks each by how many outlets and countries carry it. At most one story in five may come from a single outlet, except where only one outlet reports from that part of the world.</p>
${e.mode === 'direct' ? '<p>The words on each story come from the outlet named under it.</p>' : '<p>AI then writes each story in plain words from the reports listed under it, and a set of checks looks for numbers no report mentions and for copied sentences. AI can still make mistakes, so every story links to the original reports.</p>'}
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
<p>The stories you read and save, the words, topics and places you choose, the sites you add, your reminders and your settings are kept on your phone. We never see them. When you delete the app, they are deleted. If you back up your phone, the backup may contain them.</p>
<h2>Your location</h2>
<p>The app works without it. If you tap “Use my location”, your phone tells the app roughly where you are. The app looks for the nearest town on the phone itself and keeps only that town. Your position is never sent to us or to anyone else.</p>
<p>The town is used for two things. A weather service is asked for the weather of the town. And your phone reads a few news sites of that area. You can type a city instead, choose another one, or tap “Forget it” in the app: You, then Your place. You can take the permission back in the settings of your phone.</p>
<h2>What your phone downloads</h2>
<p>To show the news and read it aloud, the app downloads text, photos and sound from the internet. As with any website, the servers that send them can see your IP address and the time. They are:</p>
<p>GitHub, which hosts our news file, our copies of the photos and the recordings of the stories (<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">its privacy statement</a>). Wikimedia, when we have no copy of a photo (<a href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy">its privacy policy</a>). The US Geological Survey, when you open “Earth now”, and NASA and the disaster service GDACS when our news file cannot be reached. Open-Meteo or MET Norway, when you choose a place for its weather, and the US National Weather Service for places in the US. They get the position of the town, not yours. News sites: those of your area when you set your place, those you add yourself, and a wider list when our news file cannot be reached.</p>
<h2>Links</h2>
<p>When you open an article, a post on X or a search, you visit that company’s site, and its own privacy rules apply.</p>
<h2>Reminders</h2>
<p>Reminders are made on your phone. We do not send them, and we cannot see whether you open them.</p>
<h2>AI</h2>
<p>AI helps to write the stories, and computer voices read them aloud. Both get news reports only. Nothing about you is sent to them.</p>
<h2>Children</h2>
<p>The app is made for a general audience. It does not knowingly collect data from anyone, and that includes children.</p>
<h2>Changes and questions</h2>
<p>If this policy changes, the new version is on this page with a new date. Questions: <a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>.</p>
<p style="color:var(--soft)">In force since ${POLICY_DATE}.</p>`);
}
