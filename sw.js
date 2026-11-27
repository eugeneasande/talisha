/* Talisha service worker
 * - App pages: network-first (3s), cached copy when offline, branded offline page as last resort
 * - Static files + CDN libraries: stale-while-revalidate (fast, self-updating)
 * - Apps Script / ASAX / IP APIs: NEVER cached (receipts, sessions and logins stay live and private)
 * - If an API call fails because the phone is offline, the app gets a clean JSON error instead of a crash
 * Bump VERSION whenever you deploy new files so every device refreshes.
 */
const VERSION = '2026.11.27-1';
const P = 'talisha-';
const PAGES = P + 'pages-' + VERSION, STATIC = P + 'static-' + VERSION, CDN = P + 'cdn-v1';
const KEEP = [PAGES, STATIC, CDN];
const NAV_TIMEOUT = 3000;
const FRIENDLY_OFFLINE_API = true;

const PAGE_SOURCES = { '/index': ['/index.html', '/index', '/'], '/receipt': ['/receipt.html', '/receipt'] };
const STATIC_FILES = ['/offline.html', '/manifest.json', '/styles/index.css', '/styles/styles.css', '/scripts/index.js', '/scripts/script.js', '/scripts/pwa.js',
  '/images/tdlogo.png', '/images/tdlogo.ico', '/images/icon-192.png', '/images/icon-512.png'];
const CDN_FILES = [
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap',
  'https://unpkg.com/html5-qrcode',
  'https://html2canvas.hertzen.com/dist/html2canvas.min.js',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];
const CDN_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'cdn.tailwindcss.com', 'html2canvas.hertzen.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const BIG_CACHE_FIRST = ['tessdata.projectnaptha.com'];                         // OCR language data: large, never changes
const API_HOSTS = ['script.google.com', 'script.googleusercontent.com'];       // backend: never cached
const MAX_CDN = 90, MAX_STATIC = 60;

const canon = p => { p = p.replace(/\/+$/, '') || '/'; if (p === '/' || p === '/index.html') return '/index'; return p.replace(/\.html$/, ''); };
const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
async function clean(res) { return res.redirected ? new Response(await res.blob(), { status: 200, statusText: 'OK', headers: res.headers }) : res; } // navigations reject redirected responses
async function trim(name, max) { const c = await caches.open(name), k = await c.keys(); for (let i = 0; i < k.length - max; i++) await c.delete(k[i]); }

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const pages = await caches.open(PAGES), stat = await caches.open(STATIC), cdn = await caches.open(CDN);
    await Promise.allSettled([
      ...Object.keys(PAGE_SOURCES).map(async key => {
        for (const u of PAGE_SOURCES[key]) { try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) { await pages.put(key, await clean(r)); return; } } catch (x) {} }
      }),
      ...STATIC_FILES.map(u => stat.add(new Request(u, { cache: 'reload' }))),
      ...CDN_FILES.map(async u => { try { await cdn.add(new Request(u, { mode: 'cors' })); } catch (x) { try { await cdn.add(new Request(u, { mode: 'no-cors' })); } catch (y) {} } })
    ]);
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(P) && !KEEP.includes(k)) await caches.delete(k);
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'GET_VERSION' && e.source) e.source.postMessage({ type: 'VERSION', version: VERSION });
  if (e.data === 'CLEAR_CACHES') e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(P)).map(x => caches.delete(x)))));
});

async function navigate(e) {
  const url = new URL(e.request.url), key = canon(url.pathname), pages = await caches.open(PAGES);
  const net = (async () => { const pre = await e.preloadResponse; return pre || fetch(e.request); })();
  const refresh = net.then(async r => { if (r && r.ok && r.type !== 'opaqueredirect') await pages.put(key, (await clean(r.clone()))); return r; });
  try {
    const res = await Promise.race([refresh, timeout(NAV_TIMEOUT)]);
    if (res.ok || res.status < 500) return await clean(res);
  } catch (err) { e.waitUntil(refresh.catch(() => {})); }       // slow or offline: serve cache now, keep updating in background
  return (await pages.match(key)) || (await pages.match('/index')) || (await caches.match('/offline.html')) || Response.error();
}

async function swr(req, cacheName, max) {
  const c = await caches.open(cacheName), hit = await c.match(req, { ignoreVary: true });
  const upd = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { c.put(req, r.clone()).then(() => trim(cacheName, max)); } return r; }).catch(() => null);
  return hit || (await upd) || Response.error();
}
async function cacheFirst(req, cacheName, max) {
  const c = await caches.open(cacheName), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) { c.put(req, r.clone()).then(() => trim(cacheName, max)); } return r;
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') {
    if (FRIENDLY_OFFLINE_API && API_HOSTS.includes(url.hostname)) {
      e.respondWith(fetch(req).catch(() => new Response(JSON.stringify({ success: false, status: 'error', offline: true, message: 'You are offline. Reconnect and try again.' }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    }
    return;
  }
  if (API_HOSTS.includes(url.hostname)) return;                                   // live data: straight to network
  if (req.mode === 'navigate' && url.origin === location.origin) return e.respondWith(navigate(e));
  if (url.origin === location.origin) {
    if (url.pathname === '/sw.js') return;
    return e.respondWith(swr(req, STATIC, MAX_STATIC));
  }
  if (CDN_HOSTS.includes(url.hostname) || /(^|\.)jsdelivr\.net$/.test(url.hostname)) return e.respondWith(swr(req, CDN, MAX_CDN));
  if (BIG_CACHE_FIRST.includes(url.hostname)) return e.respondWith(cacheFirst(req, CDN, MAX_CDN));
});

/* notifications (works with registration.showNotification and future Web Push) */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Talisha', { body: d.body || '', icon: '/images/icon-192.png', badge: '/images/icon-96.png', tag: d.tag || 'talisha', data: { url: d.url || '/receipt.html' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/receipt.html';
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if ('focus' in c) { await c.focus(); if ('navigate' in c && !c.url.includes(target)) try { await c.navigate(target); } catch (x) {} return; }
    await clients.openWindow(target);
  })());
});
