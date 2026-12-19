import { natalChart, positions, moonPhase, constellationOf, PLANETS, signOf, norm } from './astro.js';
import { UI, NAMES, GLYPH, SIGN_GLYPH, fmtDeg } from './i18n.js';
import { ACC, errKey } from './i18n-account.js';
import { fmtOffset } from './tzdb.js';
import { placeFieldHTML, wirePlaceField, readPlaceField } from './placefield.js';
import { drawWheel, highlight } from './wheel.js';
import { drawOrrery } from './sky.js';
import { globe, mountGlobes, CREDITS } from './globe.js';
import { dialSVG, turnDial, rotFor, attachDial } from './dial.js';
import { ART, lens, artFor, artTitle } from './art.js';
import { cardHTML, cardLink, readCardLink, renderCard, canCopyImage, canShareFile, inAppBrowser, download } from './share.js';
import * as api from './api.js';
import { AVATAR_KEYS, randomArt, avatarHTML, cleanImage } from './avatar.js';
import { FR } from './i18n-friends.js';
import * as push from './push.js';
import { LIFE, LIFE_KEYS, lifeEntry, lifeHTML, lifeReportHTML } from './life.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VS = '\uFE0E';
const KEY = 'astorlogy-v1';
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Local state. Birth details typed before registration stay here (S.draft) and reach the server only after
// the email is verified. S.profile mirrors the birth data saved on the server, for drawing the chart.
let S = load() || {
  lang: (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en',
  draft: null, profile: null, houseSystem: 'placidus', notif: 'all', partners: [], pi: 0
};
if (S.notif !== 'all' && S.notif !== 'off') S.notif = 'off'; // notifications are on or off ("Morning only" is gone)
let V = { tab: 'today', softer: false, sel: null, chartList: 'planets', compSel: null, adding: false, auth: S.email ? 'in' : 'up', synced: false };
let chart = null;
// Readings from the server, kept for this visit.
const C = { today: null, chart: null, compat: new Map(), friend: new Map(), life: null, report: new Map() };
const clearReadings = () => { C.today = null; C.chart = null; C.compat.clear(); C.friend.clear(); C.life = null; C.report.clear(); };
// Friends and requests (server), kept for this visit. pics: signed addresses of friends' uploaded pictures.
const FD = { list: null, invites: null, blocks: null, pics: new Map() };
const clearFriends = () => { FD.list = null; FD.invites = null; FD.blocks = null; };

function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }
const t = () => UI[S.lang];
const N = () => NAMES[S.lang];
const A = () => ACC[S.lang];
const F = () => FR[S.lang];

// Traditional rulers of each sign (for the house sheet's fact line).
const RULER = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const aspectKey = a => `${a.a}-${a.type}-${a.b}`;

function buildChart(p, system = S.houseSystem) {
  // Birthplaces carry their own UTC instant, resolved from the full historical time-zone record (placefield.js).
  const pl = p.place;
  const ch = natalChart(new Date(p.utc), pl.lat, pl.lon, { timeKnown: !p.unknown, houseSystem: system });
  ch.place = [pl.kind === 'pin' ? pl.detail : pl.name, pl.cc, pl.lat, pl.lon, pl.zone];
  ch.offset = fmtOffset(p.offset);
  // Birth clock unknown (Xinjiang: Beijing or local time). Keep the other reading so the chart can say what depends on it.
  if (p.tz?.clock === 'unsure' && p.tz.alt && !p.unknown) {
    const alt = natalChart(new Date(p.tz.alt.utc), pl.lat, pl.lon, { timeKnown: true, houseSystem: system });
    ch.anglesUncertain = true;
    ch.alt = { clock: p.tz.alt.clock, hours: (p.offset - p.tz.alt.offset) / 3600, asc: alt.asc, mc: alt.mc, moon: alt.points.Moon, moved: PLANETS.filter(k => alt.placement[k] !== ch.placement[k]).map(k => [k, ch.placement[k], alt.placement[k]]) };
  }
  return ch;
}

// ---------- Birth data <-> server row ----------
const r5 = x => Math.round(x * 1e5) / 1e5;
const CLOCK_OUT = { beijing: 'beijing', local: 'xinjiang', unsure: 'unsure' };
const CLOCK_IN = { beijing: 'beijing', xinjiang: 'local', unsure: 'unsure' };
function toRow(p) {
  const pl = p.place, tz = p.tz || {};
  const unsure = tz.clock === 'unsure' && tz.alt && !p.unknown;
  return {
    birth_date: p.date, birth_time: p.unknown ? null : (p.time || '12:00'),
    place_name: String(pl.name || pl.detail || '').slice(0, 200) || '?', place_detail: pl.detail ? String(pl.detail).slice(0, 300) : null,
    country_code: /^[A-Z]{2}$/.test(pl.cc || '') ? pl.cc : null, place_kind: /^[a-z]{1,20}$/.test(pl.kind || '') ? pl.kind : null,
    place_source: ['geoapify', 'geonames', 'photon', 'pin', 'coords', 'list'].includes(pl.source) ? pl.source : null,
    latitude: r5(pl.lat), longitude: r5(pl.lon), zone: pl.zone, utc_offset_sec: p.offset, utc_moment: p.utc,
    tz_confidence: tz.confidence || 'confirm', tzdb_version: /^[0-9]{4}[a-z]$/.test(tz.version || '') ? tz.version : null,
    clock: tz.clock ? CLOCK_OUT[tz.clock] || null : null,
    alt_offset_sec: unsure ? tz.alt.offset : null, alt_utc_moment: unsure ? tz.alt.utc : null
  };
}
function fromRow(r) {
  const unknown = r.birth_time == null;
  const tz = { zone: r.zone, version: r.tzdb_version, confidence: r.tz_confidence, confirmed: true, choice: { offset: r.utc_offset_sec } };
  if (r.tz_confidence === 'manual') tz.manual = r.utc_offset_sec;
  if (r.clock) tz.clock = CLOCK_IN[r.clock];
  if (r.clock === 'unsure' && r.alt_utc_moment) tz.alt = { clock: 'local', utc: new Date(r.alt_utc_moment).toISOString(), offset: r.alt_offset_sec };
  return {
    date: String(r.birth_date).slice(0, 10), time: unknown ? '' : String(r.birth_time).slice(0, 5), unknown,
    place: { name: r.place_name, detail: r.place_detail || '', cc: r.country_code || '', lat: +r.latitude, lon: +r.longitude, kind: r.place_kind || 'place', source: r.place_source || 'coords', zone: r.zone },
    utc: new Date(r.utc_moment).toISOString(), offset: r.utc_offset_sec, tz
  };
}
const LOCALE_OUT = { en: 'en', es: 'es-ES' };
const LOCALE_IN = { en: 'en', 'es-ES': 'es' };

// ---------- Shell ----------
const TABS = ['today', 'chart', 'together', 'sky', 'you'];
const ICON = {
  today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  chart: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M3 12h18M12 3v18"/>',
  together: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  sky: '<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-20 12 12)"/><circle cx="19.6" cy="9" r="1.2"/>',
  you: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.4-3.8 4.2-5.6 7.5-5.6s6.1 1.8 7.5 5.6"/>'
};

function renderNav() {
  const cur = k => V.tab === k;
  const asks = (FD.list || []).filter(x => x.state === 'received').length;
  const dot = k => k === 'together' && asks ? `<i class="dot" aria-label="${esc(F().requests)}: ${asks}"></i>` : '';
  const html = TABS.map(k => `<a href="#${k}" class="tab${cur(k) ? ' cur' : ''}" aria-current="${cur(k) ? 'page' : 'false'}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${esc(t()[k])}</span>${dot(k)}</a>`).join('');
  $('#nav').innerHTML = html;
  $('#rail').innerHTML = `<div class="mark"><span class="dot"></span>${esc(t().prototype)}</div>` + html;
}

// A link from an account email (confirm address, reset password) arrives with a session in the address.
function takeEmailLink() {
  const back = api.takeRedirect();
  if (!back) return;
  V.synced = false;
  if (back.error) { V.auth = 'in'; setTimeout(() => toast(A().linkBad), 300); }
  else if (back.type === 'recovery') V.auth = 'newpw';
  else { V.auth = 'in'; setTimeout(() => toast(A().verified), 300); }
}

// A private invitation link: #invite=<token>. The token is kept on this device (and, on sign-up, with the new
// account) through registration and onboarding, then the invitation screen asks the person to accept.
const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;
function takeInviteLink() {
  const h = location.hash.slice(1);
  if (!h.startsWith('invite=')) return;
  const tk = h.slice(7);
  if (TOKEN_RE.test(tk)) { S.invite = tk; save(); INV = null; }
  history.replaceState(null, '', location.pathname + location.search);
  if (!api.signedIn() && !S.email) V.auth = 'up';
}

function route() {
  takeEmailLink();
  takeInviteLink();
  takeMomentLink();
  const h = location.hash.slice(1);
  if (h.startsWith('c=')) return renderPublicCard(readCardLink(h));
  // Life is a secondary screen, not a sixth tab: the tab you came from stays selected (You when opened directly).
  if (h === 'life' || (h.startsWith('life/') && LIFE_KEYS.includes(h.slice(5)))) {
    const was = $('#main').dataset.view;
    if (!TABS.includes(was) && !depthOf(was)) V.tab = 'you';
    V.page = h;
  } else { V.page = null; V.tab = TABS.includes(h) ? h : 'today'; }
  if (!api.signedIn()) {
    if (V.auth === 'newpw') V.auth = 'up';
    return renderAuth();
  }
  if (V.auth === 'newpw') return renderAuth();
  if (!V.synced) {
    loadingScreen();
    return sync().then(route, e => {
      console.error(e);
      if (!api.signedIn()) { V.auth = 'in'; return route(); }
      loadingScreen(e);
    });
  }
  if (!S.profile || !S.me?.onboarded_at) return renderSetup();
  if (S.invite || S.me?.pending_invite) return renderInvite();
  document.body.classList.remove('onboarding');
  renderNav();
  render();
}

function loadingScreen(err) {
  document.body.classList.add('onboarding');
  $('#nav').innerHTML = ''; $('#rail').innerHTML = '';
  $('#main').dataset.view = 'loading';
  $('#main').innerHTML = `<section class="onb loading">${err ? `<p class="lede">${esc(A().err[errKey(err)] || A().err.generic)}</p><button class="btn primary" id="retry">${esc(A().retry)}</button>` : `<p class="lede muted">${esc(A().loading)}</p>`}</section>`;
  $('#retry')?.addEventListener('click', route);
}

// Depth of a view: tabs are 0, Life 1, a Life report 2. Going deeper arrives from the right, coming back from the left.
const depthOf = v => v === 'life' ? 1 : String(v).startsWith('life/') ? 2 : 0;
V.from = {};
function render(dir) {
  const main = $('#main');
  const view = V.page || V.tab, was = main.dataset.view;
  const prev = TABS.indexOf(was);
  if (was !== view) {
    scrollTo(0, 0);
    if (depthOf(view) > depthOf(was)) V.from[view] = was;
    if (dir == null && (depthOf(view) || depthOf(was))) dir = Math.sign(depthOf(view) - depthOf(was));
    else if (dir == null && prev >= 0) dir = Math.sign(TABS.indexOf(view) - prev);
  }
  main.dataset.view = view;
  closeSheet(true);
  dialStop && dialStop(); dialStop = null;
  if (V.page) renderLife(main);
  else ({ today: renderToday, chart: renderChart, together: renderTogether, sky: renderSky, you: renderYou })[V.tab](main);
  mountGlobes(main);
  // Shared-axis transition: the new view arrives from the side of the tab you moved toward.
  main.style.setProperty('--dx', `${(dir || 0) * 18}px`);
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  document.documentElement.lang = S.lang === 'es' ? 'es-ES' : 'en';
}

function demoBadge() { return ''; }

// ---------- Onboarding ----------
const placeOf = p => p?.place || null;

function birthForm(p, idp = 'f') {
  return `
  <label class="fld"><span>${esc(t().date)}</span><input id="${idp}-date" type="date" required value="${esc(p.date)}" min="1800-01-01" max="2026-12-31"></label>
  <label class="fld"><span>${esc(t().time)}</span><input id="${idp}-time" type="time" value="${esc(p.time || '')}" ${p.unknown ? 'disabled' : ''}></label>
  <label class="chk"><input id="${idp}-unknown" type="checkbox" ${p.unknown ? 'checked' : ''}><span>${esc(t().unknownTime)}</span></label>
  ${placeFieldHTML(idp, placeOf(p), S.lang)}`;
}
function readBirth(idp) {
  return { date: $(`#${idp}-date`).value, time: $(`#${idp}-time`).value || '12:00', unknown: $(`#${idp}-unknown`).checked };
}
// Date, time and a resolved birthplace, or null after focusing what is missing.
async function readBirthFull(idp) {
  const b = readBirth(idp);
  if (!b.date) { $(`#${idp}-date`).focus(); $(`#${idp}-date`).classList.add('bad'); return null; }
  const pl = await readPlaceField(idp, S.lang);
  if (!pl.ok) { const f = document.getElementById(pl.focus); f && f.focus(); return null; }
  return { ...b, place: pl.place, utc: pl.utc, offset: pl.offset, tz: pl.tz };
}
function wireUnknown(idp, p) {
  $(`#${idp}-unknown`).addEventListener('change', e => { $(`#${idp}-time`).disabled = e.target.checked; });
  wirePlaceField(idp, { lang: S.lang, place: placeOf(p), choice: p?.tz?.choice, manual: p?.tz?.manual, confirmed: p?.tz?.confirmed, clock: p?.tz?.clock });
}

