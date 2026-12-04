const CACHE = 'lrs-course';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const scope = self.registration.scope;
  const prefix = new URL('lrs-course/', scope).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(prefix)) return;

  e.respondWith((async () => {
    const rel = decodeURIComponent(url.pathname.slice(prefix.length)).toLowerCase();
    const cache = await caches.open(CACHE);
    const hit = await cache.match(new URL('lrs-course/__file/' + encodeURIComponent(rel), scope).href);
    if (!hit) return new Response('Not found: ' + rel, { status: 404 });

    // Partial requests, needed for seeking in audio and video
    const range = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || '');
    if (!range) return hit;
    const blob = await hit.blob();
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
    return new Response(blob.slice(start, end + 1), {
      status: 206,
      headers: {
        'Content-Type': hit.headers.get('Content-Type'),
        'Content-Range': `bytes ${start}-${end}/${blob.size}`,
        'Accept-Ranges': 'bytes'
      }
    });
  })());
});
