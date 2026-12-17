// Birthplace field: live search, map pin, typed coordinates, and the birth-time check.
// Self-contained so the provider layer (geosearch.js) and time layer (tzdb.js, tzgeo.js) can change freely.
import { searchPlaces, searchWider, reversePlace, parseCoords, geoCanWiden, geoCredit } from './geosearch.js';
import { zonesAt } from './tzgeo.js';
import { resolveBirthTime, utcFromOffset, fmtOffset, needsClockChoice, resolveXinjiang } from './tzdb.js';

const PF_UI = {
  en: {
    place: 'Place of birth', hint: 'Town, village or address', searching: 'Searching…', none: 'No match yet.',
    wider: 'Search more widely', map: 'Choose on a map', coords: 'Enter coordinates', coordsPh: '40.4168, -3.7038 or 40°25′N 3°42′W',
    use: 'Use', badCoords: 'Two numbers please: latitude, then longitude.', pinned: 'Pinned point', near: 'near',
    mapTitle: 'Tap where you were born', mapUse: 'Use this point', mapCancel: 'Cancel', mapNote: 'Zoom in as far as you like. The exact point is kept.',
    pick: 'Choose a place from the list, the map or coordinates.', offline: 'Search is unavailable right now. Use the map or coordinates.',
    limit: 'Search has reached today’s free limit. Use the map or coordinates.',
    at: 'in', utc: 'UTC', change: 'Change', offsetLbl: 'UTC offset on the birth certificate', offsetPh: '+01:00', offsetBad: 'Write it like +01:00 or −05:30.',
    manual: 'Offset entered by you', twice: 'That time happened twice that night, because clocks went back. Which one?',
    never: 'Clocks jumped forward that night, so that time never appeared. Which reading did they mean?',
    summer: 'summer time', standard: 'standard time', confirmPre: 'Recorded offset before 1970, from the IANA history files. Worth checking against the birth certificate.',
    uncertain: { lmt: 'Before standard time: we use local mean time at your birthplace’s exact longitude.', uniform: 'Before 1967 towns in the US set their own clocks. The offset shown is the most likely one, but please check it.',
      local: 'Local clock practice varied in this period. The offset shown is the most likely one, but please check it.', sea: 'This point is at sea, so we use nautical time.' },
    confirmBox: 'I’ve checked this offset', needConfirm: 'Please check the offset, or enter it yourself.', needChoice: 'Please choose one of the two times.',
    clockQ: h => `Which clock was used to record the birth time? Xinjiang officially uses Beijing time, but many people keep Xinjiang time, which on this date was ${h === 3 ? 'three' : 'two'} hours behind.`,
    clocks: { beijing: 'Beijing time', local: 'Xinjiang time', unsure: 'I’m not sure' },
    clockUnsure: 'We’ll calculate with Beijing time, the official clock, and show you which parts of your chart would change with Xinjiang time.',
    needClock: 'Please choose which clock was used.',
    zone: 'Time zone', loadingTz: 'Checking the clocks at that time and place…', tzFail: 'Could not load time-zone data. Check your connection and try again.',
    kinds: { country: 'country', region: 'region', town: 'town', village: 'village', district: 'district', street: 'street', address: 'address', island: 'island', postcode: 'postcode', place: 'place', pin: 'map point' }
  },
  es: {
    place: 'Lugar de nacimiento', hint: 'Pueblo, ciudad o dirección', searching: 'Buscando…', none: 'Aún no hay coincidencias.',
    wider: 'Buscar más a fondo', map: 'Elegir en el mapa', coords: 'Escribir coordenadas', coordsPh: '40.4168, -3.7038 o 40°25′N 3°42′O',
    use: 'Usar', badCoords: 'Dos números: primero latitud, luego longitud.', pinned: 'Punto marcado', near: 'cerca de',
    mapTitle: 'Toca donde naciste', mapUse: 'Usar este punto', mapCancel: 'Cancelar', mapNote: 'Acerca todo lo que quieras. Guardamos el punto exacto.',
    pick: 'Elige un lugar de la lista, del mapa o con coordenadas.', offline: 'La búsqueda no está disponible ahora. Usa el mapa o las coordenadas.',
    limit: 'La búsqueda ha llegado al límite gratuito de hoy. Usa el mapa o las coordenadas.',
    at: 'en', utc: 'UTC', change: 'Cambiar', offsetLbl: 'Diferencia con UTC en el certificado de nacimiento', offsetPh: '+01:00', offsetBad: 'Escríbelo así: +01:00 o −05:30.',
    manual: 'Diferencia introducida por ti', twice: 'Esa hora se repitió esa noche porque se atrasaron los relojes. ¿Cuál fue?',
    never: 'Esa noche se adelantaron los relojes y esa hora no existió. ¿Qué lectura querían decir?',
    summer: 'horario de verano', standard: 'horario estándar', confirmPre: 'Diferencia registrada antes de 1970, según el historial de IANA. Conviene compararla con el certificado de nacimiento.',
    uncertain: { lmt: 'Antes de la hora oficial: usamos la hora solar media de la longitud exacta de tu lugar de nacimiento.', uniform: 'Antes de 1967 cada localidad de EE. UU. fijaba su hora. Esta es la diferencia más probable, pero compruébala.',
      local: 'En esa época la hora local variaba de un sitio a otro. Esta es la diferencia más probable, pero compruébala.', sea: 'Este punto está en el mar, así que usamos la hora náutica.' },
    confirmBox: 'He comprobado esta diferencia', needConfirm: 'Comprueba la diferencia o escríbela tú.', needChoice: 'Elige una de las dos horas.',
    clockQ: h => `¿Con qué hora se registró el nacimiento? En Xinjiang la hora oficial es la de Pekín, pero mucha gente usa la hora de Xinjiang, que en esa fecha iba ${h === 3 ? 'tres' : 'dos'} horas por detrás.`,
    clocks: { beijing: 'Hora de Pekín', local: 'Hora de Xinjiang', unsure: 'No lo sé' },
    clockUnsure: 'Calcularemos con la hora de Pekín, la oficial, y te mostraremos qué partes de tu carta cambiarían con la hora de Xinjiang.',
    needClock: 'Elige con qué hora se registró.',
    zone: 'Zona horaria', loadingTz: 'Comprobando la hora de ese lugar en esa fecha…', tzFail: 'No se pudieron cargar los datos horarios. Revisa la conexión e inténtalo de nuevo.',
    kinds: { country: 'país', region: 'región', town: 'ciudad', village: 'pueblo', district: 'barrio', street: 'calle', address: 'dirección', island: 'isla', postcode: 'código postal', place: 'lugar', pin: 'punto del mapa' }
  }
};
const pfEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pfState = new Map();

