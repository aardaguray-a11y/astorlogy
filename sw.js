// Service worker: receives moments pushed by the server and shows them, even when the app is closed.
// It holds no account token. Each notification carries its own one-time receipt code, used to confirm it was
// shown or opened; a rotated subscription is handed over with the old one's own secret.
const PUSH = 'https://xpbrwkchvbenwryoqcnz.supabase.co/functions/v1/push';
const post = body => fetch(PUSH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let m = null;
  try { m = e.data && e.data.json(); } catch { m = null; }
  if (!m || !m.title || !m.id) return;
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.title, {
      body: m.body || '', tag: 'moment-' + m.id, lang: m.lang === 'es' ? 'es-ES' : 'en',
      icon: 'assets/img/icon-192.png', badge: 'assets/img/badge-96.png', data: { id: m.id, ack: m.ack }
    }),
    m.ack ? post({ action: 'ack', t: m.ack, k: 'shown' }) : null
  ]));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const { ack } = e.notification.data || {};
  // A notification is complete in itself: tapping it opens Today (no separate notification page).
  const url = new URL('./#today', self.registration.scope).href;
  e.waitUntil((async () => {
    if (ack) post({ action: 'ack', t: ack, k: 'click' });
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const here = wins.find(w => w.url.startsWith(self.registration.scope));
    if (here) { await here.focus(); return here.navigate(url).catch(() => here.postMessage({ today: true })); }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    const old = e.oldSubscription;
    if (!old) return;
    const sub = e.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: old.options.applicationServerKey });
    const auth = old.getKey && old.getKey('auth');
    if (!auth) return;
    const b = btoa(String.fromCharCode(...new Uint8Array(auth))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    await post({ action: 'renew', old_endpoint: old.endpoint, old_auth: b, sub: sub.toJSON() });
  })());
});
