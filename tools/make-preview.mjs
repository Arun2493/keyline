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
<div id="wait"><svg viewBox="0 0 1024 1024" width="116" height="116" aria-hidden="true"><defs><clipPath id="wl"><path d="M100 528H960L924 693H64Z" transform="rotate(-4 512 512)"/></clipPath></defs><path d="M100 528H960L924 693H64Z" transform="rotate(-4 512 512)" fill="#FFE84D"/><path id="wk" d="M61 0V-703.1H261.2V-445.8L508.3 -703.1H746.6L494.1 -443.8L774.9 0H548.3L360.8 -311L261.2 -207.5V0Z" transform="translate(119.5 842) scale(.9387)" fill="#fff"/><g clip-path="url(#wl)"><path d="M61 0V-703.1H261.2V-445.8L508.3 -703.1H746.6L494.1 -443.8L774.9 0H548.3L360.8 -311L261.2 -207.5V0Z" transform="translate(119.5 842) scale(.9387)"/></g></svg><svg viewBox="0 -806 3780 1015" width="170" height="46" role="img" aria-label="Keyline"><path d="M65 0V-703H241V-431L509 -703H722L465 -444L745 0H544L346 -326L241 -219V0Z M1050 13Q972 13 908 -21Q843 -55 804 -117Q766 -179 766 -265Q766 -349 803 -411Q841 -473 905 -507Q970 -541 1050 -541Q1095 -541 1140 -527Q1186 -514 1225 -480Q1263 -447 1287 -386Q1310 -325 1310 -230H876V-320H1157L1145 -296Q1141 -342 1127 -371Q1113 -399 1092 -412Q1071 -425 1045 -425Q1010 -425 987 -404Q964 -383 954 -346Q943 -310 943 -264Q943 -194 968 -152Q993 -110 1049 -110Q1083 -110 1108 -128Q1134 -146 1149 -184L1301 -148Q1282 -90 1242 -55Q1203 -19 1152 -3Q1101 13 1050 13Z M1436 190V68H1528Q1539 68 1545 64Q1550 61 1554 49L1577 -10L1568 49L1332 -527H1523L1647 -125L1633 -126L1756 -527H1948L1705 92Q1683 150 1644 170Q1606 190 1552 190Z" fill="#fff"/><path d="M1890 -806H3776L3744 128H1858Z" fill="#FFE84D"/><path d="M2139 0Q2070 0 2035 -32Q2000 -63 2000 -126V-732H2172V-149Q2172 -133 2176 -127Q2181 -122 2196 -122H2232V0Z M2298 0V-527H2470V0ZM2384 -580Q2334 -580 2305 -609Q2277 -638 2277 -688Q2277 -737 2305 -766Q2334 -795 2384 -795Q2434 -795 2463 -766Q2491 -737 2491 -688Q2491 -638 2463 -609Q2434 -580 2384 -580Z M2581 0V-527H2747V-405L2743 -427Q2769 -481 2812 -511Q2855 -541 2917 -541Q2980 -541 3019 -511Q3058 -482 3076 -432Q3093 -381 3093 -317V0H2922V-307Q2922 -359 2907 -387Q2891 -414 2852 -414Q2803 -414 2777 -369Q2752 -324 2752 -228V0Z M3446 13Q3368 13 3303 -21Q3238 -55 3200 -117Q3161 -179 3161 -265Q3161 -349 3199 -411Q3236 -473 3301 -507Q3365 -541 3446 -541Q3490 -541 3536 -527Q3581 -514 3620 -480Q3659 -447 3682 -386Q3705 -325 3705 -230H3271V-320H3553L3540 -296Q3536 -342 3522 -371Q3508 -399 3487 -412Q3467 -425 3441 -425Q3405 -425 3382 -404Q3360 -383 3349 -346Q3338 -310 3338 -264Q3338 -194 3363 -152Q3389 -110 3444 -110Q3478 -110 3504 -128Q3529 -146 3544 -184L3696 -148Q3678 -90 3638 -55Q3598 -19 3547 -3Q3496 13 3446 13Z"/></svg>Opening the preview</div>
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