// ---------- Profile setup: one page after the email is confirmed ----------
// Picture, name, username and birth details, with a single button. Nothing is skippable that the app needs.
const UN_RE = /^[a-z0-9_][a-z0-9_.]{1,18}[a-z0-9_]$/;
const normUser = v => String(v || '').trim().toLowerCase().replace(/^@/, '');
const okUser = u => UN_RE.test(u) && !u.includes('..');

// The avatar being edited (setup and You share it): { kind, art, blob, url }.
let AV = null;
function avatarDraft() {
  const me = S.me || {};
  return { kind: me.avatar_kind || 'art', art: me.avatar_art || randomArt(), blob: null, url: V.avatarUrl || '' };
}
function avatarBlock(idp) {
  const L = A();
  const shown = AV.kind === 'upload' ? { avatar_kind: 'upload' } : { avatar_kind: 'art', avatar_art: AV.art };
  return `<div class="avpick" id="${idp}-av">
    <button type="button" class="avbig" id="${idp}-avbtn" aria-label="${esc(L.browse)}">${avatarHTML(shown, { size: 112, url: AV.url, lang: S.lang })}</button>
    <div class="avacts">
      <button type="button" class="btn quiet sm" data-av="shuffle">${esc(L.shuffle)}</button>
      <button type="button" class="btn quiet sm" data-av="browse">${esc(L.browse)}</button>
      <label class="btn quiet sm upl">${esc(L.upload)}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" data-av="file" hidden></label>
      ${AV.kind === 'upload' ? `<button type="button" class="link" data-av="art">${esc(L.useArt)}</button>` : ''}
    </div>
    <p class="muted small avnote" id="${idp}-avmsg">${AV.kind === 'upload' ? esc(L.photoNote) : ''}</p>
  </div>`;
}
function wireAvatar(idp, onChange) {
  const L = A(), box = $(`#${idp}-av`);
  const redraw = () => { box.outerHTML = avatarBlock(idp); wireAvatar(idp, onChange); onChange && onChange(); };
  box.querySelector('[data-av=shuffle]').addEventListener('click', () => { AV = { ...AV, kind: 'art', art: randomArt(AV.art), blob: null }; redraw(); });
  const browse = () => openSheet(`<h2>${esc(L.browseTitle)}</h2><div class="avgrid">${AVATAR_KEYS.map(k => `<button type="button" data-k="${k}" class="${AV.kind === 'art' && AV.art === k ? 'cur' : ''}">${avatarHTML({ avatar_kind: 'art', avatar_art: k }, { size: 72, lang: S.lang })}</button>`).join('')}</div>`);
  box.querySelector('[data-av=browse]').addEventListener('click', () => {
    browse();
    $('#sheetBody').querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { AV = { ...AV, kind: 'art', art: b.dataset.k, blob: null }; closeSheet(); redraw(); }));
  });
  $(`#${idp}-avbtn`).addEventListener('click', () => box.querySelector('[data-av=browse]').click());
  box.querySelector('[data-av=art]')?.addEventListener('click', () => { AV = { ...AV, kind: 'art', blob: null }; redraw(); });
  box.querySelector('[data-av=file]').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    $(`#${idp}-avmsg`).textContent = L.uploading;
    try { const blob = await cleanImage(f); AV = { ...AV, kind: 'upload', blob, url: URL.createObjectURL(blob) }; redraw(); }
    catch (err) { $(`#${idp}-avmsg`).textContent = err.message === 'too_big' ? L.imgBig : L.imgBad; }
  });
}
// Saves the picture choice; uploads first so the profile never points at a missing file.
async function saveAvatar() {
  const uid = await myId();
  if (AV.kind === 'upload' && AV.blob) {
    await api.uploadAvatar(uid, AV.blob);
    V.avatarUrl = AV.url; AV.blob = null;
    return { avatar_kind: 'upload', avatar_path: `${uid}/avatar`, avatar_art: AV.art };
  }
  if (AV.kind === 'upload') return {};
  const wasUpload = S.me?.avatar_kind === 'upload';
  if (wasUpload) { api.removeAvatar(uid).catch(() => { }); V.avatarUrl = ''; }
  return { avatar_kind: 'art', avatar_art: AV.art };
}

function userField(idp, value) {
  const L = A();
  return `<label class="fld"><span>${esc(L.displayName)}</span><input id="${idp}-name" maxlength="40" autocomplete="nickname" required value="${esc(S.me?.display_name || '')}"></label>
  <label class="fld"><span>${esc(L.username)}</span><span class="uwrap"><i aria-hidden="true">@</i><input id="${idp}-user" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" inputmode="text" required value="${esc(value || '')}"></span></label>
  <p class="muted small" id="${idp}-ustat" aria-live="polite">${esc(L.usernameHint)}</p>`;
}
// Live username check: format first, then the server (debounced). Returns a function giving the last verdict.
function wireUsername(idp) {
  const L = A(), inp = $(`#${idp}-user`), stat = $(`#${idp}-ustat`);
  let timer = 0, verdict = { u: normUser(inp.value), ok: !!S.me?.username && normUser(inp.value) === S.me.username };
  const check = async () => {
    const u = normUser(inp.value);
    if (u === S.me?.username) { verdict = { u, ok: true }; stat.textContent = L.usernameHint; stat.className = 'muted small'; return verdict; }
    if (!okUser(u)) { verdict = { u, ok: false }; stat.textContent = u ? L.unBad : L.usernameHint; stat.className = 'muted small' + (u ? ' warn' : ''); return verdict; }
    stat.textContent = L.unChecking; stat.className = 'muted small';
    try {
      const free = await api.rpc('username_available', { p_username: u });
      if (normUser(inp.value) !== u) return verdict;
      verdict = { u, ok: !!free };
      stat.textContent = free ? L.unFree : L.unTaken; stat.className = 'small ' + (free ? 'okc' : 'warn');
    } catch { verdict = { u, ok: true }; stat.textContent = ''; }   // the database still enforces uniqueness on save
    return verdict;
  };
  inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(check, 350); });
  return async () => (verdict.u === normUser(inp.value) ? verdict : check());
}

function renderSetup() {
  document.body.classList.add('onboarding');
  $('#nav').innerHTML = ''; $('#rail').innerHTML = '';
  const L = A();
  if (!AV) AV = avatarDraft();
  const p = S.profile || S.draft || { date: '', time: '', unknown: false };
  const main = $('#main');
  main.dataset.view = 'setup';
  main.innerHTML = `
  <section class="onb setup">
    <div class="langs">${langSwitch()}</div>
    <h1>${esc(L.setupTitle)}</h1>
    <p class="lede">${esc(L.setupSub)}</p>
    ${S.invite || S.me?.pending_invite ? `<p class="note invnote">${esc(F().inviteKept)}</p>` : ''}
    <form id="setup" class="card form" novalidate>
      ${avatarBlock('s')}
      ${userField('s', S.me?.username || '')}
      <hr class="rule">
      ${birthForm(p, 'o')}
      <p class="pf-warn need" id="setupErr" hidden></p>
      <button class="btn primary" type="submit">${esc(L.complete)}</button>
      <button class="btn ghost" type="button" id="signOutO">${esc(L.signOut)}</button>
    </form>
  </section>`;
  wireLang(); wireAvatar('s'); wireUnknown('o', p);
  const verdict = wireUsername('s');
  $('#signOutO').addEventListener('click', doSignOut);
  $('#setup').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#s-name').value.trim();
    if (!name) { $('#s-name').focus(); return showErr('#setupErr', L.nameNeeded); }
    const v = await verdict();
    if (!v.ok) { $('#s-user').focus(); return showErr('#setupErr', okUser(v.u) ? L.unTaken : L.unBad); }
    const b = await readBirthFull('o');
    if (!b) return;
    const btn = e.submitter || $('#setup .btn.primary'); btn.disabled = true; btn.textContent = A().saving;
    try {
      const uid = await myId();
      const row = toRow(b);
      const [saved] = S.profile
        ? await api.rest(`birth_data?user_id=eq.${uid}`, { method: 'PATCH', body: row, prefer: 'return=representation' })
        : await api.rest('birth_data', { method: 'POST', body: row, prefer: 'return=representation' });
      S.profile = fromRow(saved); S.draft = null;
      const pic = await saveAvatar();
      const [me] = await api.rest(`profiles?id=eq.${uid}`, { method: 'PATCH', prefer: 'return=representation',
        body: { display_name: name, username: v.u, locale: LOCALE_OUT[S.lang], onboarded_at: new Date().toISOString(), ...pic } });
      S.me = me; save(); chart = buildChart(S.profile); clearReadings(); AV = null;
      scrollTo(0, 0); location.hash = '#today'; route();
    } catch (err) {
      console.error(err); btn.disabled = false; btn.textContent = L.complete; showErr('#setupErr', err);
    }
  });
}

function showErr(sel, e) {
  const el = $(sel); if (!el) return;
  el.textContent = typeof e === 'string' ? e : A().err[errKey(e)] || A().err.generic; el.hidden = false;
}
const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

// ---------- Account ----------
// Modes: up (create), in (sign in), check (verify email), reset (ask for link), newpw (after a reset link).
function renderAuth() {
  document.body.classList.add('onboarding');
  $('#nav').innerHTML = ''; $('#rail').innerHTML = '';
  const L = A(), m = V.auth, main = $('#main');
  main.dataset.view = 'auth';
  const emailF = `<label class="fld"><span>${esc(L.email)}</span><input id="a-email" type="email" autocomplete="email" inputmode="email" required maxlength="254" value="${esc(S.email || '')}"></label>`;
  const pwF = (ac) => `<label class="fld"><span>${esc(L.password)}</span><input id="a-pw" type="password" autocomplete="${ac}" required minlength="10" maxlength="72"></label>${ac === 'new-password' ? `<p class="muted small">${esc(L.pwHint)}</p>` : ''}`;
  const head = (h, sub) => `<h1>${esc(h)}</h1><p class="lede">${esc(sub)}</p>${S.invite && (m === 'up' || m === 'in' || m === 'check') ? `<p class="note invnote">${esc(F().invitedSignup)}</p>` : ''}`;
  let body = '';
  if (m === 'up') body = `${head(L.upTitle, L.upSub)}<form id="af" class="card form" novalidate>${emailF}${pwF('new-password')}<p class="muted small">${esc(L.consent)}</p><p class="pf-warn need" id="aErr" hidden></p><button class="btn primary" type="submit">${esc(L.create)}</button><button class="btn ghost" type="button" data-go="in">${esc(L.toIn)}</button></form>`;
  else if (m === 'in') body = `${head(L.inTitle, L.inSub)}<form id="af" class="card form" novalidate>${emailF}${pwF('current-password')}<p class="pf-warn need" id="aErr" hidden></p><button class="btn primary" type="submit">${esc(L.signIn)}</button><button class="link" type="button" data-go="reset">${esc(L.forgot)}</button><button class="btn ghost" type="button" data-go="up">${esc(L.toUp)}</button></form>`;
  else if (m === 'check') body = `${head(L.checkTitle, L.checkSub(S.email || ''))}<div class="card form"><p class="pf-warn need" id="aErr" hidden></p><button class="btn quiet" type="button" id="resend">${esc(L.resend)}</button><button class="btn ghost" type="button" data-go="in">${esc(L.confirmedElsewhere)}</button></div>`;
  else if (m === 'reset') body = `${head(L.resetTitle, L.resetSub)}<form id="af" class="card form" novalidate>${emailF}<p class="pf-warn need" id="aErr" hidden></p><button class="btn primary" type="submit">${esc(L.sendLink)}</button><button class="link" type="button" data-go="in">${esc(L.back)}</button></form>`;
  else if (m === 'newpw') body = `${head(L.newPwTitle, '')}<form id="af" class="card form" novalidate>${pwF('new-password')}<p class="pf-warn need" id="aErr" hidden></p><button class="btn primary" type="submit">${esc(L.savePw)}</button>${V.synced ? `<button class="link" type="button" id="pwBack">${esc(L.back)}</button>` : ''}</form>`;
  const hero = m === 'up' || m === 'in';
  let osky = null;
  if (hero) { const npos = positions(new Date()); osky = { pos: npos, phase: moonPhase(new Date()).angle, hero: 'Moon', natal: null, home: rotFor(npos.Moon.lon) }; }
  main.innerHTML = `<section class="onb auth${hero ? ' welcome' : ''}">${hero ? `<div class="instrument onb-dial" id="dial" tabindex="0" role="slider" aria-label="${esc(t().dialLabel)}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"><svg viewBox="-212 -212 424 424" aria-hidden="true">${dialSVG({ ...osky, rot: osky.home, uid: 'onb' })}</svg>${dialFace(dayDate())}</div>` : ''}<div class="langs">${langSwitch()}</div>${body}</section>`;
  if (hero) wireDial($('#dial'), osky);
  wireLang();
  $('#pwBack')?.addEventListener('click', () => { V.auth = 'in'; route(); });
  main.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    V.auth = b.dataset.go; renderAuth();
  }));
  if ($('#resend')) $('#resend').insertAdjacentHTML('beforebegin', '<div class="botcheck" id="rbot"></div>');
  const rbot = $('#resend') ? api.botCheck($('#rbot'), S.lang) : null;
  $('#resend')?.addEventListener('click', async e => {
    e.target.disabled = true;
    try { await api.resendVerification(S.email, rbot ? await rbot.get() : undefined); toast(L.resent); } catch (err) { showErr('#aErr', err); rbot?.reset(); }
    setTimeout(() => { e.target.disabled = false; }, 30e3);
  });
  const form = $('#af'); if (!form) return;
  form.querySelector('.btn.primary').insertAdjacentHTML('beforebegin', '<div class="botcheck" id="bot"></div>');
  const bot = m === 'newpw' ? null : api.botCheck($('#bot'), S.lang);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#a-email')?.value.trim().toLowerCase(), pw = $('#a-pw')?.value || '';
    if ($('#a-email') && !okEmail(email)) { $('#a-email').focus(); return showErr('#aErr', L.err.badEmail); }
    if ($('#a-pw') && m !== 'in' && pw.length < 10) { $('#a-pw').focus(); return showErr('#aErr', L.err.shortPw); }
    if ($('#a-pw') && !pw) { $('#a-pw').focus(); return; }
    const btn = form.querySelector('.btn.primary'); btn.disabled = true;
    try {
      if (email) { S.email = email; save(); }
      const tok = bot ? await bot.get() : undefined;
      if (m === 'up') {
        const r = await api.signUp(email, pw, LOCALE_OUT[S.lang], tok, S.invite ? { invite: S.invite } : {});
        if (r.needsVerification) { V.auth = 'check'; return renderAuth(); }
        return enter();
      }
      if (m === 'in') { await api.signIn(email, pw, tok); return enter(); }
      if (m === 'reset') { await api.requestReset(email, tok); toast(L.resetSent); V.auth = 'in'; return renderAuth(); }
      if (m === 'newpw') { await api.setPassword(pw); toast(L.pwSaved); return enter(); }
    } catch (err) {
      console.warn(err.code || err.message);
      btn.disabled = false; bot?.reset();
      if (errKey(err) === 'email_not_confirmed') { V.auth = 'check'; renderAuth(); return showErr('#aErr', err); }
      showErr('#aErr', err);
    }
  });
  if (!hero) (form.querySelector('input:not([value]), input[value=""]') || form.querySelector('input'))?.focus?.({ preventScroll: true });
}

