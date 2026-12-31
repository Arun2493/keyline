// Takes the blue start page away as soon as the app is there. It has a file of its own, so that the page itself holds no code and can refuse all of it.
new MutationObserver((_, o) => { if (document.getElementById('root').childElementCount) { document.getElementById('wait').remove(); o.disconnect(); } }).observe(document.getElementById('root'), { childList: true });
