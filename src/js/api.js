// The app's only link to the server: Supabase Auth (accounts), the database (your profile and birth data,
// protected by row-level security) and the `engine` function, which writes every reading on the server.
// Only the public project address and publishable key live here; both are meant to be public.
export const API_CONFIG = {
  url: 'https://xpbrwkchvbenwryoqcnz.supabase.co',
  key: 'sb_publishable_4jhVUP88JCuXIyiOYXh24g_Pu-PYr45',
  // Cloudflare Turnstile site key (public). Empty = bot check off. Must match Supabase Auth's captcha setting.
  turnstile: ''
};

const SKEY = 'astorlogy-session';
export class ApiError extends Error {
  constructor(status, code, message) { super(message || code || `HTTP ${status}`); this.status = status; this.code = code || ''; }
}

let sess = null;
try { sess = JSON.parse(localStorage.getItem(SKEY)); } catch { sess = null; }
// Another tab renewed or ended the session: use its copy, so two tabs never spend the same refresh token.
addEventListener('storage', e => { if (e.key === SKEY) { try { sess = JSON.parse(e.newValue); } catch { sess = null; } } });
function store(s) {
  sess = s;
  try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch { }
}
function fromToken(r) {
  return {
    access_token: r.access_token, refresh_token: r.refresh_token,
    expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600),
    user: r.user ? { id: r.user.id, email: r.user.email, verified: !!r.user.email_confirmed_at } : sess?.user || null
  };
}
export const session = () => sess;
export const signedIn = () => !!sess?.access_token;

async function call(path, { method = 'POST', body, token, headers = {} } = {}) {
  let res;
  try {
    res = await fetch(API_CONFIG.url + path, {
      method,
      headers: { apikey: API_CONFIG.key, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch { throw new ApiError(0, 'network', 'network'); }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const code = data?.error_code || data?.code || data?.error || '';
    throw new ApiError(res.status, String(code), data?.msg || data?.message || data?.error_description || '');
  }
  return data;
}

// Where links in account emails come back to: this page, whatever address it is served from.
export const returnUrl = () => location.origin + location.pathname;

// ---------- Accounts ----------
// Bot check: a one-time token from the Turnstile widget, sent with sign-up, sign-in and reset requests.
const captcha = token => token ? { gotrue_meta_security: { captcha_token: token } } : {};
// `extra` goes into the account's sign-up metadata: an invitation link's token travels this way, so it survives
// confirming the email on another device (the database keeps only its hash and removes the token).
export async function signUp(email, password, locale, bot, extra = {}) {
  const r = await call(`/auth/v1/signup?redirect_to=${encodeURIComponent(returnUrl())}`, { body: { email, password, data: { locale, ...extra }, ...captcha(bot) } });
  // With email confirmation on (required), no session comes back until the address is verified.
  if (r?.access_token) store(fromToken(r));
  return { needsVerification: !r?.access_token };
}
export async function signIn(email, password, bot) {
  store(fromToken(await call('/auth/v1/token?grant_type=password', { body: { email, password, ...captcha(bot) } })));
}
export const resendVerification = (email, bot) => call(`/auth/v1/resend?redirect_to=${encodeURIComponent(returnUrl())}`, { body: { type: 'signup', email, ...captcha(bot) } });
export const requestReset = (email, bot) => call(`/auth/v1/recover?redirect_to=${encodeURIComponent(returnUrl())}`, { body: { email, ...captcha(bot) } });

// Loads Cloudflare Turnstile only when a site key is configured, and only on account screens.
let tsLib = null;
export function botCheck(box, lang) {
  if (!API_CONFIG.turnstile || !box) return null;
  if (!tsLib) tsLib = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => ok(window.turnstile); s.onerror = () => { tsLib = null; no(new Error('turnstile')); };
    document.head.appendChild(s);
  });
  let id = null, token = '', waiters = [];
  tsLib.then(ts => {
    id = ts.render(box, {
      sitekey: API_CONFIG.turnstile, language: lang === 'es' ? 'es' : 'en', appearance: 'interaction-only', theme: 'light',
      callback: t => { token = t; waiters.splice(0).forEach(f => f(t)); },
      'expired-callback': () => { token = ''; }
    });
  }).catch(() => { });
  return {
    // A fresh token (each one works once). Waits up to 20 s for the check to finish.
    get: () => token ? Promise.resolve(token) : new Promise((ok, no) => { waiters.push(ok); setTimeout(() => no(new ApiError(0, 'captcha_failed')), 20e3); }),
    reset: () => { token = ''; if (id != null) window.turnstile?.reset(id); }
  };
}
export async function setPassword(password) {
  await call('/auth/v1/user', { method: 'PUT', body: { password }, token: await token() });
}
export async function signOut() {
  const t = sess?.access_token;
  store(null);
  if (t) { try { await call('/auth/v1/logout?scope=local', { token: t }); } catch { } }
}
// Forget the session without calling the server (e.g. after the account was deleted).
export const dropSession = () => store(null);

// A link from an account email lands here with the session (or an error) in the address fragment.
// Returns { type } ('signup', 'recovery', 'email_change', ...) or { error }, or null; always cleans the address.
export function takeRedirect() {
  const h = location.hash.slice(1);
  if (!/(^|&)(access_token|error)=/.test(h)) return null;
  const q = new URLSearchParams(h);
  history.replaceState(null, '', location.pathname + location.search);
  if (q.get('error')) return { error: q.get('error_code') || q.get('error') };
  store(fromToken({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_at: +q.get('expires_at') || 0, expires_in: +q.get('expires_in') || 3600 }));
  return { type: q.get('type') || 'signup' };
}

// A valid access token, refreshed shortly before it expires. One refresh at a time.
let refreshing = null;
export async function token() {
  if (!sess) throw new ApiError(401, 'signed_out');
  if (sess.expires_at - 60 > Date.now() / 1000) return sess.access_token;
  if (!refreshing) refreshing = call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: sess.refresh_token } })
    .then(r => { store(fromToken(r)); return sess.access_token; })
    .catch(e => { if (e.status >= 400 && e.status < 500) store(null); throw e; })
    .finally(() => { refreshing = null; });
  return refreshing;
}
// Keep the session fresh while the app is open and whenever it comes back to the foreground, so people stay
// signed in across restarts. A network failure never signs anyone out; only a refused refresh token does.
export function keepAlive() {
  const tick = () => { if (sess && !document.hidden && sess.expires_at - 300 < Date.now() / 1000) token().catch(() => { }); };
  addEventListener('visibilitychange', tick);
  addEventListener('online', tick);
  setInterval(tick, 60e3);
  tick();
}
export async function loadUser() {
  const u = await call('/auth/v1/user', { method: 'GET', token: await token() });
  store({ ...sess, user: { id: u.id, email: u.email, verified: !!u.email_confirmed_at } });
  return sess.user;
}

