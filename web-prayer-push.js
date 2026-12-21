(() => {
  'use strict';
  const base = 'https://www.gstatic.com/firebasejs/10.12.0/';
  const config = {
    apiKey: 'AIzaSyBrAE46NAujjWZz6kHGzFBlNGeEQTP48bQ',
    authDomain: 'zikrmate-a4546.firebaseapp.com',
    projectId: 'zikrmate-a4546',
    storageBucket: 'zikrmate-a4546.firebasestorage.app',
    messagingSenderId: '421414480361',
    appId: '1:421414480361:web:d67709cae28dc8303e4378',
    measurementId: 'G-V3F907GMMM',
  };
  const syncAge = 25 * 24 * 60 * 60 * 1000;
  let contextPromise;
  let syncPromise;
  let timer;
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function status(ok, message) {
    const result = { ok, message };
    window.dispatchEvent(new CustomEvent('zikr:webpush-status', { detail: result }));
    return result;
  }
  async function context() {
    if (!contextPromise) contextPromise = (async () => {
      const [appSdk, authSdk, messagingSdk, functionSdk] = await Promise.all([
        import(base + 'firebase-app.js'),
        import(base + 'firebase-auth.js'),
        import(base + 'firebase-messaging.js'),
        import(base + 'firebase-functions.js'),
      ]);
      const app = appSdk.getApps().find(item => item.name === 'web-prayer-alerts') ||
        appSdk.initializeApp(config, 'web-prayer-alerts');
      const auth = authSdk.getAuth(app);
      await auth.authStateReady();
      if (!auth.currentUser) await authSdk.signInAnonymously(auth);
      const functions = functionSdk.getFunctions(app, 'asia-south1');
      return { auth, app, messagingSdk, functionSdk, functions };
    })().catch(error => { contextPromise = null; throw error; });
    return contextPromise;
  }
  async function sync() {
    if (localStorage.getItem('zikrmateBackgroundAlertsEnabled') !== 'true')
      return status(false, 'Turn on background alerts to schedule prayer notifications.');
    if (syncPromise) return syncPromise;
    syncPromise = (async () => {
      if (!('Notification' in window) || Notification.permission !== 'granted')
        return status(false, 'Allow browser notifications to schedule prayer alerts.');
      if (!('serviceWorker' in navigator) || !window.isSecureContext)
        return status(false, 'Background alerts need a supported secure browser.');
      const schedule = read('zikrmateReminderSchedule', null);
      if (!schedule?.name || !schedule?.times)
        return status(false, 'Choose a masjid first to schedule prayer alerts.');
      const preferences = window.ZikrPreferences?.notifications() || {};
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const signature = JSON.stringify({ schedule, preferences, timeZone });
      const previousSignature = localStorage.getItem('zikrmateWebPushSignature');
      const previousSync = Number(localStorage.getItem('zikrmateWebPushSyncedAt')) || 0;
      if (previousSignature === signature && Date.now() - previousSync < syncAge)
        return status(true, 'Background prayer alerts are scheduled.');
      const ctx = await context();
      if (!(await ctx.messagingSdk.isSupported()))
        return status(false, 'This browser does not support background push alerts.');
      const registration = await navigator.serviceWorker.register('site-notifications-sw.js');
      const messaging = ctx.messagingSdk.getMessaging(ctx.app);
      const token = await ctx.messagingSdk.getToken(messaging, { serviceWorkerRegistration: registration });
      const register = ctx.functionSdk.httpsCallable(ctx.functions, 'registerWebPrayerPush');
      const result = await register({ token, schedule, preferences, timeZone });
      if (!result.data?.scheduled) return status(false, 'No prayer alerts are enabled for this masjid.');
      localStorage.setItem('zikrmateWebPushSignature', signature);
      localStorage.setItem('zikrmateWebPushSyncedAt', String(Date.now()));
      return status(true, 'Background prayer alerts are scheduled for the next 35 days.');
    })().catch(error => status(false, error?.message || 'Background alerts could not be scheduled.'))
      .finally(() => { syncPromise = null; });
    return syncPromise;
  }
  async function enable() {
    localStorage.setItem('zikrmateBackgroundAlertsEnabled', 'true');
    return sync();
  }
  async function disable() {
    try {
      const ctx = await context();
      const remove = ctx.functionSdk.httpsCallable(ctx.functions, 'removeWebPrayerPush');
      await remove({});
      localStorage.setItem('zikrmateBackgroundAlertsEnabled', 'false');
      const registration = await navigator.serviceWorker.register('site-notifications-sw.js');
      const messaging = ctx.messagingSdk.getMessaging(ctx.app);
      await ctx.messagingSdk.deleteToken(messaging).catch(() => false);
      localStorage.removeItem('zikrmateWebPushSignature');
      localStorage.removeItem('zikrmateWebPushSyncedAt');
      localStorage.removeItem('zikrmateBackgroundAlertsEnabled');
      return status(true, 'Background prayer alerts are off.');
    } catch (error) {
      return status(false, error?.message || 'Could not disable background alerts.');
    }
  }
  function queueSync() {
    clearTimeout(timer);
    timer = setTimeout(() => sync(), 600);
  }
  window.ZikrWebPush = { sync, enable, disable };
  window.dispatchEvent(new Event('zikr:webpush-ready'));
  window.addEventListener('zikr:preferences', queueSync);
  window.addEventListener('storage', event => {
    if (event.key === 'zikrmateReminderSchedule' || event.key === 'zikrmateWebNotifSettings') queueSync();
  });
  if ('Notification' in window && Notification.permission === 'granted' && localStorage.getItem('zikrmateBackgroundAlertsEnabled') === 'true') queueSync();
})();
