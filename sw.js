/* SmartQuestions – service worker: network first, cached app shell as offline fallback. */
const CACHE = 'sq-v4';
const SHELL = [
  './', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'assets/logo.svg',
  'js/i18n.js', 'js/ui.js', 'js/storage.js', 'js/gemini.js', 'js/demo.js', 'js/words.js',
  'js/views/setup.js', 'js/views/home.js', 'js/views/create.js', 'js/views/set.js',
  'js/views/modes.js', 'js/views/words.js', 'js/views/exam.js', 'js/views/pdf.js', 'js/views/settings.js', 'js/app.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('index.html')))
  );
});
