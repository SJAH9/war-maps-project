'use strict';
const prefix = 'war-rooms-selector-';
const cacheKey = prefix + 'v1';
const base = new URL('./', self.location.href);
const shell = new URL('./', base).href;
const assets = new Map([
  './',
  './install.js',
  './manifest.webmanifest',
  './ivm-180.png',
  './ivm-192.png',
  './ivm-512.png',
  '../vision/study.css',
  '../vision/theme.css',
  '../vision/theme.js',
  '../vision/war-rooms.css',
  '../vision/war-rooms.js'
].map(path => {
  const url = new URL(path, base);
  return [url.pathname, url.href];
}));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheKey).then(cache => cache.addAll(assets.values())));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheKey) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== base.origin) return;
  const isLauncher = request.mode === 'navigate' &&
    (url.pathname === base.pathname || url.pathname === new URL('index.html', base).pathname);
  const key = isLauncher ? shell : assets.get(url.pathname);
  if (!key || (request.mode === 'navigate' && !isLauncher)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheKey);
    try {
      const response = await fetch(request);
      if (response.ok) {
        try {
          await cache.put(key, response.clone());
        } catch {
          // The live app is usable when the browser cannot store its shell.
        }
      }
      return response;
    } catch {
      return await cache.match(key) || Response.error();
    }
  })());
});