export function placeFieldHTML(idp, place, lang) {
  const T = PF_UI[lang];
  const val = place ? place.name + (place.detail ? ', ' + place.detail : '') : '';
  return `
  <div class="pf" id="${idp}-pf">
    <label class="fld"><span>${pfEsc(T.place)}</span>
      <input id="${idp}-place" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${idp}-pl"
        autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" placeholder="${pfEsc(T.hint)}" value="${pfEsc(val)}">
    </label>
    <div class="pf-pop" id="${idp}-pop" hidden><ul id="${idp}-pl" class="pf-list" role="listbox" aria-label="${pfEsc(T.place)}"></ul><p class="pf-credit" id="${idp}-credit"></p></div>
    <div class="pf-alt"><button type="button" class="pf-link" data-pf="map">${pfEsc(T.map)}</button><span aria-hidden="true">·</span><button type="button" class="pf-link" data-pf="coords">${pfEsc(T.coords)}</button></div>
    <div class="pf-coords" id="${idp}-co" hidden>
      <input id="${idp}-coin" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="${pfEsc(T.coordsPh)}" aria-label="${pfEsc(T.coords)}">
      <button type="button" class="btn quiet" data-pf="coUse">${pfEsc(T.use)}</button>
    </div>
    <div class="pf-time" id="${idp}-tz" aria-live="polite"></div>
  </div>`;
}

