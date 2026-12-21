importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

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
