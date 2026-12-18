// Notifications on this device: Web Push through the browser's own push service (no third party, no cost).
// The server decides what to send and when; this file only asks permission, subscribes and tells the server
// which device to reach. Nothing about upcoming notifications is ever known here.
import * as api from './api.js';

export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && isSecureContext;
const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const platform = () => ios() ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : /Mobi/.test(navigator.userAgent) ? 'other' : 'desktop';

// 'on' | 'ask' | 'denied' | 'install' (iPhone/iPad outside the Home Screen app) | 'unsupported'
export function state() {
  if (ios() && !standalone()) return 'install';
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'on';
  if (Notification.permission === 'denied') return 'denied';
  return 'ask';
}

let regP = null;
export function worker() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  if (!regP) regP = navigator.serviceWorker.register('sw.js', { scope: './' }).then(() => navigator.serviceWorker.ready).catch(e => { regP = null; throw e; });
  return regP;
}
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const sameKey = (a, b) => { if (!a) return false; const x = new Uint8Array(a); return x.length === b.length && x.every((v, i) => v === b[i]); };

// Subscribes (if needed) and registers this device with the account. Safe to call on every visit: it also
// picks up a subscription the browser rotated, and keeps the device marked as in use.
export async function register() {
  if (state() !== 'on') return false;
  const reg = await worker();
  const { key } = await api.engine({ action: 'push_key' });
  const k = fromB64u(key);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options?.applicationServerKey, k)) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  const j = sub.toJSON();
  await api.engine({ action: 'push_register', platform: platform(), sub: { endpoint: j.endpoint, keys: j.keys } });
  return true;
}

// Must run inside a tap: browsers only show the permission prompt for a user gesture.
export async function enable() {
  const s = state();
  if (s === 'ask') { const p = await Notification.requestPermission(); if (p !== 'granted') return state(); }
  else if (s !== 'on') return s;
  await register();
  return 'on';
}

// Sign-out: this device stops receiving the account's notifications.
export async function unregister() {
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return;
    try { await api.engine({ action: 'push_unregister', endpoint: sub.endpoint }); } catch { /* the server drops dead devices itself */ }
    await sub.unsubscribe();
  } catch (e) { console.warn(e); }
}