// Wire one field. ids follow the app's convention: `${idp}-date`, `${idp}-time`, `${idp}-unknown`.
export function wirePlaceField(idp, { lang, place, choice, manual, confirmed, clock } = {}) {
  const T = PF_UI[lang];
  const $ = s => document.getElementById(`${idp}-${s}`);
  const root = $('pf'), input = $('place'), pop = $('pop'), list = $('pl'), credit = $('credit'), tzBox = $('tz');
  const st = { place: place || null, results: [], active: -1, ctrl: null, timer: 0, res: null, pending: null, choice: choice || null, manual: manual != null ? manual : null, confirmed: !!confirmed, clock: clock || null, xj: null, err: '' };
  pfState.set(idp, st);

  const kindLabel = k => T.kinds[k] || T.kinds.place;
  const close = () => { pop.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); st.active = -1; };
  const show = (items, note, wider) => {
    st.results = items;
    list.innerHTML = items.map((r, i) => `<li id="${idp}-o${i}" role="option" aria-selected="false" data-i="${i}"><b>${pfEsc(r.name)}</b><span>${pfEsc(r.detail)}</span><em>${pfEsc(kindLabel(r.kind))}</em></li>`).join('')
      + (note ? `<li class="pf-note" role="presentation">${pfEsc(note)}</li>` : '')
      + (wider && geoCanWiden() ? `<li id="${idp}-ow" role="option" aria-selected="false" data-w="1" class="pf-wider">${pfEsc(T.wider)}</li>` : '');
    credit.textContent = items.length ? geoCredit(items[0].source) : '';
    pop.hidden = false; input.setAttribute('aria-expanded', 'true');
  };
  const highlight = i => {
    const opts = [...list.querySelectorAll('[role=option]')];
    if (!opts.length) return;
    st.active = (i + opts.length) % opts.length;
    opts.forEach((o, k) => o.setAttribute('aria-selected', k === st.active ? 'true' : 'false'));
    input.setAttribute('aria-activedescendant', opts[st.active].id);
    opts[st.active].scrollIntoView({ block: 'nearest' });
  };
  const run = async (q, wide) => {
    st.ctrl && st.ctrl.abort(); st.ctrl = new AbortController();
    show([], T.searching, false);
    try {
      const items = await (wide ? searchWider : searchPlaces)(q, lang, st.ctrl.signal);
      show(items, items.length ? '' : T.none, !wide);
    } catch (e) {
      if (e.name === 'AbortError') return;
      show([], e.code === 'limit' ? T.limit : T.offline, !wide);
    }
  };
  const choose = r => { setPlace(r); input.value = r.name + (r.detail ? ', ' + r.detail : ''); close(); };

  input.addEventListener('input', () => {
    st.place = null; st.res = null; renderTime();
    clearTimeout(st.timer);
    const q = input.value.trim();
    if (q.length < 2) { close(); return; }
    st.timer = setTimeout(() => run(q, false), 180);
  });
  input.addEventListener('keydown', e => {
    if (pop.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(st.active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(st.active - 1); }
    else if (e.key === 'Enter') { const o = list.querySelectorAll('[role=option]')[st.active]; if (o) { e.preventDefault(); o.dataset.w ? run(input.value, true) : choose(st.results[+o.dataset.i]); } }
    else if (e.key === 'Escape') { close(); }
  });
  list.addEventListener('pointerdown', e => e.preventDefault()); // keep focus in the input
  list.addEventListener('click', e => {
    const o = e.target.closest('[role=option]'); if (!o) return;
    if (o.dataset.w) run(input.value, true); else choose(st.results[+o.dataset.i]);
  });
  input.addEventListener('blur', () => setTimeout(close, 120));

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-pf]'); if (!b) return;
    const a = b.dataset.pf;
    if (a === 'coords') { $('co').hidden = !$('co').hidden; if (!$('co').hidden) $('coin').focus(); }
    if (a === 'coUse') useCoords();
    if (a === 'map') openMap(st.place, lang, async pt => { if (pt) setPlace(await pointPlace(pt.lat, pt.lon)); });
    if (a === 'change') { st.showManual = true; renderTime(); $('off') && $('off').focus(); }
    if (a === 'offUse') useOffset();
  });
  $('coin').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); useCoords(); } });
  async function useCoords() {
    const c = parseCoords($('coin').value);
    if (!c) { $('coin').classList.add('bad'); $('coin').setAttribute('aria-invalid', 'true'); tzBox.innerHTML = `<p class="pf-warn">${pfEsc(T.badCoords)}</p>`; return; }
    $('coin').classList.remove('bad'); $('coin').removeAttribute('aria-invalid');
    setPlace(await pointPlace(c.lat, c.lon));
  }
  async function pointPlace(lat, lon) {
    const near = await reversePlace(lat, lon, lang);
    const p = { name: T.pinned, detail: near ? `${T.near} ${[near.name, near.detail].filter(Boolean).join(', ')}` : `${lat.toFixed(4)}, ${lon.toFixed(4)}`, cc: near ? near.cc : '', lat, lon, kind: 'pin', source: near ? near.source : 'pin' };
    input.value = p.name + ', ' + p.detail;
    return p;
  }
  function useOffset() {
    const m = ($('off').value || '').trim().replace('−', '-').match(/^([+-])?(\d{1,2})(?::?(\d{2}))?(?::(\d{2}))?$/);
    if (!m || +m[2] > 14 || +(m[3] || 0) > 59) { $('off').classList.add('bad'); $('offmsg').textContent = T.offsetBad; return; }
    st.manual = (m[1] === '-' ? -1 : 1) * (+m[2] * 3600 + +(m[3] || 0) * 60 + +(m[4] || 0));
    st.showManual = false; renderTime();
  }

  function setPlace(p) {
    st.place = p; st.choice = null; st.manual = null; st.confirmed = false; st.showManual = false; st.clock = null;
    resolve();
  }
  ['date', 'time', 'unknown'].forEach(k => $(k) && $(k).addEventListener('change', () => { st.choice = null; st.confirmed = false; resolve(); }));

  function birth() {
    const date = $('date') ? $('date').value : '';
    if (!date) return null;
    const [y, m, d] = date.split('-').map(Number);
    const unknown = $('unknown') && $('unknown').checked;
    const [hh, mm] = (unknown ? '12:00' : ($('time') && $('time').value) || '12:00').split(':').map(Number);
    return { y, m, d, hh, mm, unknown };
  }
  function resolve() {
    const p = st.place, b = birth();
    st.res = null; st.err = '';
    if (!p || !b) { renderTime(); return st.pending = Promise.resolve(); }
    tzBox.innerHTML = `<p class="pf-quiet">${pfEsc(T.loadingTz)}</p>`;
    const job = st.pending = (async () => {
      try {
        if (!p.zone) p.zone = (await zonesAt(p.lat, p.lon))[0];
        const r = await resolveBirthTime({ zone: p.zone, ...b, lon: p.lon, cc: p.cc });
        const xj = needsClockChoice(p.zone, b) ? await resolveXinjiang({ ...b, lon: p.lon, cc: p.cc }) : null;
        if (job === st.pending) { st.res = r; st.xj = xj; st.b = b; }
      } catch (e) { console.error(e); if (job === st.pending) st.err = T.tzFail; }
      if (job === st.pending) renderTime();
    })();
    return job;
  }

  function renderTime() {
    const p = st.place, r = pfEffective(st);
    if (st.err) { tzBox.innerHTML = `<p class="pf-warn">${pfEsc(st.err)}</p>`; return; }
    if (!p || !r) { if (!st.pending || !p) tzBox.innerHTML = ''; return; }
    const local = `${String(st.b.hh).padStart(2, '0')}:${String(st.b.mm).padStart(2, '0')}`;
    const line = (o, extra = '') => `${local} ${T.at} ${pfEsc(p.name === T.pinned ? T.kinds.pin : p.name)} · ${o.label}${o.abbr && !/^[+-]/.test(o.abbr) ? ' ' + pfEsc(o.abbr) : ''} · ${o.utc.toISOString().slice(11, 16)} ${T.utc}${extra}`;
    let html = `<p class="pf-coord">${p.lat.toFixed(4)}°, ${p.lon.toFixed(4)}° · ${pfEsc(T.zone)} ${pfEsc(p.zone)}</p>`;
    if (st.xj && st.manual == null) {
      const first = x => x.options[0];
      html += `<p class="pf-warn">${pfEsc(T.clockQ((first(st.xj.beijing).offset - first(st.xj.local).offset) / 3600))}</p><div class="pf-choices" role="radiogroup">` + ['beijing', 'local', 'unsure'].map(k =>
        `<label class="chk"><input type="radio" name="${idp}-clk" value="${k}" ${st.clock === k ? 'checked' : ''}><span>${pfEsc(T.clocks[k])}${k === 'unsure' ? '' : ' · ' + first(st.xj[k]).label + ' · ' + first(st.xj[k]).utc.toISOString().slice(11, 16) + ' ' + T.utc}</span></label>`).join('') + '</div>';
      if (st.clock === 'unsure') html += `<p class="pf-quiet">${pfEsc(T.clockUnsure)}</p>`;
      if (!st.clock) { tzBox.innerHTML = html; pfWireClock(); return; }
    }
    if (st.manual != null) {
      const u = utcFromOffset(st.b, st.manual);
      html += `<p class="pf-line"><b>${local} · ${fmtOffset(st.manual)} · ${u.toISOString().slice(11, 16)} ${T.utc}</b></p><p class="pf-quiet">${pfEsc(T.manual)} · <button type="button" class="pf-link" data-pf="change">${pfEsc(T.change)}</button></p>`;
    } else if (r.kind !== 'ok') {
      html += `<p class="pf-warn">${pfEsc(r.kind === 'ambiguous' ? T.twice : T.never)}</p><div class="pf-choices" role="radiogroup">` + r.options.map((o, i) =>
        `<label class="chk"><input type="radio" name="${idp}-amb" value="${i}" ${st.choice && st.choice.offset === o.offset ? 'checked' : ''}><span>${line(o, ` · ${o.dst ? T.summer : T.standard}`)}</span></label>`).join('') + '</div>';
    } else {
      html += `<p class="pf-line"><b>${line(r.options[0])}</b> · <button type="button" class="pf-link" data-pf="change">${pfEsc(T.change)}</button></p>`;
      if (r.confidence === 'confirm') html += `<p class="pf-quiet">${pfEsc(T.confirmPre)}</p>`;
      if (r.confidence === 'uncertain') {
        const why = r.reasons.filter(k => T.uncertain[k]).map(k => T.uncertain[k]);
        html += `<p class="pf-warn">${pfEsc(why.join(' '))}</p><label class="chk"><input type="checkbox" id="${idp}-tzok" ${st.confirmed ? 'checked' : ''}><span>${pfEsc(T.confirmBox)}</span></label>`;
      }
    }
    if (st.showManual) html += `<div class="pf-coords"><input id="${idp}-off" type="text" inputmode="text" placeholder="${pfEsc(T.offsetPh)}" aria-label="${pfEsc(T.offsetLbl)}"><button type="button" class="btn quiet" data-pf="offUse">${pfEsc(T.use)}</button></div><p class="pf-quiet" id="${idp}-offmsg">${pfEsc(T.offsetLbl)}</p>`;
    tzBox.innerHTML = html;
    pfWireClock();
    tzBox.querySelectorAll(`input[name="${idp}-amb"]`).forEach(x => x.addEventListener('change', () => { st.choice = { offset: r.options[+x.value].offset }; }));
    const ok = document.getElementById(`${idp}-tzok`); ok && ok.addEventListener('change', () => { st.confirmed = ok.checked; });
    const off = document.getElementById(`${idp}-off`); off && off.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); useOffset(); } });
  }

  function pfWireClock() {
    tzBox.querySelectorAll(`input[name="${idp}-clk"]`).forEach(x => x.addEventListener('change', () => { st.clock = x.value; st.choice = null; st.confirmed = false; renderTime(); }));
  }

  if (st.place) resolve();
}

