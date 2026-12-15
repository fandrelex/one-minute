const CACHE_VERSION = '1.0.0';
const scope = self.registration.scope;
const prefix = `one-minute:${scope}:`;
const shellCache = prefix + CACHE_VERSION;
const shell = [
  'index.html', 'style.css', 'manifest.webmanifest',
  'assets/favicon.svg', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/icon-maskable-512.png', 'assets/apple-touch-icon.png', 'assets/social.png',
  'src/app.js', 'src/audio.js', 'src/charts.js', 'src/config.js', 'src/i18n.js', 'src/icons.js',
  'src/random.js', 'src/score.js', 'src/session.js', 'src/share.js', 'src/statistics.js',
  'src/storage.js', 'src/time.js', 'src/views.js', 'src/disciplines/index.js', 'src/disciplines/choices.js',
  'src/disciplines/reaction.js', 'src/disciplines/math.js', 'src/disciplines/find.js',
  'src/disciplines/memory.js', 'src/disciplines/logic.js',
].map(path => new URL(path, scope).href);
const resources = new Set(shell);
const indexUrl = shell[0];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(shellCache).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== shellCache)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const isEntry = request.mode === 'navigate' && (url.href === scope || url.href === indexUrl);
  const target = isEntry ? indexUrl : url.href;
  if (!resources.has(target)) return;
  event.respondWith(caches.open(shellCache).then(async cache =>
    (await cache.match(target)) ?? fetch(request)));
});
