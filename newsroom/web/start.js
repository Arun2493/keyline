// Runs before the app. It has a file of its own, so that the page itself holds no code and can refuse all of it.
let own = true;
try { own = window.top.location.origin === window.location.origin; } catch { own = false; }
if (own) {
  // Who was here before needs the whole edition. Who reads in another language also needs its words, and on the first visit only those of the first stories.
  // All of it comes at the same time as the app.
  try {
    const early = (file) => { const k = document.createElement('link'); k.rel = 'preload'; k.as = 'fetch'; k.crossOrigin = 'anonymous'; k.href = `../${file}`; document.head.append(k); };
    const l = localStorage.getItem('keyline-lang') || navigator.languages.map((x) => x.slice(0, 2).toLowerCase()).find((x) => /^(en|zh|hi|es|ar|fr|bn|pt|ru|id|de|ja|te|ta|ml)$/.test(x));
    const back = !!localStorage.getItem('keyline-news#');
    if (back) early('edition.json');
    if (l && l !== 'en' && /^[a-z]{2}$/.test(l)) early(`lang/${l}${back ? '' : '-start'}.json`);
  } catch { /* A browser without storage: then they come a little later. */ }
  // Without internet the app opens all the same.
  if (window.isSecureContext && 'serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).catch(() => {}));
  // Windows has no flags and writes two letters there. So the flags come from a file of their own, and only they do.
  if (/Windows/.test(navigator.userAgent) && 'FontFace' in window) for (const name of ['SchibstedGrotesk_400Regular', 'SchibstedGrotesk_500Medium', 'SchibstedGrotesk_600SemiBold', 'SchibstedGrotesk_700Bold', 'SchibstedGrotesk_800ExtraBold', 'Newsreader_400Regular', 'Newsreader_500Medium', '-apple-system']) try {
    document.fonts.add(new FontFace(name, 'url(fonts/TwemojiCountryFlags.woff2)', { unicodeRange: 'U+1F1E6-1F1FF, U+1F3F4, U+E0062-E0063, U+E0065, U+E0067, U+E006C, U+E006E, U+E0073-E0074, U+E0077, U+E007F' }));
  } catch { /* Then the letters stay. */ }
  // Takes the blue start page away as soon as the app is there.
  new MutationObserver((_, o) => { if (document.getElementById('root').childElementCount) { document.getElementById('wait').remove(); o.disconnect(); } }).observe(document.getElementById('root'), { childList: true });
} else {
  // Another website shows Keyline inside its own page, where it could lay things over it. There is only a way to the real one then.
  const link = document.createElement('a');
  link.href = window.location.href; link.target = '_top'; link.textContent = 'Open Keyline';
  link.style.cssText = 'display:grid;place-content:center;height:100vh;background:#1B3BD6;color:#fff;font:700 20px system-ui,sans-serif';
  document.body.replaceChildren(link);
}