// The time-zone reading that applies: for Xinjiang, the clock the user picked ("not sure" calculates with Beijing time).
function pfEffective(st) {
  if (!st.xj) return st.res;
  return st.clock === 'local' ? st.xj.local : st.xj.beijing;
}

// Read the field for saving. Returns {ok:true, place, utc, offset, tz} or {ok:false, msg, focus}.
export async function readPlaceField(idp, lang) {
  const T = PF_UI[lang], st = pfState.get(idp);
  const fail = (msg, focus) => { const box = document.getElementById(`${idp}-tz`); if (box && !box.querySelector('.pf-warn.need')) box.insertAdjacentHTML('beforeend', `<p class="pf-warn need">${pfEsc(msg)}</p>`); return { ok: false, msg, focus }; };
  if (!st || !st.place) return fail(T.pick, `${idp}-place`);
  await st.pending;
  if (st.err) return fail(st.err, `${idp}-place`);
  if (st.xj && st.manual == null && !st.clock) return fail(T.needClock, `${idp}-place`);
  const r = pfEffective(st);
  if (!r) return fail(T.pick, `${idp}-place`);
  let offset;
  if (st.manual != null) offset = st.manual;
  else if (r.kind !== 'ok') { if (!st.choice) return fail(T.needChoice, `${idp}-place`); offset = st.choice.offset; }
  else { if (r.confidence === 'uncertain' && !st.confirmed) return fail(T.needConfirm, `${idp}-tzok`); offset = r.options[0].offset; }
  const { name, detail, cc, lat, lon, kind, source, zone } = st.place;
  return {
    ok: true,
    place: { name, detail, cc, lat, lon, kind, source, zone },
    utc: utcFromOffset(st.b, offset).toISOString(), offset,
    tz: { zone, version: r.version, confidence: st.manual != null ? 'manual' : st.clock === 'unsure' ? 'uncertain' : r.confidence, kind: r.kind, reasons: r.reasons, choice: st.choice, manual: st.manual, confirmed: st.confirmed,
      ...(st.xj && st.manual == null ? { clock: st.clock, ...(st.clock === 'unsure' ? { alt: { clock: 'local', utc: st.xj.local.options[0].utc.toISOString(), offset: st.xj.local.options[0].offset } } : {}) } : {}) }
  };
}

