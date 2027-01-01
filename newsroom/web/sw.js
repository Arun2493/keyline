// Opens Keyline without internet. With internet every file comes from the site, always the newest one, and this only keeps a copy of it.
// The news and the words of the reader's language lie in the storage of the app itself, so here are only the files of the app.
const BOX = 'keyline-app-1', FILES = ['./', 'start.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon.png', ...['400Regular', '500Medium', '600SemiBold', '700Bold', '800ExtraBold'].map((w) => `fonts/SchibstedGrotesk_${w}.woff2`), 'fonts/Newsreader_400Regular.woff2', 'fonts/Newsreader_500Medium.woff2'];
const home = new URL('./', self.location.href), mine = new Set(FILES.map((f) => new URL(f, home).href));
/** When the internet last let us wait in vain. */
let slow = 0;
/** The page stands under several addresses, for a shared story for example. It is one file. */
const nameOf = (request) => { const u = new URL(request.url); u.search = ''; u.hash = ''; return request.mode === 'navigate' || u.href === new URL('index.html', home).href ? home.href : u.href; };

self.addEventListener('install', (e) => e.waitUntil(caches.open(BOX).then((box) => Promise.all(FILES.map((f) => fetch(f, { cache: 'no-cache' }).then((r) => (r.ok ? box.put(new URL(f, home).href, r) : undefined)).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((x) => x.startsWith('keyline-app-') && x !== BOX).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const name = e.request.method === 'GET' && e.request.url.startsWith(home.origin) ? nameOf(e.request) : '';
  if (!mine.has(name)) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), kept = await box.match(name);
    let saved;
    const fresh = fetch(e.request).then((r) => { if (r.ok && r.type === 'basic') saved = box.put(name, r.clone()).catch(() => {}); return r; });
    e.waitUntil(fresh.then(() => saved).catch(() => {}));
    if (!kept) return fresh;
    // On a train the connection is there and nothing comes. Then the last copy opens after four seconds, its other files at once, and the new ones are there the next time.
    fresh.catch(() => {});
    return Promise.race([fresh.then((r) => { slow = 0; return r.ok ? r : kept; }).catch(() => kept), new Promise((ok) => setTimeout(() => { slow = Date.now(); ok(kept); }, Date.now() - slow < 60000 ? 200 : 4000))]);
  })());
});
