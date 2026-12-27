/* Offline support. `npm run stamp` writes the FILES and VERSION lines; do not edit them by hand. */
const VERSION = 'db3e541c80aa';
const FILES = ["./","css/print.css","css/style.css","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","index.html","js/answer.js","js/app.js","js/check.js","js/class.js","js/cloud.js","js/config.js","js/engine.js","js/home.js","js/i18n.js","js/live.js","js/merge.js","js/omr.js","js/pack.js","js/progress.js","js/report.js","js/scratch.js","js/sheet.js","js/solve.js","js/sound.js","js/studio.js","js/topics/arithmetic.js","js/topics/clock.js","js/topics/decimals.js","js/topics/errors.js","js/topics/fractions.js","js/topics/geometry.js","js/topics/logic.js","js/topics/money.js","js/topics/stories.js","js/topics/words.js","js/tutor.js","js/util.js","js/view.js","js/voice.js","js/words.js","manifest.webmanifest","privacy.html","samples/form-en.jpg","samples/form-tr.jpg","vendor/fonts/andika-latin-400-normal.woff2","vendor/fonts/andika-latin-700-normal.woff2","vendor/fonts/andika-latin-ext-400-normal.woff2","vendor/fonts/andika-latin-ext-700-normal.woff2","vendor/jsQR.js","vendor/qrcode.js"];
const CACHE = 'ck-' + VERSION;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ck-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const home = new URL('./', location).pathname; // only the app itself; privacy.html and pictures are pages of their own
  const key = url.pathname === home || url.pathname === home + 'index.html' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) c.put(key, res.clone()); // large files (opencv.js) are cached on first use
    return res;
  }));
});
