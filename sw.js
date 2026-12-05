const CACHE = 'appraisall-v24';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  /* cache: 'reload' skips the browser's 10-minute copy so a new version really is new */
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const html = req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (html) {
    /* the app page: latest version when there is signal (3 s limit), the saved copy when there isn't */
    e.respondWith(new Promise(resolve => {
      let done = false; const fallback = () => caches.match('./index.html').then(r => r || caches.match('./'));
      const t = setTimeout(() => { if (!done) { done = true; resolve(fallback()); } }, 3000);
      fetch(req, {cache: 'no-store'}).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
        if (!done) { done = true; clearTimeout(t); resolve(res); }
      }).catch(() => { if (!done) { done = true; clearTimeout(t); resolve(fallback()); } });
    }));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => {
    const net = fetch(req).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