// Signed in: bring local and server state together, then open the app.
async function enter() {
  V.synced = false; V.auth = 'in';
  scrollTo(0, 0);
  try { await sync(); }
  catch (e) { console.error(e); if (!api.signedIn()) { V.auth = 'in'; return renderAuth(); } }
  location.hash = '#today'; route();
}

// One round trip per visit: who am I, my settings and my birth data. A draft typed before registering is
// saved now (only after verification: the database refuses it otherwise).
const ME_COLS = 'locale,house_system,notifications,display_name,username,avatar_kind,avatar_art,avatar_path,profile_visibility,chart_visibility,friend_chart,pending_invite,onboarded_at';
async function sync() {
  const [prof] = await api.rest(`profiles?select=${ME_COLS}`);
  const [row] = await api.rest('birth_data?select=*');
  if (prof) { S.me = prof; S.lang = LOCALE_IN[prof.locale] || S.lang; S.houseSystem = prof.house_system; S.notif = prof.notifications === 'all' ? 'all' : 'off'; }
  S.profile = row ? fromRow(row) : null;
  if (row) S.draft = null;
  save();
  chart = S.profile ? buildChart(S.profile) : null;
  V.avatarUrl = '';
  if (prof?.avatar_kind === 'upload') { try { V.avatarUrl = await api.avatarUrl(await myId()); } catch (e) { console.warn(e); } }
  V.synced = true;
  clearReadings(); clearFriends();
  if (prof?.onboarded_at) refreshPush();
  // Requests waiting for you show as a dot on Together.
  if (prof?.onboarded_at) loadFriends().then(() => { if (V.synced && document.body.classList.contains('onboarding') === false) renderNav(); }, () => { });
}

async function myId() { return api.session()?.user?.id || (await api.loadUser()).id; }

async function doSignOut() {
  await push.unregister();
  await api.signOut();
  S = { lang: S.lang, draft: null, profile: null, me: null, houseSystem: 'placidus', notif: 'all', partners: [], pi: 0, email: S.email };
  save(); chart = null; clearReadings(); clearFriends(); FD.pics.clear(); INV = null; V.who = null; V.synced = false; V.auth = 'in'; V.avatarUrl = ''; AV = null;
  location.hash = ''; route();
}

function langSwitch() {
  return `<div class="seg" role="group" aria-label="Language">${['en', 'es'].map(l => `<button type="button" data-lang="${l}" class="${S.lang === l ? 'cur' : ''}">${l === 'en' ? 'English' : 'Español'}</button>`).join('')}</div>`;
}
function wireLang() {
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    if (S.lang === b.dataset.lang) return;
    S.lang = b.dataset.lang; save();
    if (api.signedIn() && V.synced) { clearReadings(); saveSettings({ locale: LOCALE_OUT[S.lang] }); }
    route();
  }));
}
// Settings live on the server (they change how readings are written). The server drops stale readings itself.
async function saveSettings(patch) {
  try { await api.rest(`profiles?id=eq.${await myId()}`, { method: 'PATCH', body: patch }); }
  catch (e) { console.error(e); toast(A().err[errKey(e)] || A().err.generic); }
}

// ---------- Today ----------
// Only today's reading exists: the date is always the user's local today.
function dayDate() { const d = new Date(); d.setHours(12, 0, 0, 0); return d; }
const localDay = () => new Date().toDateString();
let renderedDay = localDay();
function refreshIfNewDay() {
  if (localDay() === renderedDay) return;
  renderedDay = localDay(); V.softer = false;
  if (S.profile && (V.tab === 'today' || V.tab === 'sky')) render(0);
}
addEventListener('visibilitychange', () => { if (!document.hidden) refreshIfNewDay(); });
setInterval(refreshIfNewDay, 60e3);

// The instrument: today's real sky on a turnable ring. Returns the markup; wireDial makes it turn.
function dialFace(day) {
  const loc = S.lang === 'en' ? 'en-GB' : 'es-ES';
  const mon = new Intl.DateTimeFormat(loc, { month: 'short' }).format(day).replace('.', '').toUpperCase();
  const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(day).replace('.', '').toUpperCase();
  return `<div class="dc"><b>${day.getDate()}</b><span>${esc(mon)} · ${esc(wd)}</span></div>`;
}
function skyFor(day, g) {
  const now = new Date();
  const pos = positions(now);
  const hero = g?.top ? g.top.t : 'Moon';
  const natal = g?.top ? { lon: chart.points[g.top.n], glyph: GLYPH[g.top.n] } : null;
  return { pos, phase: moonPhase(now).angle, hero, natal, home: rotFor(pos[hero].lon) };
}
let dialStop = null;
function wireDial(box, sky, onTurn) {
  dialStop && dialStop();
  const svg = box.querySelector('svg');
  let rot = sky.home;
  const set = r => {
    rot = r; turnDial(svg, r);
    const d = Math.round(((sky.home - r) % 360 + 360) % 360);
    box.setAttribute('aria-valuenow', d); box.setAttribute('aria-valuetext', `${d}°`);
    onTurn && onTurn(r - sky.home);
  };
  dialStop = attachDial(box, { get: () => rot, set, reset: () => sky.home });
}

