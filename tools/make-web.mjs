// Makes the web version of the app for newsroom/web. The newsroom puts it online at /app, next to the edition.
// People can open it in any browser and add it to their home screen.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
const from = 'dist-web', to = 'newsroom/web';
const start = readFileSync(join(to, 'start.js'), 'utf8');
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', from], { stdio: 'inherit', env: { ...process.env, EXPO_PUBLIC_EDITION_URL: '../edition.json', CI: '1' } });
rmSync(to, { recursive: true, force: true });
mkdirSync(join(to, 'fonts'), { recursive: true });
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
let code = readFileSync(walk(join(from, '_expo')).find((f) => f.endsWith('.js')), 'utf8');
for (const f of walk(join(from, 'assets')).filter((x) => x.endsWith('.ttf'))) {
  // For browsers there is a version with the Latin letters only, packed, at a third of the size. Made with: pyftsubset --flavor=woff2
  const name = basename(f).replace(/\.[0-9a-f]{32}\.ttf$/, ''), small = join('tools/web-fonts', `${name}.woff2`), short = `${name}.${existsSync(small) ? 'woff2' : 'ttf'}`;
  cpSync(existsSync(small) ? small : f, join(to, 'fonts', short));
  code = code.split('/' + f.slice(from.length + 1)).join(`./fonts/${short}`);
}
if (/"\/assets\//.test(code)) throw new Error('A file is missing from the web version');
writeFileSync(join(to, 'app.js'), code);
writeFileSync(join(to, 'start.js'), start);
cpSync('src/data/places.json', join(to, 'places.json'));
for (const n of ['icon-192.png', 'icon-512.png', 'icon.png']) cpSync(join('store/web', n), join(to, n));
const preview = readFileSync('tools/make-preview.mjs', 'utf8');
// Another app has another mark here. By it a page that is still open sees that there is a newer one.
const mark8 = createHash('sha256').update(readFileSync(join(to, 'app.js'))).digest('hex').slice(0, 8);
// The logo and the name below it
const mark = /<svg viewBox="0 0 1024 1024" width="116"[\s\S]*?<\/svg>(?:<svg [\s\S]*?<\/svg>)?/.exec(preview)[0];
const css = /<style>([\s\S]*?)<\/style>/.exec(preview)[1];
writeFileSync(join(to, 'manifest.webmanifest'), JSON.stringify({ name: 'Keyline', short_name: 'Keyline', description: 'World news in plain words, with the key line highlighted.', start_url: './', scope: './', display: 'standalone', background_color: '#1B3BD6', theme_color: '#1B3BD6', icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }));
writeFileSync(join(to, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- Only the app's own files may run here. Code that somebody hides in a headline, a link or a picture is refused by the browser. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' https: data: blob:; media-src 'self' https: blob:; connect-src 'self' https:; frame-src https://www.tradingview-widget.com; manifest-src 'self'; base-uri 'none'; form-action 'none'">
<title>Keyline</title>
<meta name="description" content="World news in plain words, with the key line highlighted. Updated all through the day.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#17181C" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Keyline">
${['400Regular', '500Medium', '600SemiBold', '700Bold', '800ExtraBold'].map((w) => `<link rel="preload" href="fonts/SchibstedGrotesk_${w}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<!-- The first stories come at the same time as the app, and not after it. -->
<link rel="preload" href="../start.json" as="fetch" crossorigin>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon-192.png">
<style>${css}</style>
</head>
<body>
<div id="wait">${mark}Getting the news</div>
<noscript>Keyline needs JavaScript.</noscript>
<div id="root"></div>
<script src="./start.js" defer></script>
<script src="./app.js?v=${mark8}" defer></script>
</body>
</html>
`);
if (existsSync(from)) rmSync(from, { recursive: true, force: true });
console.log('Web version in', to, walk(to).length, 'files,', Math.round(walk(to).reduce((n, f) => n + readFileSync(f).length, 0) / 1024), 'KB');
