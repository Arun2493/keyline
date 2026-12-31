// Runs before the app. It has a file of its own, so that the page itself holds no code and can refuse all of it.
let own = true;
try { own = window.top.location.origin === window.location.origin; } catch { own = false; }
if (own) {
  // Takes the blue start page away as soon as the app is there.
  new MutationObserver((_, o) => { if (document.getElementById('root').childElementCount) { document.getElementById('wait').remove(); o.disconnect(); } }).observe(document.getElementById('root'), { childList: true });
} else {
  // Another website shows Keyline inside its own page, where it could lay things over it. There is only a way to the real one then.
  const link = document.createElement('a');
  link.href = window.location.href; link.target = '_top'; link.textContent = 'Open Keyline';
  link.style.cssText = 'display:grid;place-content:center;height:100vh;background:#1B3BD6;color:#fff;font:700 20px system-ui,sans-serif';
  document.body.replaceChildren(link);
}