// Readings come from the server. While one loads, the page says so; a failure offers a retry.
const inflight = {};
function pending(main, name, fetcher) {
  main.innerHTML = `<section class="pendingv" aria-busy="true"><p class="lede muted">${esc(A().loading)}</p></section>`;
  if (!inflight[name]) inflight[name] = fetcher().finally(() => { delete inflight[name]; });
  const tab = V.tab;
  inflight[name].then(() => { if (V.tab === tab) render(0); }, e => {
    console.error(e);
    if (!api.signedIn()) return route();
    if (e.status === 409) { V.synced = false; return route(); }
    if (V.tab !== tab) return;
    main.innerHTML = `<section class="pendingv"><p class="lede">${esc(A().loadFail)}</p><p class="muted small">${esc(A().err[errKey(e)] || '')}</p><button class="btn primary" id="retry">${esc(A().retry)}</button></section>`;
    $('#retry').addEventListener('click', () => render(0));
  });
}
const localISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function renderToday(main) {
  const day = dayDate();
  const want = `${S.lang}|${localISO()}`;
  if (C.today?.key !== want) return pending(main, 'today', async () => { C.today = { key: want, data: await api.engine({ action: 'today', tz: TZ }) }; });
  const R = C.today.data;
  const g = V.softer && R.softer ? { ...R.softer } : { headline: R.headline, sky: R.sky, between: R.between, register: R.register, top: R.top };
  g.longView = R.long_view || {};
  const dateStr = new Intl.DateTimeFormat(S.lang === 'en' ? 'en-GB' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(day).replace(/^./, c => c.toUpperCase());
  const sunSign = signOf(chart.points.Sun);
  const L = t();
  const sky = skyFor(day, g);
  const art = artFor(day, 'today', 0), art2 = artFor(day, 'today', 1);
  main.innerHTML = `
  <section class="today reg-${g.register}">
    <div class="glance">
      <header class="dayhead">
        <p class="date">${esc(dateStr)}</p>
        <div class="chips">${demoBadge()}</div>
      </header>
      <div class="instwrap">
        <div class="instrument" id="dial" tabindex="0" role="slider" aria-label="${esc(L.dialLabel)}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0">
          <svg viewBox="-212 -212 424 424" aria-hidden="true">${dialSVG({ ...sky, rot: sky.home, uid: 'today' })}</svg>
          ${dialFace(day)}
        </div>
        <p class="hint">${esc(L.dialHint)}</p>
      </div>
      <div class="read">
        ${lens(art, S.lang, 'float', false)}
        <p class="label">${esc(L.headline)}</p>
        <h1 class="headline" id="hl">${esc(g.headline)}</h1>
        <p class="skynote"><span class="label">${esc(L.skyNote)}</span>${g.top ? `<span class="glyphs">${GLYPH[g.top.t]}${VS}<i>${aspectGlyph(g.top.type)}</i>${GLYPH[g.top.n]}${VS}</span>` : ''}<span>${esc(g.sky)}</span></p>
        <div class="actions">
          <button class="btn" id="shareBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 13v6.5h14V13"/></svg>${esc(L.share)}</button>
          <button class="btn quiet" id="notToday" ${V.softer ? 'disabled' : ''}>${esc(L.notToday)}</button>
        </div>
        <article class="private">
          <p class="label"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>${esc(L.between)}</p>
          <p class="btl">${esc(g.between)}</p>
          <button class="link" id="report">${esc(L.report)}</button>
        </article>
        <p class="lenscap">${esc(L.lensWord)} · ${esc(artTitle(art, S.lang))}</p>
        ${lens(art2, S.lang, 'aside')}
        ${lifeEntry(LIFE[S.lang].beyond, LIFE[S.lang].beyondSub, 'beyondToday')}
      </div>
    </div>
    <aside class="side">
      ${[g.longView.year, g.longView.month, g.longView.week].some(Boolean) ? `<div class="card season"><p class="label">${esc(L.season)}</p>${[g.longView.year, g.longView.month, g.longView.week].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
      ${pushInviteHTML()}
    </aside>
  </section>`;
  // The lens drifts a little as the sky turns, like an eyepiece over a print.
  const img = main.querySelector('.lens.float img');
  wireDial($('#dial'), sky, d => { if (img) img.style.transform = `translate(${(Math.sin(d / 57) * 7).toFixed(1)}px, ${(Math.cos(d / 57) * 5 - 5).toFixed(1)}px)`; });
  $('#shareBtn').addEventListener('click', () => openShare(g, day, sunSign, sky));
  $('#notToday').addEventListener('click', () => { V.softer = true; render(); toast(L.notTodayDone); });
  $('#report').addEventListener('click', () => toast(L.reported));
  wirePushInvite(main);
}

// ---------- Moments (push notifications) ----------
// A quiet invitation on Today, once, while notifications are possible but not yet allowed on this device.
// It never says when, how many or what: those stay on the server until a moment is delivered.
function pushInviteHTML() {
  if (S.notif !== 'all' || S.pushLater || push.state() !== 'ask') return '';
  const AL = A();
  return `<div class="card pushcard" id="pushCard"><p class="label">${esc(AL.pushTitle)}</p><p>${esc(AL.pushInvite)}</p>
    <div class="actions"><button class="btn primary" type="button" id="pushOn">${esc(AL.pushTurnOn)}</button><button class="btn quiet" type="button" id="pushLater">${esc(AL.pushLater)}</button></div></div>`;
}
function wirePushInvite(root) {
  root.querySelector('#pushOn')?.addEventListener('click', async () => { await turnOnPush(); render(); });
  root.querySelector('#pushLater')?.addEventListener('click', () => { S.pushLater = true; save(); root.querySelector('#pushCard')?.remove(); });
}
async function turnOnPush() {
  try { const r = await push.enable(); if (r === 'on') toast(A().pushOn); else if (r === 'denied') toast(A().pushDenied); }
  catch (e) { console.error(e); toast(A().pushFailed); }
}
function pushStatusHTML() {
  const AL = A(), st = push.state();
  if (S.notif !== 'all') return '';
  if (st === 'on') return `<p class="muted small">${esc(AL.pushOn)}</p>`;
  if (st === 'ask') return `<button class="btn quiet" type="button" id="pushOnYou">${esc(AL.pushTurnOn)}</button>`;
  return `<p class="muted small">${esc({ denied: AL.pushDenied, install: AL.pushInstall, unsupported: AL.pushUnsupported }[st])}</p>`;
}
// Keeps this device registered (picks up rotated subscriptions). Silent: never prompts.
function refreshPush() {
  if (api.signedIn() && S.notif === 'all' && push.state() === 'on') push.register().catch(e => console.warn(e));
}

// A tapped notification opens Today. Older notifications may still carry #moment=<id>: they land on Today too.
function takeMomentLink() {
  if (location.hash.startsWith('#moment=')) history.replaceState(null, '', location.pathname + location.search + '#today');
}
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.today) location.hash = 'today'; });

const ASPG = { conj: '☌', sex: '⚹', sq: '□', tri: '△', opp: '☍' };
const aspectGlyph = k => ASPG[k] + VS;

// Share card: the original catalogue-print composition. The planet bleeds off the top-right corner, and a fine
// astronomical ring around it, cropped the same way, marks its true position today. Public layers only (share.js).
function openShare(g, day, sunSign, sky) {
  const L = t();
  const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const c = { lang: S.lang, date: iso, sign: sunSign, hero: sky.hero, lon: sky.pos[sky.hero].lon, phase: sky.phase, reg: g.register, h: g.headline, n: g.sky };
  const name = `sky-card-${iso}.png`;
  openSheet(`
    <h2>${esc(L.shareTitle)}</h2>
    <p class="muted small">${esc(L.shareHint)}</p>
    ${cardHTML(c)}
    <div class="actions share-actions">
      <button class="btn primary" id="scShare" disabled>${esc(L.shareNow)}</button>
      <button class="btn quiet" id="scSave" disabled>${esc(L.saveImg)}</button>
      ${canCopyImage() ? `<button class="btn quiet" id="scCopy" disabled>${esc(L.copyImg)}</button>` : ''}
      <button class="btn quiet" id="scLink">${esc(L.copyLink)}</button>
    </div>
    <div id="scHold" class="sc-hold" hidden><p class="muted small">${esc(L.holdToSave)}</p><img alt="${esc(L.shareTitle)}"></div>`);
  const body = $('#sheetBody');
  const fig = body.querySelector('.sharecard');
  let blob = null;
  // Rendered once while the sheet opens, so each button acts within the tap (Safari drops share/copy after a delay).
  const ready = renderCard(fig).then(b => {
    blob = b;
    if (fig.isConnected) body.querySelectorAll('.share-actions [disabled]').forEach(b => { b.disabled = false; });
    return b;
  }).catch(e => { console.error(e); toast(L.imgFail); });
  // Where downloads don't work (in-app browsers), show the finished image to press and hold.
  const hold = () => {
    const box = $('#scHold'); if (!box || !blob) return;
    const im = box.querySelector('img'); if (!im.src) im.src = URL.createObjectURL(blob);
    box.hidden = false; box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const save = () => {
    if (!blob) return false;
    if (inAppBrowser() || !('download' in HTMLAnchorElement.prototype)) { hold(); return false; }
    download(blob, name); return true;
  };
  $('#scShare').addEventListener('click', async () => {
    if (!blob) await ready; if (!blob) return;
    const file = new File([blob], name, { type: 'image/png' });
    if (canShareFile(file)) {
      try { await navigator.share({ files: [file], title: L.shareTitle }); return; }
      catch (e) { if (e.name === 'AbortError') return; console.warn(e); }
    }
    // No image sharing here (most desktop browsers): save it instead.
    if (save()) toast(L.savedFallback);
  });
  $('#scSave').addEventListener('click', () => { if (save()) toast(L.saved); });
  $('#scCopy')?.addEventListener('click', async () => {
    if (!blob) return;
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(L.imgCopied); }
    catch (e) { console.warn(e); toast(L.copyImgFail); }
  });
  $('#scLink').addEventListener('click', async () => {
    const url = cardLink(c);
    try { await navigator.clipboard.writeText(url); toast(L.linkCopied); }
    catch { window.prompt(L.copyLink, url); }
  });
}

// Someone opened a shared card link: the public card and a way into the app. Nothing here reads or needs a profile.
function renderPublicCard(c) {
  document.body.classList.add('onboarding');
  $('#nav').innerHTML = ''; $('#rail').innerHTML = '';
  closeSheet(true);
  const L = t();
  const main = $('#main');
  main.dataset.view = 'card';
  main.innerHTML = `
  <section class="pubcard">
    ${c ? cardHTML(c) : `<p class="pub-bad">${esc(L.pubBad)}</p>`}
    <p class="pub-lead">${esc(L.pubLead)}</p>
    <a class="btn primary" href="#today" id="pubCta">${esc(S.profile ? L.pubOpen : L.pubCta)}</a>
    <p class="fine">${esc(L.pubNote)}</p>
  </section>`;
  mountGlobes(main);
  scrollTo(0, 0);
}

// ---------- Chart ----------
const natalPhase = (c = chart) => norm(c.points.Moon - c.points.Sun);
const IMG_OK = k => PLANETS.includes(k) && k !== 'Earth';
function sysName(s) { return t().systems[s][0]; }

// What changes in the chart if the birth was recorded in Xinjiang time instead of Beijing time.
function clockFacts() {
  const n = N(), a = chart.alt, deg = lon => `${n.sign[signOf(lon)]} ${fmtDeg(lon, S.lang).split(' ')[0]}`;
  return {
    hours: a.hours, asc: [deg(chart.asc), deg(a.asc)], mc: [deg(chart.mc), deg(a.mc)], moon: [deg(chart.points.Moon), deg(a.moon)],
    moved: a.moved.map(([k, h1, h2]) => `${n.planet[k]} (${h1} → ${h2})`)
  };
}

function renderChart(main) {
  const want = `${S.lang}|${S.houseSystem}`;
  if (C.chart?.key !== want) return pending(main, 'chart', async () => { C.chart = { key: want, data: await api.engine({ action: 'chart' }) }; });
  const L = t(), n = N();
  if (!chart.timeKnown && V.chartList === 'houses') V.chartList = 'planets';
  const big = [['Sun', L.sunSign], ['Moon', L.moonSign]];
  if (chart.timeKnown) big.push(['Asc', L.rising]);
  main.innerHTML = `
  <section class="chartv">
    <div class="wheelwrap">
      <header class="chead">
        <h1>${esc(L.chart)}</h1>
        <div class="chips">${chart.timeKnown ? `<a class="chip syschip" href="#you" data-adv>${esc(L.usingSystem(sysName(chart.houses.system)))}</a>` : `<span class="chip">${esc(L.noTime)}</span>`}${demoBadge()}</div>
      </header>
      ${chart.houses?.fellBack ? `<p class="note">${esc(L.fallbackNote)}</p>` : ''}
      ${!chart.timeKnown ? `<p class="note">${esc(L.noTimeNote)}</p>` : ''}
      ${chart.alt ? `<p class="note">${esc(L.clockNote(clockFacts()))}</p>` : ''}
      <svg id="wheel" class="wheel" role="img" aria-label="${esc(L.chart)}"></svg>
      <p class="muted small center">${esc(L.tapHint)}</p>
      ${lens(artFor(dayDate(), 'chart', 0), S.lang, 'under')}
    </div>
    <div class="panel">
      <p class="label">${esc(L.bigThree)}</p>
      <div class="big3">${big.map(([k, lab]) => {
        const lon = chart.points[k];
        const art = k === 'Asc' ? `<span class="b3g">${SIGN_GLYPH[signOf(lon)]}${VS}</span>` : globe(k, 40, { phase: natalPhase(), spin: false, cls: 'b3globe' });
        return `<button class="b3" data-k="p:${k}">${art}<span class="b3l">${esc(lab)}</span><span class="b3s">${esc(n.sign[signOf(lon)])}</span><span class="b3d">${esc(fmtDeg(lon, S.lang).split(' ')[0])}${k === 'Moon' && !chart.timeKnown ? ' ±' : ''}</span></button>`;
      }).join('')}</div>
      <div class="seg wide" role="tablist">${['planets', 'houses', 'aspects'].filter(k => k !== 'houses' || chart.timeKnown).map(k => `<button role="tab" data-list="${k}" class="${V.chartList === k ? 'cur' : ''}">${esc(L[k === 'houses' ? 'housesT' : k])}</button>`).join('')}</div>
      <ul class="rows" id="rows"></ul>
      ${lens(artFor(dayDate(), 'chart', 1), S.lang, 'aside')}
    </div>
  </section>`;
  const svg = $('#wheel');
  const asps = drawWheel(svg, chart);
  chart._asps = asps;
  fillRows();
  svg.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k && !k.startsWith('s:')) select(k); });
  main.querySelectorAll('.b3').forEach(b => b.addEventListener('click', () => select(b.dataset.k)));
  main.querySelectorAll('[data-list]').forEach(b => b.addEventListener('click', () => { V.chartList = b.dataset.list; main.querySelectorAll('[data-list]').forEach(x => x.classList.toggle('cur', x === b)); fillRows(); }));
  main.querySelector('[data-adv]')?.addEventListener('click', () => { V.openAdv = true; });
}

function fillRows() {
  const L = t(), n = N(), ul = $('#rows');
  if (!ul) return;
  let html = '';
  if (V.chartList === 'planets') {
    const keys = chart.timeKnown ? [...PLANETS, 'Asc', 'MC'] : PLANETS;
    html = keys.map(k => {
      const lon = chart.points[k];
      const h = chart.placement?.[k];
      const retro = chart.planets[k]?.retro;
      return `<li><button data-k="p:${k}"><span class="rg">${GLYPH[k]}${VS}</span><span class="rn">${esc(n.planet[k])}</span><span class="rv">${esc(fmtDeg(lon, S.lang))}${retro ? ' ʀ' : ''}${h ? ` · ${esc(L.inHouse(h))}` : ''}</span></button></li>`;
    }).join('');
  } else if (V.chartList === 'houses') {
    html = chart.houses.cusps.map((c, i) => {
      const inside = PLANETS.filter(p => chart.placement[p] === i + 1).map(p => GLYPH[p] + VS).join(' ');
      return `<li><button data-k="h:${i + 1}"><span class="rg num">${i + 1}</span><span class="rn">${esc(n.sign[signOf(c)])}</span><span class="rv">${esc(fmtDeg(c, S.lang).split(' ')[0])} ${inside ? `<b class="gl">${inside}</b>` : ''}</span></button></li>`;
    }).join('');
  } else {
    html = chart.aspects.slice(0, 24).map(a => {
      const i = chart._asps.indexOf(a);
      const key = i >= 0 ? `a:${i}` : `x:${chart.aspects.indexOf(a)}`;
      return `<li><button data-k="${key}"><span class="rg ${a.nature}">${aspectGlyph(a.type)}</span><span class="rn">${GLYPH[a.a]}${VS} ${esc(n.aspectNoun[a.type])} ${GLYPH[a.b]}${VS}</span><span class="rv">${esc(n.planet[a.a])} · ${esc(n.planet[a.b])} · ${a.orb.toFixed(1)}°</span></button></li>`;
    }).join('');
  }
  ul.innerHTML = html;
  ul.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => select(b.dataset.k)));
}

function select(key) {
  const L = t(), n = N();
  const svg = $('#wheel');
  highlight(svg, key);
  const [type, name] = key.split(':');
  const RD = C.chart?.data?.readings || {};
  const got = x => x ? { ...x } : { edu: A().unavailable, personal: '' };
  let title = '', fact = '', r;
  if (type === 'p') {
    if (name === 'Asc' || name === 'MC') {
      r = got(RD.angles?.[name]);
      title = `${n.planet[name]}`;
      fact = fmtDeg(chart.points[name], S.lang);
    } else {
      r = got(RD.planets?.[name]);
      title = `${GLYPH[name]}${VS} ${n.planet[name]} ${S.lang === 'en' ? 'in' : 'en'} ${n.sign[signOf(chart.points[name])]}`;
      const h = chart.placement?.[name];
      const c = constellationOf(name, chart.utc);
      fact = `${fmtDeg(chart.points[name], S.lang)}${chart.planets[name].retro ? ` · ${L.retro}` : ''}${h ? ` · ${L.inHouse(h)} (${sysName(chart.houses.system)})` : ''} · ${L.constellation}: ${c}`;
      if (name === 'Moon' && !chart.timeKnown) fact += ` · ${L.moonRange(fmtDeg(chart.moonRange[0], S.lang), fmtDeg(chart.moonRange[1], S.lang))}`;
    }
  } else if (type === 'h') {
    const i = +name;
    r = got(RD.houses?.[i]); r.ruler = RULER[signOf(chart.houses.cusps[i - 1])];
    const inside = PLANETS.filter(p => chart.placement[p] === i);
    title = S.lang === 'en' ? `${ordinal(i)} house` : `Casa ${i}`;
    fact = `${L.houseCusp}: ${fmtDeg(chart.houses.cusps[i - 1], S.lang)} · ${L.ruler}: ${n.planet[r.ruler]} · ${sysName(chart.houses.system)}`;
    r.extra = inside.length ? `${L.planetsHere}: ${inside.map(p => n.planet[p]).join(', ')}` : L.empty;
  } else if (type === 'a' || type === 'x') {
    const a = type === 'a' ? chart._asps[+name] : chart.aspects[+name];
    r = got(RD.aspects?.[aspectKey(a)]);
    title = `${n.planet[a.a]} ${n.aspect[a.type]} ${n.planet[a.b]}`;
    fact = `${n.aspectNoun[a.type]} · ${L.orb} ${a.orb.toFixed(2)}° · ${fmtDeg(chart.points[a.a], S.lang)} / ${fmtDeg(chart.points[a.b], S.lang)}`;
  } else return;
  const art = type === 'p' && IMG_OK(name) ? globe(name, 96, { phase: natalPhase(), cls: 'sheetglobe', alt: esc(n.planet[name]) }) : '';
  openSheet(`
    ${art}<h2>${esc(title)}</h2>
    <p class="fact"><span class="label">${esc(L.theFact)}</span>${esc(fact)}</p>
    <p class="label">${esc(L.whatItIs)}</p><p>${esc(r.edu)}</p>
    ${r.personal ? `<p class="label">${esc(L.inYourChart)}</p><p>${esc(r.personal)}</p>` : ''}
    ${r.extra ? `<p class="muted">${esc(r.extra)}</p>` : ''}`, () => highlight(svg, null));
}

// ---------- Invitation screen ----------
// Shown once the profile is complete, for a link opened on this device or one carried through sign-up.
let INV = null;
function renderInvite() {
  document.body.classList.add('onboarding');
  $('#nav').innerHTML = ''; $('#rail').innerHTML = '';
  const main = $('#main'), FL = F();
  main.dataset.view = 'invite';
  const tok = S.invite || null;
  if (!INV || INV.token !== tok) {
    main.innerHTML = `<section class="onb loading"><p class="lede muted">${esc(A().loading)}</p></section>`;
    api.rpc('invite_preview', { p_token: tok }).then(d => { INV = { token: tok, data: d }; }, e => { console.error(e); INV = { token: tok, data: { state: 'error', err: e } }; })
      .then(() => { if (main.dataset.view === 'invite') renderInvite(); });
    return;
  }
  const d = INV.data;
  // Leave the invitation behind (on this device and on the server) and open the app.
  const finish = (go) => {
    S.invite = null; if (S.me) S.me.pending_invite = null; save(); INV = null; clearFriends();
    if (go) V.who = { k: 'f', id: go };
    location.hash = go ? '#together' : '#today'; route();
  };
  let body;
  if (d.state === 'ok') {
    body = `<div class="card form invcard">
      <div class="invwho">${avatarHTML(artOf(d), { size: 72, lang: S.lang })}<div><h2>${esc(d.display_name)}</h2><p class="handle">@${esc(d.username)}</p></div></div>
      <p class="lede">${esc(d.display_name)} ${esc(FL.invitedBy)}</p>
      <p class="muted small">${esc(FL.addSub)}</p>
      <p class="pf-warn need" id="invErr" hidden></p>
      <button class="btn primary" id="invYes">${esc(FL.accept)}</button>
      <button class="btn ghost" id="invNo">${esc(FL.decline)}</button>
    </div>`;
  } else {
    const msg = d.state === 'error' ? (A().err[errKey(d.err)] || A().err.generic) : (FL.inv[d.state] || FL.inv.invalid);
    body = `<div class="card form invcard"><p class="lede">${esc(msg)}</p>
      ${d.state === 'error' ? `<button class="btn quiet" id="invRetry">${esc(A().retry)}</button>` : ''}
      <button class="btn primary" id="invOk">${esc(FL.cont)}</button></div>`;
  }
  main.innerHTML = `<section class="onb invite"><h1>${esc(FL.invitedTitle)}</h1>${body}</section>`;
  const answer = async (yes, btn) => {
    btn.disabled = true; if (yes) btn.textContent = FL.accepting;
    try {
      const r = await api.rpc('answer_invite', { p_token: tok, p_accept: yes });
      if (r === 'friends') { toast(FL.accepted(d.display_name)); return finish(d.user); }
      if (r === 'declined') { toast(FL.declinedT); return finish(null); }
      INV = { token: tok, data: { state: r } }; renderInvite();
    } catch (e) { console.error(e); btn.disabled = false; btn.textContent = yes ? FL.accept : FL.decline; showErr('#invErr', friendErr(e)); }
  };
  $('#invYes')?.addEventListener('click', e => answer(true, e.currentTarget));
  $('#invNo')?.addEventListener('click', e => answer(false, e.currentTarget));
  $('#invRetry')?.addEventListener('click', () => { INV = null; renderInvite(); });
  // An unusable link: clear it on the server too (the call answers with the state; nothing else changes).
  $('#invOk')?.addEventListener('click', async () => {
    if (d.state !== 'error' || S.me?.pending_invite) { try { await api.rpc('answer_invite', { p_token: tok, p_accept: false }); } catch { } }
    finish(null);
  });
}

// ---------- Friends: data ----------
const friendErr = e => F().err[String(e?.message || '').trim()] || F().err[e?.code] || A().err[errKey(e)] || A().err.generic;
const artOf = f => f?.avatar?.upload ? { avatar_kind: 'upload', avatar_art: 'owl' } : { avatar_kind: 'art', avatar_art: f?.avatar?.art || 'owl' };
const favatar = (f, size) => avatarHTML(artOf(f), { size, url: FD.pics.get(f.user) || '', lang: S.lang });
async function loadFriends() {
  const [list, inv] = await Promise.all([api.rpc('my_friends'), api.rpc('my_invites')]);
  FD.list = Array.isArray(list) ? list : []; FD.invites = inv || { active: 0 };
  // Friends' own photos: signed for an hour, only for connected friends (the storage policy checks it).
  const need = FD.list.filter(f => f.state === 'friends' && f.avatar?.upload && !FD.pics.has(f.user));
  if (need.length) Promise.all(need.map(f => api.avatarUrl(f.user).then(u => FD.pics.set(f.user, u), () => FD.pics.set(f.user, ''))))
    .then(() => { if (V.tab === 'together' && !document.body.classList.contains('onboarding')) render(0); });
}
async function friendAction(fn, args, msg) {
  // Functions that return nothing answer with an empty body (or ""): that is success too.
  try { const r = await api.rpc(fn, args); if (msg) toast(msg); return r == null || r === '' ? true : r; }
  catch (e) { console.error(e); toast(friendErr(e)); return null; }
}
const refreshFriends = async () => { clearFriends(); C.friend.clear(); try { await loadFriends(); } catch (e) { console.error(e); } renderNav(); render(0); };

// ---------- Together (compatibility) ----------
// Friends: connected accounts; readings about the two of you are written on the server and nobody's birth data
// reaches the other. People added on this device: their birth moment goes to the server only for the calculation.
const compatKey = P => `${S.lang}|${S.houseSystem}|${P.rel}|${P.utc}|${P.place.lat}|${P.place.lon}|${P.unknown ? 1 : 0}`;
function renderTogether(main) {
  const L = t(), FL = F();
  if (!FD.list) return pending(main, 'friends', loadFriends);
  const friends = FD.list.filter(x => x.state === 'friends');
  const incoming = FD.list.filter(x => x.state === 'received');
  // Who is open: a friend, a person on this device, or the add panels.
  let who = V.who;
  if (who?.k === 'f' && !friends.some(f => f.user === who.id)) who = null;
  if (who?.k === 'p' && !S.partners[who.i]) who = null;
  if (!who && !V.adding) who = friends[0] ? { k: 'f', id: friends[0].user } : S.partners[0] ? { k: 'p', i: 0 } : null;
  if (!who && !V.adding) V.adding = 'friend';
  if (V.adding) who = null;
  V.who = who;
  const f = who?.k === 'f' ? friends.find(x => x.user === who.id) : null;
  const P = who?.k === 'p' ? S.partners[who.i] : null;

  // A friend's reading: fetched once per day; "not connected" and "no birth data yet" are states, not errors.
  if (f && f.ready) {
    const key = `${S.lang}|${localISO()}|${f.user}`;
    if (!C.friend.has(key)) return pending(main, 'friend:' + f.user, async () => {
      try { C.friend.set(key, await api.engine({ action: 'friend', user: f.user, tz: TZ })); }
      catch (e) {
        if (e.status === 404) { C.friend.set(key, { gone: true }); return; }
        if (e.status === 409 && e.code === 'friend_no_birth_data') { C.friend.set(key, { notReady: true }); return; }
        throw e;
      }
    });
    if (C.friend.get(key).gone) { V.who = null; refreshFriends(); return; }
  }
  if (P) {
    const them = buildChart(P, 'placidus');
    const want = compatKey(P);
    if (!C.compat.get(want)) return pending(main, 'compat', async () => {
      const d = await api.engine({ action: 'compat', rel: P.rel, them: { utc: P.utc, lat: r5(P.place.lat), lon: r5(P.place.lon), timeKnown: !P.unknown, anglesUncertain: !!them.anglesUncertain } });
      C.compat.set(want, d);
    });
  }

  let body = '';
  if (V.adding === 'person') body = personForm();
  else if (V.adding) body = addFriendPanel();
  else if (f) body = friendBody(f);
  else if (P) body = partnerBody(P);

  const chip = (cls, attrs, inner) => `<button class="person${cls}" ${attrs}>${inner}</button>`;
  main.innerHTML = `
  <section class="together">
    <header class="chead"><h1>${esc(L.together)}</h1><div class="chips">${demoBadge()}</div></header>
    <div class="people">
      ${friends.map(x => chip(`${f?.user === x.user ? ' cur' : ''} fchip`, `data-fid="${esc(x.user)}"`, `${favatar(x, 30)}<span class="pn"><b>${esc(x.display_name)}</b><span>@${esc(x.username)}</span></span>`)).join('')}
      ${S.partners.map((p, i) => chip(P === p ? ' cur' : '', `data-pi="${i}"`, `<b>${esc(p.label)}</b><span>${esc(L.rel[p.rel] || '')} · ${esc(FL.onDevice)}</span>`)).join('')}
      ${chip(` add${V.adding ? ' cur' : ''}`, 'id="addBtn"', `+ ${esc(FL.addFriend)}`)}
    </div>
    ${incoming.length ? requestsCard(incoming) : ''}
    ${body}
  </section>`;

  main.querySelectorAll('[data-fid]').forEach(b => b.addEventListener('click', () => { V.who = { k: 'f', id: b.dataset.fid }; V.adding = false; render(); }));
  main.querySelectorAll('[data-pi]').forEach(b => b.addEventListener('click', () => { V.who = { k: 'p', i: +b.dataset.pi }; S.pi = +b.dataset.pi; V.adding = false; save(); render(); }));
  $('#addBtn').addEventListener('click', () => { V.adding = 'friend'; render(); });
  wireRequests(main);
  if (V.adding === 'person') wirePersonForm();
  else if (V.adding) wireAddFriend(main);
  else if (f) wireFriend(main, f);
  else if (P) wirePartner(main, P);
}

function requestsCard(incoming) {
  const FL = F();
  return `<div class="card freqs"><p class="label">${esc(FL.requests)}</p>${incoming.map(x => `
    <div class="freq">${favatar(x, 44)}<div class="fwho"><b>${esc(x.display_name)}</b><span class="muted small">@${esc(x.username)} · ${esc(FL.wantsToConnect)}</span></div>
      <div class="factions"><button class="btn primary sm" data-acc="${esc(x.user)}">${esc(FL.accept)}</button><button class="btn quiet sm" data-dec="${esc(x.user)}">${esc(FL.decline)}</button><button class="link danger" data-blk="${esc(x.user)}">${esc(FL.block)}</button></div></div>`).join('')}</div>`;
}
function wireRequests(main) {
  const FL = F(), byId = id => FD.list.find(x => x.user === id);
  main.querySelectorAll('[data-acc]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true; const x = byId(b.dataset.acc);
    if (await friendAction('respond_friend_request', { p_user: x.user, p_accept: true }, FL.accepted(x.display_name))) { V.who = { k: 'f', id: x.user }; V.adding = false; refreshFriends(); } else b.disabled = false;
  }));
  main.querySelectorAll('[data-dec]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    if (await friendAction('respond_friend_request', { p_user: b.dataset.dec, p_accept: false }, FL.declinedT)) refreshFriends(); else b.disabled = false;
  }));
  main.querySelectorAll('[data-blk]').forEach(b => b.addEventListener('click', () => confirmBlock(byId(b.dataset.blk))));
}

// ---------- Add a friend: exact username, or a private link ----------
function addFriendPanel() {
  const FL = F(), sent = FD.list.filter(x => x.state === 'sent'), act = FD.invites?.active || 0;
  return `<div class="card form fadd">
    ${!FD.list.some(x => x.state === 'friends') && !S.partners.length ? `<div class="emptyart">${lens(artFor(dayDate(), 'together', 1), S.lang, 'small', false)}<p class="empty">${esc(t().nobodyYet)}</p></div>` : ''}
    <h2>${esc(FL.addTitle)}</h2>
    <p class="muted small">${esc(FL.addSub)}</p>
    <form id="ffind" class="frow" novalidate>
      <label class="fld"><span>${esc(FL.byUsername)}</span><span class="at"><i aria-hidden="true">@</i><input id="f-user" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" placeholder="${esc(FL.usernamePh)}" value="${esc(V.fq || '')}"></span></label>
      <button class="btn" type="submit">${esc(FL.find)}</button>
    </form>
    <div id="fres" aria-live="polite"></div>
    <hr class="rule">
    <p class="sublabel">${esc(FL.byLink)}</p>
    <p class="muted small">${esc(FL.linkSub)}</p>
    <div id="flink">${V.inviteUrl ? linkBox(V.inviteUrl) : `<button class="btn quiet" type="button" id="mkLink">${esc(FL.makeLink)}</button>`}</div>
    ${act ? `<p class="muted small factive">${esc(FL.activeLinks(act))} · <button class="link" type="button" id="revoke">${esc(FL.revokeAll)}</button></p>` : ''}
    ${sent.length ? `<hr class="rule"><p class="sublabel">${esc(FL.sent)}</p>${sent.map(x => `<div class="freq">${favatar(x, 36)}<div class="fwho"><b>${esc(x.display_name)}</b><span class="muted small">@${esc(x.username)}</span></div><div class="factions"><button class="btn quiet sm" data-wd="${esc(x.user)}">${esc(FL.withdraw)}</button></div></div>`).join('')}` : ''}
    <hr class="rule">
    <button class="link" type="button" id="toPerson">${esc(FL.addSomeone)}</button>
  </div>`;
}
const linkBox = url => `<div class="linkbox"><input readonly value="${esc(url)}" aria-label="${esc(F().makeLink)}"><div class="actions">${navigator.share ? `<button class="btn primary sm" type="button" id="shLink">${esc(F().share)}</button>` : ''}<button class="btn quiet sm" type="button" id="cpLink">${esc(F().copy)}</button></div></div>`;
function wireAddFriend(main) {
  const FL = F();
  $('#toPerson').addEventListener('click', () => { V.adding = 'person'; render(); });
  const res = $('#fres');
  $('#ffind').addEventListener('submit', async e => {
    e.preventDefault();
    const u = normUser($('#f-user').value); V.fq = u;
    if (!okUser(u)) { res.innerHTML = `<p class="muted small">${esc(FL.notFound)}</p>`; return; }
    const btn = e.submitter || $('#ffind .btn'); btn.disabled = true;
    let x = null;
    try { x = await api.rpc('find_user', { p_username: u }); }
    catch (err) { console.error(err); btn.disabled = false; res.innerHTML = `<p class="pf-warn need">${esc(friendErr(err))}</p>`; return; }
    btn.disabled = false;
    if (!x) { res.innerHTML = `<p class="muted small">${esc(FL.notFound)}</p>`; return; }
    const note = { friends: FL.alreadyFriends, sent: FL.alreadySent, received: FL.theyAsked }[x.state];
    res.innerHTML = `<div class="freq found">${avatarHTML(artOf(x), { size: 44, lang: S.lang })}<div class="fwho"><b>${esc(x.display_name)}</b><span class="muted small">@${esc(x.username)}</span></div>
      <div class="factions">${note ? `<span class="muted small">${esc(note)}</span>` : `<button class="btn primary sm" id="sendReq">${esc(FL.sendReq)}</button>`}</div></div>`;
    $('#sendReq')?.addEventListener('click', async ev => {
      const btn = ev.currentTarget; btn.disabled = true;
      const r = await friendAction('send_friend_request', { p_username: x.username });
      if (!r) { btn.disabled = false; return; }
      V.fq = '';
      if (r === 'friends') { toast(FL.accepted(x.display_name)); V.adding = false; }
      else toast(FL.reqSent);
      refreshFriends();
    });
  });
  const wireLink = () => {
    $('#shLink')?.addEventListener('click', async () => { try { await navigator.share({ title: FL.linkMsg, text: FL.linkMsg, url: V.inviteUrl }); } catch { } });
    $('#cpLink')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(V.inviteUrl); toast(FL.copied); }
      catch { const i = $('.linkbox input'); i.select(); document.execCommand?.('copy'); toast(FL.copied); }
    });
  };
  wireLink();
  $('#mkLink')?.addEventListener('click', async e => {
    const btn = e.currentTarget; btn.disabled = true;
    const r = await friendAction('create_invite', {});
    if (!r?.token) { btn.disabled = false; return; }
    V.inviteUrl = `${api.returnUrl()}#invite=${r.token}`;
    FD.invites = { active: (FD.invites?.active || 0) + 1 };
    render(0);
  });
  $('#revoke')?.addEventListener('click', async () => {
    if (await friendAction('revoke_invites', {}, FL.revoked) !== null) { V.inviteUrl = ''; refreshFriends(); }
  });
  main.querySelectorAll('[data-wd]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    if (await friendAction('remove_friend', { p_user: b.dataset.wd }, FL.withdrawn)) refreshFriends(); else b.disabled = false;
  }));
}

