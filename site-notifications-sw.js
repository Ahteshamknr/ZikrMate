importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

const SHELL_CACHE = 'zikrmate-shell-v2';
const SHELL_URLS = [
  '/',
  '/index.html',
  '/quran.html',
  '/tasbih.html',
  '/ramadan.html',
  '/masjid-timings.html',
  '/duas.html',
  '/site.webmanifest',
  '/site-navigation.css',
  '/site-navigation.js',
  '/site-polish.css',
  '/home-dashboard.css',
  '/home-dashboard.js',
  '/prayer-card.css',
  '/prayer-card.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL_CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(m => m || caches.match('/index.html')))
    );
  } else {
    event.respondWith(
      caches.match(req).then(cached => {
        const net = fetch(req)
          .then(res => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(SHELL_CACHE).then(c => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || net;
      })
    );
  }
});

firebase.initializeApp({
  apiKey: 'AIzaSyBrAE46NAujjWZz6kHGzFBlNGeEQTP48bQ',
  authDomain: 'zikrmate-a4546.firebaseapp.com',
  projectId: 'zikrmate-a4546',
  storageBucket: 'zikrmate-a4546.firebasestorage.app',
  messagingSenderId: '421414480361',
  appId: '1:421414480361:web:d67709cae28dc8303e4378',
  measurementId: 'G-V3F907GMMM',
});

firebase.messaging();

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const data = event.notification.data || {};
  const fcm = data.FCM_MSG?.notification || {};
  let target = data.url || fcm.click_action || 'index.html';
  try {
    const url = new URL(target, self.location.origin);
    if (url.origin !== self.location.origin) target = 'index.html';
    else target = url.href;
  } catch { target = 'index.html'; }
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => client.url.startsWith(self.location.origin));
    if (existing) {
      if (existing.navigate) await existing.navigate(target).catch(() => {});
      return existing.focus();
    }
    return self.clients.openWindow(target);
  })());
});