// ---------- Map picker (MapLibre + OpenFreeMap tiles, loaded only when opened) ----------
let pfMapLib = null;
function pfLoadMapLib() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!pfMapLib) pfMapLib = new Promise((ok, no) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'assets/vendor/maplibre/maplibre-gl.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'assets/vendor/maplibre/maplibre-gl.js'; s.onload = () => ok(window.maplibregl); s.onerror = () => { pfMapLib = null; no(new Error('map')); };
    document.head.appendChild(s);
  });
  return pfMapLib;
}

function openMap(start, lang, done) {
  const T = PF_UI[lang];
  const wrap = document.createElement('div');
  wrap.className = 'pf-map'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', T.mapTitle);
  wrap.innerHTML = `<div class="pf-map-bar"><p>${pfEsc(T.mapTitle)}</p><span class="pf-quiet" id="pfm-pos">${pfEsc(T.mapNote)}</span></div><div class="pf-map-canvas" id="pfm-canvas"></div>
    <div class="pf-map-actions"><button type="button" class="btn quiet" id="pfm-x">${pfEsc(T.mapCancel)}</button><button type="button" class="btn primary" id="pfm-ok" disabled>${pfEsc(T.mapUse)}</button></div>`;
  document.body.appendChild(wrap);
  const prevFocus = document.activeElement;
  let map = null, marker = null, pt = start ? { lat: start.lat, lon: start.lon } : null;
  const finish = v => { map && map.remove(); wrap.remove(); document.removeEventListener('keydown', onKey); prevFocus && prevFocus.focus && prevFocus.focus(); done(v); };
  const onKey = e => { if (e.key === 'Escape') finish(null); };
  document.addEventListener('keydown', onKey);
  wrap.querySelector('#pfm-x').addEventListener('click', () => finish(null));
  wrap.querySelector('#pfm-ok').addEventListener('click', () => finish(pt));
  wrap.querySelector('#pfm-x').focus();
  pfLoadMapLib().then(ml => {
    map = new ml.Map({ container: 'pfm-canvas', style: 'https://tiles.openfreemap.org/styles/positron', center: pt ? [pt.lon, pt.lat] : [0, 25], zoom: pt ? 9 : 1.4, attributionControl: { compact: true } });
    map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    const place = (lat, lon) => {
      pt = { lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(((lon + 540) % 360 - 180) * 1e6) / 1e6 };
      if (!marker) marker = new ml.Marker({ color: '#171717', draggable: true }).setLngLat([pt.lon, pt.lat]).addTo(map).on('dragend', () => { const q = marker.getLngLat(); place(q.lat, q.lng); });
      else marker.setLngLat([pt.lon, pt.lat]);
      wrap.querySelector('#pfm-pos').textContent = `${pt.lat.toFixed(4)}°, ${pt.lon.toFixed(4)}°`;
      wrap.querySelector('#pfm-ok').disabled = false;
    };
    if (pt) place(pt.lat, pt.lon);
    map.on('click', e => place(e.lngLat.lat, e.lngLat.lng));
  }).catch(() => { wrap.querySelector('#pfm-canvas').innerHTML = `<p class="pf-warn" style="padding:20px">${pfEsc(T.offline)}</p>`; });
}