// ---------- A friend ----------
function friendBody(f) {
  const L = t(), FL = F(), n = N();
  const R = C.friend.get(`${S.lang}|${localISO()}|${f.user}`);
  const sg = f.signs;
  const signs = sg ? [['Sun', L.sunSign, sg.sun], ['Moon', L.moonSign, sg.moon], ['Asc', L.rising, sg.asc]].filter(x => x[2] != null) : [];
  const head = `<header class="fhead">${favatar(f, 64)}<div><h2>${esc(f.display_name)}</h2><p class="handle">@${esc(f.username)}</p></div></header>
    ${signs.length ? `<div class="big3 fsigns" aria-label="${esc(FL.theirSigns)}">${signs.map(([k, lab, s]) => `<div class="b3"><span class="b3g">${k === 'Asc' ? SIGN_GLYPH[s] + VS : GLYPH[k] + VS}</span><span class="b3l">${esc(lab)}</span><span class="b3s">${esc(n.sign[s])}</span></div>`).join('')}</div>`
      : `<p class="muted small fhidden">${esc(FL.signsHidden)}</p>`}`;
  const manage = `<div class="card form fmanage"><p class="label">${esc(FL.manage)}</p>
    <button class="btn quiet" type="button" id="fRemove">${esc(FL.remove)}</button>
    <button class="btn quiet" type="button" id="fBlock">${esc(FL.block)}</button>
    <button class="link danger" type="button" id="fReport">${esc(FL.report)}</button></div>`;
  if (!f.ready || !R || R.notReady) return `${head}<div class="card"><p>${esc(FL.notReady(f.display_name))}</p></div>${manage}`;
  const td = R.today, cp = R.compat, syn = cp.list || [];
  const byKey = Object.fromEntries(syn.map(a => [a.key, a]));
  const th = Object.fromEntries(Object.entries(cp.themes || {}).map(([k, keys]) => [k, keys.map(x => byKey[x]).filter(Boolean)]));
  const text = a => cp.aspects?.[a.key] || { edu: A().unavailable, personal: '' };
  V._syn = syn; V._text = text;
  const theme = (k, list = []) => `<div class="card theme"><p class="label">${esc(L[k])}</p>${list.length ? list.map(a => `<button class="tline" data-syn="${syn.indexOf(a)}"><span class="rg ${a.nature}">${aspectGlyph(a.type)}</span><span>${esc(text(a).personal)}</span></button>`).join('') : `<p class="muted">${esc(L.noneHere)}</p>`}</div>`;
  const dfmt = d => new Intl.DateTimeFormat(S.lang === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
  const priv = label => `<p class="label"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>${esc(label)}</p>`;
  return `${head}
    <div class="glance pair reg-${esc(td.register || 'steady')}">
      <p class="label">${esc(FL.todayTogether)}</p>
      <h1 class="headline">${esc(td.headline)}</h1>
      <p class="skynote"><span class="label">${esc(L.skyNote)}</span><span>${esc(td.sky)}</span></p>
      <article class="private">${priv(L.between)}<p class="btl">${esc(td.between)}</p><p class="muted small">${esc(FL.privateBoth)}</p></article>
    </div>
    <div class="card ftrans"><p class="label">${esc(FL.comingUp)}</p><p class="muted small">${esc(FL.comingSub)}</p>
      ${R.transits?.length ? `<ol class="ftransits">${R.transits.map(x => `<li><time>${esc(dfmt(x.date))}</time><div><p class="ftt"><span class="rg ${esc(x.nature)}">${aspectGlyph(x.type)}</span> ${esc(x.title)}</p><p class="muted small">${esc(x.text)}</p></div></li>`).join('')}</ol>` : `<p class="muted">${esc(FL.noTransits)}</p>`}
    </div>
    ${lens(artFor(dayDate(), 'together', 0), S.lang, 'between')}
    <div class="glance pair">
      <p class="label">${esc(FL.yourCharts)}</p>
      <h2 class="headline">${esc(cp.headline)}</h2>
      <p class="skynote"><span class="label">${esc(L.skyNote)}</span><span>${esc(cp.sky)}</span></p>
      <article class="private">${priv(L.between)}<p class="btl">${esc(cp.between)}</p></article>
      <p class="demo-note">${esc(L.noScore)}</p>
    </div>
    <div class="themes">${theme('talk', th.talk)}${theme('clash', th.clash)}${theme('bond', th.bond)}</div>
    <div class="card"><p class="label">${esc(FL.contacts)}</p>
      <ul class="rows">${syn.slice(0, 12).map((a, i) => `<li><button data-syn="${i}"><span class="rg ${a.nature}">${aspectGlyph(a.type)}</span><span class="rn">${GLYPH[a.a]}${VS} ${esc(n.aspectNoun[a.type])} ${GLYPH[a.b]}${VS}</span><span class="rv">${esc(L.yourP(n.planet[a.a]))} · ${esc(L.theirP(n.planet[a.b]))} · ${a.orb}°</span></button></li>`).join('')}</ul>
      <p class="muted small">${esc(FL.contactsNote)}</p></div>
    ${lens(artFor(dayDate(), 'together', 1), S.lang, 'aside')}
    ${manage}`;
}
function wireFriend(main, f) {
  const L = t(), FL = F(), n = N();
  main.querySelectorAll('[data-syn]').forEach(b => b.addEventListener('click', () => {
    const a = V._syn[+b.dataset.syn]; if (!a) return; const r = V._text(a);
    openSheet(`<h2>${esc(n.planet[a.a])} ${esc(n.aspect[a.type])} ${esc(n.planet[a.b])}</h2>
      <p class="fact"><span class="label">${esc(L.theFact)}</span>${esc(n.aspectNoun[a.type])} · ${L.orb} ${a.orb}°</p>
      <p class="label">${esc(L.whatItIs)}</p><p>${esc(r.edu)}</p><p class="label">${esc(L.inYourChart)}</p><p>${esc(r.personal)}</p>`);
  }));
  $('#fRemove').addEventListener('click', () => {
    openSheet(`<h2>${esc(FL.removeQ(f.display_name))}</h2><p>${esc(FL.removeText)}</p><div class="actions"><button class="btn danger" id="rmYes">${esc(FL.remove)}</button><button class="btn quiet" id="rmNo">${esc(L.cancel)}</button></div>`);
    $('#rmNo').addEventListener('click', () => closeSheet());
    $('#rmYes').addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true;
      if (await friendAction('remove_friend', { p_user: f.user }, FL.removed)) { closeSheet(); V.who = null; refreshFriends(); } else btn.disabled = false;
    });
  });
  $('#fBlock').addEventListener('click', () => confirmBlock(f));
  $('#fReport').addEventListener('click', () => openReport(f));
}
function confirmBlock(f) {
  const FL = F();
  if (!f) return;
  openSheet(`<h2>${esc(FL.blockQ(f.display_name))}</h2><p>${esc(FL.blockText)}</p><div class="actions"><button class="btn danger" id="blkYes">${esc(FL.block)}</button><button class="btn quiet" id="blkNo">${esc(t().cancel)}</button></div>`);
  $('#blkNo').addEventListener('click', () => closeSheet());
  $('#blkYes').addEventListener('click', async e => {
    const btn = e.currentTarget; btn.disabled = true;
    if (await friendAction('block_user', { p_user: f.user }, FL.blocked)) { closeSheet(); V.who = null; FD.blocks = null; refreshFriends(); } else btn.disabled = false;
  });
}
function openReport(f) {
  const FL = F();
  openSheet(`<h2>${esc(FL.reportQ(f.display_name))}</h2><p class="muted small">${esc(FL.reportText)}</p>
    <form id="repf" class="form" novalidate>
      <div class="reasons" role="radiogroup">${Object.entries(FL.reasons).map(([k, v], i) => `<label class="sys"><input type="radio" name="rr" value="${k}" ${i === 0 ? 'checked' : ''}><span>${esc(v)}</span></label>`).join('')}</div>
      <label class="fld"><span>${esc(FL.reportNote)}</span><textarea id="repNote" maxlength="500" rows="3"></textarea></label>
      <label class="check"><input type="checkbox" id="repBlock" checked> <span>${esc(FL.alsoBlock)}</span></label>
      <div class="actions"><button class="btn danger" type="submit">${esc(FL.sendReport)}</button></div>
    </form>`);
  $('#repf').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.submitter || $('#repf .btn'); btn.disabled = true;
    const block = $('#repBlock').checked;
    const ok = await friendAction('report_user', { p_user: f.user, p_reason: $('#repf input[name=rr]:checked').value, p_note: $('#repNote').value.trim() || null, p_block: block }, FL.reported);
    if (!ok) { btn.disabled = false; return; }
    closeSheet(); if (block) { V.who = null; FD.blocks = null; } refreshFriends();
  });
}

