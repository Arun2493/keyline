// Turns the web export into a small site that works at any address: index.html, app.js, fonts, pictures, edition.json
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
const from = process.env.FROM ?? 'dist-preview', to = process.argv[2] ?? 'preview-site';
rmSync(to, { recursive: true, force: true });
mkdirSync(join(to, 'fonts'), { recursive: true });
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const js = walk(join(from, '_expo')).find((f) => f.endsWith('.js'));
let code = readFileSync(js, 'utf8');
const fonts = existsSync(join(from, 'assets')) ? walk(join(from, 'assets')).filter((f) => f.endsWith('.ttf')) : [];
for (const f of fonts) {
  const short = basename(f).replace(/\.[0-9a-f]{32}\.ttf$/, '.ttf');
  cpSync(f, join(to, 'fonts', short));
  const url = '/' + f.slice(from.length + 1);
  const n = code.split(url).length - 1;
  code = code.split(url).join(`./fonts/${short}`);
  if (!n) console.log('not found in code:', url);
}
writeFileSync(join(to, 'app.js'), code);
cpSync('preview/pictures', join(to, 'pictures'), { recursive: true });
cpSync('preview/edition.json', join(to, 'edition.json'));
cpSync('src/data/places.json', join(to, 'places.json'));
writeFileSync(join(to, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Keyline news app</title>
<meta name="claude:search" content="Keyline, a world news app for phones, running as a preview. Swipe up for the next story, swipe left to understand it: why it matters, a timeline or chart, hard words, and who reports it. Has editorials, magazines, a world map, day and week recaps with a quiz, and marks for read and to read. Similar to Inshorts or Google News.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
html,body,#root{height:100%}
body{margin:0;overflow:hidden;background:#fff}
#root{display:flex;flex:1}
#wait{position:fixed;inset:0;display:grid;place-content:center;background:#1B3BD6;color:#fff;font:500 17px/1.5 system-ui,sans-serif;justify-items:center;gap:14px}
@media (prefers-color-scheme:dark){body{background:#17181C}}
/* On a computer a scroll bar would take room away from the page, and pictures would stick out. */
div{scrollbar-width:none}
div::-webkit-scrollbar{display:none}
</style>
</head>
<body>
<div id="wait"><svg viewBox="0 0 1024 1024" width="116" height="116" aria-hidden="true"><defs><clipPath id="wl"><path d="M100 528H960L924 693H64Z" transform="rotate(-4 512 512)"/></clipPath></defs><path d="M100 528H960L924 693H64Z" transform="rotate(-4 512 512)" fill="#FFE84D"/><path id="wk" d="M61 0V-703.1H261.2V-445.8L508.3 -703.1H746.6L494.1 -443.8L774.9 0H548.3L360.8 -311L261.2 -207.5V0Z" transform="translate(119.5 842) scale(.9387)" fill="#fff"/><g clip-path="url(#wl)"><path d="M61 0V-703.1H261.2V-445.8L508.3 -703.1H746.6L494.1 -443.8L774.9 0H548.3L360.8 -311L261.2 -207.5V0Z" transform="translate(119.5 842) scale(.9387)"/></g></svg>Opening the preview</div>
<noscript>This preview needs JavaScript.</noscript>
<div id="root"></div>
<script src="./app.js" defer></script>
<script>
new MutationObserver((_, o) => { if (document.getElementById('root').childElementCount) { document.getElementById('wait').remove(); o.disconnect(); } }).observe(document.getElementById('root'), { childList: true });
</script>
</body>
</html>
`);
console.log('preview in', to, walk(to).length, 'files', Math.round(walk(to).reduce((n, f) => n + readFileSync(f).length, 0) / 1024), 'KB; unresolved asset paths:', (code.match(/"\/assets\//g) ?? []).length);
