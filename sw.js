// שומר את קבצי המערכת בטלפון, כדי שהיא תיפתח מהר גם עם קליטה חלשה.
// הנתונים עצמם נשמרים בטלפון, במאגר נפרד.
const CACHE = 'stam-ktav-v22';
const SHELL = ['./', 'index.html', 'app.css?v=22', 'app.js?v=22', 'blueprint.js?v=22', 'config.js?v=22', 'custom.js?v=22', 'analyze.js?v=22', 'ref.js?v=22', 'compare.js?v=22', 'claude.js?v=22', 'question.js?v=22', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // קודם הרשת, ואם אין קליטה, מהזיכרון. שומרים רק תשובות תקינות, ודף הפתיחה נשמר בלי פרמטרים כדי שהזיכרון לא יתמלא
  const nav = e.request.mode === 'navigate';
  const key = nav ? new Request(new URL('./', location).href) : e.request;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return res;
  }).catch(() => caches.match(key).then(r => r || caches.match(e.request, { ignoreSearch: nav }))));
});