// ---------- Someone on this device (not an account) ----------
function personForm() {
  const L = t();
  return `<form id="addp" class="card form">
      ${S.partners.length ? '' : `<div class="emptyart">${lens(artFor(dayDate(), 'together', 1), S.lang, 'small', false)}<p class="empty">${esc(L.nobodyYet)}</p></div>`}
      <h2>${esc(L.addPerson)}</h2>
      <label class="fld"><span>${esc(L.label)}</span><input id="p-label" maxlength="24" required></label>
      <label class="fld"><span>${esc(L.relation)}</span><select id="p-rel">${Object.entries(L.rel).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      ${birthForm({ date: '', time: '', unknown: false }, 'p')}
      <p class="muted small">${esc(A().partnerNote)}</p>
      <div class="actions"><button class="btn primary" type="submit">${esc(L.addSave)}</button><button class="btn quiet" type="button" id="cancelAdd">${esc(L.cancel)}</button></div>
    </form>`;
}
function wirePersonForm() {
  wireUnknown('p');
  $('#cancelAdd').addEventListener('click', () => { V.adding = (FD.list || []).some(x => x.state === 'friends') || S.partners.length ? false : 'friend'; render(); });
  $('#addp').addEventListener('submit', async e => {
    e.preventDefault();
    const label = $('#p-label').value.trim();
    if (!label) return $('#p-label').focus();
    const b = await readBirthFull('p');
    if (!b) return;
    S.partners.push({ label, rel: $('#p-rel').value, ...b }); S.pi = S.partners.length - 1; V.who = { k: 'p', i: S.pi }; V.adding = false; save(); render();
  });
}
function partnerBody(P) {
  const L = t(), n = N();
  const them = buildChart(P, 'placidus');
  const got = C.compat.get(compatKey(P));
  const syn = got.list || [];
  const g = got;
  const byKey = Object.fromEntries(syn.map(a => [a.key, a]));
  const th = Object.fromEntries(Object.entries(got.themes || {}).map(([k, keys]) => [k, keys.map(x => byKey[x]).filter(Boolean)]));
  const text = a => got.aspects?.[a.key] || { edu: A().unavailable, personal: '' };
  V._syn = syn; V._text = text; V._them = them;
  const theme = (k, list = []) => `<div class="card theme"><p class="label">${esc(L[k])}</p>${list.length ? list.map(a => `<button class="tline" data-syn="${syn.indexOf(a)}"><span class="rg ${a.nature}">${aspectGlyph(a.type)}</span><span>${esc(text(a).personal)}</span></button>`).join('') : `<p class="muted">${esc(L.noneHere)}</p>`}</div>`;
  const top = syn.find(a => !a.possible);
  return `
    <div class="glance pair">
      ${top ? `<figure class="plate duo">${globe(top.a, 120, { phase: natalPhase(), alt: esc(n.planet[top.a]) })}${globe(top.b, 120, { phase: natalPhase(them), cls: 'theirs', alt: esc(n.planet[top.b]) })}<figcaption><b>${esc(L.yourP(n.planet[top.a]))}</b> ${esc(n.aspect[top.type])} <b>${esc(L.theirP(n.planet[top.b]))}</b><span>${esc(L.closestContact)}</span></figcaption></figure>` : ''}
      <p class="label">${esc(L.headline)}</p>
      <h1 class="headline">${esc(g.headline)}</h1>
      <p class="skynote"><span class="label">${esc(L.skyNote)}</span><span>${esc(g.sky)}</span></p>
      <article class="private"><p class="label">${esc(L.between)}</p><p class="btl">${esc(g.between)}</p></article>
      <p class="demo-note">${esc(L.noScore)}</p>
    </div>
    <div class="themes">${theme('talk', th.talk)}${theme('clash', th.clash)}${theme('bond', th.bond)}</div>
    ${lens(artFor(dayDate(), 'together', 0), S.lang, 'between')}
    <div class="biwheel card">
      <p class="label">${esc(L.between2)}</p>
      <div class="legend"><span class="me">${esc(L.youRing)}</span><span class="them">${esc(L.themRing)}</span></div>
      <svg id="wheel" class="wheel bi" role="img" aria-label="${esc(L.between2)}"></svg>
      <ul class="rows">${syn.slice(0, 12).map((a, i) => `<li><button data-syn="${i}"><span class="rg ${a.nature}">${aspectGlyph(a.type)}</span><span class="rn">${GLYPH[a.a]}${VS} ${esc(n.aspectNoun[a.type])} ${GLYPH[a.b]}${VS}</span><span class="rv">${esc(n.planet[a.a])} · ${esc(n.planet[a.b])} · ${a.orb.toFixed(1)}°</span></button></li>`).join('')}</ul>
    </div>
    ${lens(artFor(dayDate(), 'together', 1), S.lang, 'aside')}`;
}
function wirePartner(main, P) {
  const L = t(), n = N();
  const svg = $('#wheel');
  const links = V._syn.slice(0, 12);
  drawWheel(svg, chart, { partner: V._them, links });
  const openSyn = i => {
    const a = V._syn[i]; const r = V._text(a);
    highlight(svg, `a:${i}`);
    openSheet(`<h2>${esc(n.planet[a.a])} ${esc(n.aspect[a.type])} ${esc(n.planet[a.b])}</h2>
      <p class="fact"><span class="label">${esc(L.theFact)}</span>${esc(n.aspectNoun[a.type])} · ${L.orb} ${a.orb.toFixed(2)}° · ${esc(fmtDeg(chart.points[a.a], S.lang))} / ${esc(fmtDeg(V._them.points[a.b], S.lang))}</p>
      <p class="label">${esc(L.whatItIs)}</p><p>${esc(r.edu)}</p><p class="label">${esc(L.inYourChart)}</p><p>${esc(r.personal)}</p>
      <button class="link danger" id="rmP">${esc(L.remove)}: ${esc(P.label)}</button>`, () => highlight(svg, null));
    $('#rmP').addEventListener('click', () => { S.partners.splice(S.partners.indexOf(P), 1); S.pi = 0; V.who = null; save(); closeSheet(); render(); });
  };
  main.querySelectorAll('[data-syn]').forEach(b => b.addEventListener('click', () => openSyn(+b.dataset.syn)));
  svg.addEventListener('click', e => { const k = e.target.closest('[data-k^="a:"]')?.dataset.k; if (k) openSyn(+k.slice(2)); });
}