// ---------- Your data (row-level security: only your own rows exist for you) ----------
export async function rest(path, { method = 'GET', body, prefer } = {}) {
  return call(`/rest/v1/${path}`, { method, body, token: await token(), headers: prefer ? { Prefer: prefer } : {} });
}
export const rpc = async (fn, args = {}) => rest(`rpc/${fn}`, { method: 'POST', body: args });

// ---------- Readings (written on the server) ----------
export async function engine(body) {
  return call('/functions/v1/engine', { body, token: await token() });
}

// ---------- Profile pictures (private bucket; one file per person) ----------
const avatarPath = uid => `${uid}/avatar`;
export async function uploadAvatar(uid, blob) {
  let r;
  try {
    r = await fetch(`${API_CONFIG.url}/storage/v1/object/avatars/${avatarPath(uid)}`, {
      method: 'POST', body: blob,
      headers: { apikey: API_CONFIG.key, Authorization: `Bearer ${await token()}`, 'Content-Type': blob.type, 'x-upsert': 'true', 'Cache-Control': 'no-cache' }
    });
  } catch { throw new ApiError(0, 'network'); }
  if (!r.ok) { let d = {}; try { d = await r.json(); } catch { } throw new ApiError(r.status, d.error || d.statusCode || 'upload', d.message); }
  return avatarPath(uid);
}
export async function avatarUrl(uid) {
  const r = await call(`/storage/v1/object/sign/avatars/${avatarPath(uid)}`, { body: { expiresIn: 3600 }, token: await token() });
  return `${API_CONFIG.url}/storage/v1${r.signedURL || r.signedUrl}`;
}
export async function removeAvatar(uid) {
  try { await call(`/storage/v1/object/avatars/${avatarPath(uid)}`, { method: 'DELETE', token: await token() }); }
  catch (e) { if (e.status !== 404 && e.status !== 400) throw e; }
}