// ---------- Sky now ----------
let skyTimer = null;
function renderSky(main) {
  const L = t(), n = N();
  const now = new Date();
  const pos = positions(now);
  const mp = moonPhase(now);
  const names = { ...n.planet, Earth: S.lang === 'en' ? 'Earth' : 'Tierra' };
  main.innerHTML = `
  <section class="skyv">
    <header class="chead"><h1>${esc(L.skyNow)}</h1><p class="muted small">${esc(new Intl.DateTimeFormat(S.lang === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'full', timeStyle: 'short' }).format(now))}</p></header>
    <div class="skygrid">
      <div class="orrwrap"><svg id="orr" class="orrery" role="img" aria-label="${esc(L.skyNow)}"></svg><p class="muted small">${esc(L.skyNowSub)}</p>${lens(artFor(dayDate(), 'sky', 0), S.lang, 'under')}</div>
      <div>
        <div class="card moonc">${globe('Moon', 104, { phase: mp.angle, alt: esc(L.moonPhase) })}<div><p class="label">${esc(L.moonPhase)}</p><p class="big">${Math.round(mp.illum * 100)}% ${esc(L.illum)}</p><p class="muted">${esc(fmtDeg(pos.Moon.lon, S.lang))}</p></div></div>
        <table class="postable"><thead><tr><th></th><th>${esc(L.sign)}</th><th>${esc(L.constellation)}</th></tr></thead><tbody>
        ${PLANETS.map(p => `<tr><td><span class="rg">${GLYPH[p]}${VS}</span> ${esc(n.planet[p])}${pos[p].retro ? ` <em class="rt">${esc(L.retro)}</em>` : ''}</td><td>${esc(fmtDeg(pos[p].lon, S.lang))}</td><td class="muted">${esc(constellationOf(p, now))}</td></tr>`).join('')}
        </tbody></table>
        ${lens(artFor(dayDate(), 'sky', 1), S.lang, 'aside')}
        <div class="card"><p class="label">${esc(L.signVsConst)}</p><p class="small">${esc(L.signVsConstNote)}</p></div>
      </div>
    </div>
  </section>`;
  drawOrrery($('#orr'), now, names);
  clearInterval(skyTimer);
  skyTimer = setInterval(() => { if (V.tab === 'sky') drawOrrery($('#orr'), new Date(), names); else clearInterval(skyTimer); }, 60e3);
}

// ---------- You ----------
function renderYou(main) {
  const L = t(), AL = A(), p = S.profile, me = S.me || {}, n = N();
  const used = chart.houses?.system;
  if (!AV) AV = avatarDraft();
  const big = [['Sun', L.sunSign], ['Moon', L.moonSign]];
  if (chart.timeKnown && !chart.anglesUncertain) big.push(['Asc', L.rising]);
  const seg = (name, cur, opts, disabled) => `<div class="seg wide" role="radiogroup" data-seg="${name}">${opts.map(([k, v]) => `<button type="button" data-v="${k}" class="${cur === k ? 'cur' : ''}" ${disabled ? 'disabled' : ''}>${esc(v)}</button>`).join('')}</div>`;
  main.innerHTML = `
  <section class="youv">
    <header class="youhead">
      <button type="button" class="youav" id="youAv" aria-label="${esc(AL.picture)}">${avatarHTML(me, { size: 88, url: V.avatarUrl, lang: S.lang })}</button>
      <div><h1>${esc(me.display_name || '')}</h1><p class="handle">@${esc(me.username || '')}</p></div>
    </header>
    <div class="big3 youb3" aria-label="${esc(AL.bigThree)}">${big.map(([k, lab]) => {
      const lon = chart.points[k];
      const unsure = k === 'Moon' && !chart.timeKnown && chart.moonRange && signOf(chart.moonRange[0]) !== signOf(chart.moonRange[1]);
      return `<a class="b3" href="#chart"><span class="b3g">${k === 'Asc' ? SIGN_GLYPH[signOf(lon)] + VS : GLYPH[k] + VS}</span><span class="b3l">${esc(lab)}</span><span class="b3s">${esc(n.sign[signOf(lon)])}${unsure ? ' ?' : ''}</span></a>`;
    }).join('')}</div>
    ${lifeEntry(LIFE[S.lang].life, LIFE[S.lang].lifeSub, 'lifeYou')}
    <div class="yougrid">
      <form id="pers" class="card form" novalidate>
        <p class="label">${esc(AL.personal)}</p>
        <div id="avslot">${avatarBlock('y')}</div>
        ${userField('y', me.username)}
        <label class="fld"><span>${esc(AL.emailLabel)}</span><input type="email" value="${esc(api.session()?.user?.email || S.email || '')}" readonly aria-readonly="true"></label>
        <p class="muted small">${esc(AL.emailNote)}</p>
        <p class="pf-warn need" id="persErr" hidden></p>
        <button class="btn primary" type="submit">${esc(AL.savePersonal)}</button>
      </form>
      <form id="prof" class="card form" novalidate>
        <p class="label">${esc(AL.birthChart)}</p>
        ${birthForm(p, 'y')}
        <p class="muted small">${esc(chart.place[0])} · ${chart.place[2].toFixed(2)}°, ${chart.place[3].toFixed(2)}° · ${esc(chart.place[4])} (${esc(chart.offset)}) · UTC ${esc(chart.utc.toISOString().slice(0, 16).replace('T', ' '))}</p>
        <p class="label">${esc(L.houseSystem)}</p>
        <div class="systems">${['placidus', 'porphyry', 'wholesign'].map(k => `
          <label class="sys${S.houseSystem === k ? ' cur' : ''}"><input type="radio" name="hs" value="${k}" ${S.houseSystem === k ? 'checked' : ''}>
            <span><b>${esc(L.systems[k][0])}</b>${used === k ? ` <em class="inuse">${esc(L.current)}</em>` : ''}<br><span class="muted small">${esc(L.systems[k][1])}</span></span></label>`).join('')}</div>
        ${chart.houses?.fellBack ? `<p class="note">${esc(L.fallbackNote)}</p>` : ''}
        ${!chart.timeKnown ? `<p class="note">${esc(L.noTimeNote)}</p>` : ''}
        <p class="pf-warn need" id="yErr" hidden></p>
        <button class="btn primary" type="submit">${esc(AL.saveBirth)}</button>
      </form>
      <div class="card form" id="adv">
        <p class="label">${esc(AL.preferences)}</p>
        <p class="sublabel">${esc(L.language)}</p>${langSwitch()}
        <p class="sublabel">${esc(L.notifications)}</p>
        <div class="seg wide" role="radiogroup">${[['all', L.notifAll], ['off', L.notifOff]].map(([k, v]) => `<button type="button" data-notif="${k}" class="${S.notif === k ? 'cur' : ''}">${esc(v)}</button>`).join('')}</div>
        <p class="muted small">${esc(L.notifNote)}</p>
        <div id="pushSlot">${pushStatusHTML()}</div>
      </div>
      <div class="card form">
        <p class="label">${esc(AL.privacy)}</p>
        <p class="sublabel">${esc(AL.profileVis)}</p>${seg('profile_visibility', me.profile_visibility || 'private', [['private', AL.visPrivate], ['public', AL.visPublic]])}
        <p class="sublabel">${esc(AL.chartVis)}</p>${seg('chart_visibility', me.chart_visibility || 'private', [['private', AL.visPrivate], ['public', AL.visPublic]], me.profile_visibility !== 'public')}
        ${me.profile_visibility !== 'public' ? `<p class="muted small">${esc(AL.chartNeedsProfile)}</p>` : ''}
        <p class="muted small">${esc(AL.privacyNote)}</p>
        <p class="sublabel">${esc(F().friendSigns)}</p>${seg('friend_chart', me.friend_chart || 'signs', [['signs', F().show], ['none', F().hide]])}
        <p class="muted small">${esc(F().friendSignsNote)}</p>
        <p class="sublabel">${esc(F().blockedList)}</p>
        <div id="blkList" class="blklist">${FD.blocks ? blockedHTML() : `<p class="muted small">${esc(A().loading)}</p>`}</div>
      </div>
      <div class="card form account">
        <p class="label">${esc(AL.account)}</p>
        <button class="btn quiet" type="button" id="pwBtn">${esc(AL.changePw)}</button>
        <button class="btn quiet" type="button" id="exportBtn">${esc(AL.exportData)}</button>
        <button class="btn quiet" type="button" id="outBtn">${esc(AL.signOut)}</button>
        <button class="link danger" type="button" id="delBtn">${esc(AL.deleteAcc)}</button>
      </div>
      <details class="card aboutd" id="about">
        <summary><span class="label">${esc(L.about)}</span></summary>
        <div class="aboutbody">
          <p class="label">${esc(L.aboutProto)}</p><p class="small">${esc(AL.protoText)}</p>
          <p class="label">${esc(L.astroLabel)}</p><p class="small">${esc(L.astroText)}</p>
          <p class="label">${esc(L.aboutData)}</p><p class="small">${esc(AL.dataText)}</p>
          <div class="credits"><p class="label">${esc(L.credits)}</p><p class="small muted">${esc(L.creditsNote)}</p>
            <ul>${CREDITS.map(([k, c]) => `<li><b>${esc(N().planet[k] || k)}</b> ${esc(c)}</li>`).join('')}${Object.keys(ART).map(k => `<li><b>${esc(artTitle(k, S.lang))}</b> ${esc(ART[k].src.startsWith('Met') ? `The Metropolitan Museum of Art, Open Access, ${ART[k].src}` : ART[k].src)} · ${esc(L.publicDomain)}</li>`).join('')}</ul></div>
        </div>
      </details>
      ${lens(artFor(dayDate(), 'you', 1), S.lang, 'aside')}
    </div>
  </section>`;
  wireAvatar('y');
  const verdict = wireUsername('y');
  $('#youAv').addEventListener('click', () => { $('#pers').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' }); });
  $('#pers').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#y-name').value.trim();
    if (!name) { $('#y-name').focus(); return showErr('#persErr', AL.nameNeeded); }
    const v = await verdict();
    if (!v.ok) { $('#y-user').focus(); return showErr('#persErr', okUser(v.u) ? AL.unTaken : AL.unBad); }
    const btn = e.submitter || $('#pers .btn.primary'); btn.disabled = true;
    try {
      const pic = await saveAvatar();
      const [row] = await api.rest(`profiles?id=eq.${await myId()}`, { method: 'PATCH', prefer: 'return=representation', body: { display_name: name, username: v.u, ...pic } });
      S.me = row; save(); AV = null; render(0); toast(AL.saved);
    } catch (err) { console.error(err); btn.disabled = false; showErr('#persErr', err); }
  });
  main.querySelectorAll('[data-seg] [data-v]').forEach(b => b.addEventListener('click', async () => {
    const field = b.closest('[data-seg]').dataset.seg;
    const patch = { [field]: b.dataset.v };
    if (field === 'profile_visibility' && b.dataset.v === 'private') patch.chart_visibility = 'private';
    try {
      const [row] = await api.rest(`profiles?id=eq.${await myId()}`, { method: 'PATCH', prefer: 'return=representation', body: patch });
      S.me = row; save(); render(0); toast(AL.saved);
    } catch (err) { console.error(err); toast(AL.err[errKey(err)] || AL.err.generic); }
  }));
  V.openAdv = false;
  wireBlocked();
  wireUnknown('y', p); wireLang();
  $('#prof').addEventListener('submit', async e => {
    e.preventDefault();
    const b = await readBirthFull('y'); if (!b) return;
    const btn = e.submitter || $('#prof .btn.primary'); btn.disabled = true;
    try {
      const [row] = await api.rest(`birth_data?user_id=eq.${await myId()}`, { method: 'PATCH', body: toRow(b), prefer: 'return=representation' });
      S.profile = fromRow(row); save(); chart = buildChart(S.profile); clearReadings(); render(); toast(L.recalcDone);
    } catch (err) { console.error(err); btn.disabled = false; showErr('#yErr', err); }
  });
  main.querySelector('#pushOnYou')?.addEventListener('click', async () => { await turnOnPush(); render(); });
  main.querySelectorAll('[data-notif]').forEach(b => b.addEventListener('click', () => {
    const was = S.notif;
    S.notif = b.dataset.notif; save(); saveSettings({ notifications: S.notif });
    // Choosing All moments is the natural moment to ask the browser for permission (inside this tap).
    if (S.notif === 'all' && was !== 'all' && push.state() === 'ask') turnOnPush().then(() => render());
    else render();
  }));
  main.querySelectorAll('input[name=hs]').forEach(r => r.addEventListener('change', async () => {
    S.houseSystem = r.value; save(); chart = buildChart(S.profile); clearReadings();
    await saveSettings({ house_system: S.houseSystem }); render(); toast(L.recalcDone);
  }));
  $('#outBtn').addEventListener('click', doSignOut);
  $('#pwBtn').addEventListener('click', () => { V.auth = 'newpw'; renderAuth(); });
  $('#exportBtn').addEventListener('click', async e => {
    e.target.disabled = true;
    try {
      const data = await api.rpc('export_my_data');
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), account: data, saved_on_this_device: { people: S.partners.map(({ label, rel, date, time, unknown, place }) => ({ label, rel, date, time, unknown, place })) } }, null, 2)], { type: 'application/json' });
      download(blob, `my-data-${localISO()}.json`); toast(A().exportDone);
    } catch (err) { console.error(err); toast(A().err[errKey(err)] || A().err.generic); }
    e.target.disabled = false;
  });
  $('#delBtn').addEventListener('click', () => {
    openSheet(`<h2>${esc(A().deleteTitle)}</h2><p>${esc(A().deleteText)}</p><div class="actions"><button class="btn danger" id="delYes">${esc(A().deleteConfirm)}</button><button class="btn quiet" id="delNo">${esc(L.cancel)}</button></div>`);
    $('#delNo').addEventListener('click', () => closeSheet());
    $('#delYes').addEventListener('click', async ev => {
      ev.target.disabled = true;
      try {
        await push.unregister();
        // The server removes the uploaded picture and then the account, in one step that can be retried.
        // Fallback for an older server without that step: the previous two calls.
        try { await api.engine({ action: 'delete_account', confirm: 'delete' }); }
        catch (e2) {
          if (!(e2.status === 400 && e2.code === 'action')) throw e2;
          if (S.me?.avatar_kind === 'upload') await api.removeAvatar(await myId());
          await api.rpc('delete_my_account');
        }
        api.dropSession();
        S = { lang: S.lang, draft: null, profile: null, me: null, houseSystem: 'placidus', notif: 'all', partners: [], pi: 0 };
        save(); chart = null; clearReadings(); V.synced = false; V.auth = 'up'; V.avatarUrl = ''; AV = null;
        closeSheet(true); location.hash = ''; route(); toast(A().deleted);
      } catch (err) { console.error(err); ev.target.disabled = false; toast(A().err[errKey(err)] || A().err.generic); }
    });
  });
}

// ---------- Life (secondary screen; lines and reports are written on the server) ----------
function renderLife(main) {
  const day = dayDate();
  const arts = LIFE_KEYS.map((_, i) => artFor(day, 'life', i));
  const key = V.page.startsWith('life/') ? V.page.slice(5) : null;
  const want = `${S.lang}|${localISO()}`;
  if (key) {
    const rk = `${want}|${key}`;
    if (!C.report.has(rk)) return pending(main, 'life_' + key, async () => { C.report.set(rk, await api.engine({ action: 'life_report', tz: TZ, key })); });
    main.innerHTML = lifeReportHTML(S.lang, key, arts[LIFE_KEYS.indexOf(key)], C.report.get(rk));
  } else {
    if (C.life?.key !== want) return pending(main, 'life', async () => { C.life = { key: want, data: await api.engine({ action: 'life', tz: TZ }) }; });
    main.innerHTML = lifeHTML(S.lang, arts, C.life.data.lines);
  }
  // Back returns along the way you came (keeps the scroll position of Today or You); a direct link goes up a level.
  $('#lifeBack').addEventListener('click', () => {
    const parent = key ? 'life' : V.tab;
    if (V.from[V.page] === parent) history.back(); else location.hash = parent;
  });
}

// Blocked accounts, in You → Privacy. Loaded when the page opens.
function blockedHTML() {
  const FL = F();
  if (!FD.blocks.length) return `<p class="muted small">${esc(FL.noneBlocked)}</p>`;
  return FD.blocks.map(x => `<div class="freq">${avatarHTML(artOf(x), { size: 32, lang: S.lang })}<div class="fwho"><b>${esc(x.display_name)}</b><span class="muted small">@${esc(x.username)}</span></div><div class="factions"><button class="btn quiet sm" type="button" data-unblk="${esc(x.user)}">${esc(FL.unblock)}</button></div></div>`).join('');
}
function wireBlocked() {
  const box = $('#blkList'); if (!box) return;
  const wire = () => box.querySelectorAll('[data-unblk]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    if (await friendAction('unblock_user', { p_user: b.dataset.unblk }, F().unblocked)) { FD.blocks = FD.blocks.filter(x => x.user !== b.dataset.unblk); box.innerHTML = blockedHTML(); wire(); }
    else b.disabled = false;
  }));
  if (FD.blocks) return wire();
  api.rpc('my_blocks').then(l => { FD.blocks = Array.isArray(l) ? l : []; if (document.contains(box)) { box.innerHTML = blockedHTML(); wire(); } }, e => { console.error(e); box.innerHTML = ''; });
}

// ---------- Sheet + toast ----------
// The sheet is driven by a spring, not a CSS transition, so it can be grabbed and reversed at any moment
// and continues at the finger's speed when released. Phones: bottom sheet. Desktop: side panel.
const wide = matchMedia('(min-width: 900px)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const SH = { x: 1, v: 0, raf: 0, target: 1 }; // x: 0 open .. 1 closed (fraction of the panel's travel)
function travel() { const p = $('#sheetPanel'); return wide.matches ? p.offsetWidth + 24 : p.offsetHeight + 12; }
function paintSheet() {
  const p = $('#sheetPanel'), x = SH.x;
  if (reduceMotion.matches) { p.style.transform = 'none'; p.style.opacity = String(1 - x); }
  else { p.style.opacity = ''; p.style.transform = wide.matches ? `translateX(${x * travel()}px)` : `translateY(${x * travel()}px)`; }
  $('#scrim').style.opacity = String(Math.max(0, 1 - x));
}
function springSheet(target, { velocity = 0, damping = 1, response = 0.38, done } = {}) {
  cancelAnimationFrame(SH.raf);
  SH.target = target; SH.v = velocity;
  if (reduceMotion.matches) { damping = 1; response = 0.2; SH.v = 0; }
  const k = (2 * Math.PI / response) ** 2, c = 4 * Math.PI * damping / response;
  let last = performance.now();
  const step = now => {
    let dt = Math.min(0.064, (now - last) / 1000); last = now;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); SH.v += (-k * (SH.x - target) - c * SH.v) * h; SH.x += SH.v * h; dt -= h; }
    if (Math.abs(SH.x - target) < 0.0015 && Math.abs(SH.v) < 0.01) { SH.x = target; SH.v = 0; paintSheet(); done && done(); return; }
    paintSheet(); SH.raf = requestAnimationFrame(step);
  };
  SH.raf = requestAnimationFrame(step);
}
let onSheetClose = null;
function openSheet(html, onClose) {
  const sh = $('#sheet');
  $('#sheetBody').innerHTML = html;
  if (onSheetClose && onSheetClose !== onClose) onSheetClose();
  onSheetClose = onClose || null;
  if (sh.hidden) { sh.hidden = false; SH.x = 1; SH.v = 0; paintSheet(); }
  sh.classList.add('open');
  springSheet(0);
  sh.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeSheet()));
  mountGlobes($('#sheetBody'));
  $('#sheetBody').scrollTop = 0;
  setTimeout(() => $('#sheetX').focus({ preventScroll: true }), 0);
}
function closeSheet(instant, velocity = 0) {
  const sh = $('#sheet');
  if (sh.hidden) return;
  sh.classList.remove('open');
  if (onSheetClose) { onSheetClose(); onSheetClose = null; }
  if (instant) { cancelAnimationFrame(SH.raf); SH.x = 1; sh.hidden = true; return; }
  springSheet(1, { velocity, done: () => { if (!sh.classList.contains('open')) sh.hidden = true; } });
}
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3200);
}

// Drag to dismiss: the panel follows the finger 1:1 (grab offset kept), rubber-bands past open,
// and on release projects momentum to pick open or closed, handing the finger's velocity to the spring.
(function sheetGesture() {
  const panel = $('#sheetPanel'), grip = $('#grip');
  let start = null, hist = [], startX = 0;
  const axis = e => wide.matches ? e.clientX : e.clientY;
  const down = e => {
    if (e.button > 0) return;
    start = axis(e); startX = SH.x; hist = [[e.timeStamp, start]]; grip.setPointerCapture(e.pointerId);
    cancelAnimationFrame(SH.raf);
  };
  const move = e => {
    if (start == null) return;
    const d = axis(e) - start;
    const T = travel();
    let x = startX + d / T;
    if (x < 0) x = -Math.sqrt(-x * T) * 2.2 / T; // soft boundary past fully open
    SH.x = x; paintSheet();
    hist.push([e.timeStamp, axis(e)]); if (hist.length > 6) hist.shift();
  };
  const up = () => {
    if (start == null) return;
    start = null;
    const [ta, ya] = hist[0], [tb, yb] = hist[hist.length - 1];
    const vpx = tb > ta + 1 ? (yb - ya) / (tb - ta) * 1000 : 0; // px/s
    const T = travel();
    const projected = SH.x * T + (vpx / 1000) * 0.998 / (1 - 0.998);
    const v = vpx / T; // in panel-travels per second
    if (projected > T * 0.45) closeSheet(false, v);
    else springSheet(0, { velocity: v, damping: Math.abs(vpx) > 300 ? 0.82 : 1, response: 0.32 });
  };
  grip.addEventListener('pointerdown', down); grip.addEventListener('pointermove', move);
  grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  $('#scrim').addEventListener('click', () => closeSheet());
  $('#sheetX').addEventListener('click', () => closeSheet());
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  wide.addEventListener?.('change', () => { if (!$('#sheet').hidden) paintSheet(); });
})();

// iOS only shows :active press states when a touch listener exists.
addEventListener('touchstart', () => { }, { passive: true });

// ---------- Boot ----------
// A link from an account email (confirm address, reset password) lands here first.
if (S.profile && api.signedIn()) {
  try { chart = buildChart(S.profile); } catch (e) { console.error(e); S.profile = null; }
}
api.keepAlive();
addEventListener('hashchange', route);
route();
window.__booted = true;
