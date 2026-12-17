// The celestial instrument: today's real geocentric positions on a turnable zodiac ring.
// Each day the arrangement is different, so the ring is the day's "sky fingerprint".
import { norm } from './astro.js';
import { SIGN_GLYPH } from './i18n.js';

const VS = '\uFE0E';
const DIMG = { Sun: 'sun', Mercury: 'mercury', Venus: 'venus', Mars: 'mars', Saturn: 'saturn', Uranus: 'uranus', Neptune: 'neptune', Pluto: 'pluto' };
const DSIZE = { Sun: 34, Moon: 24, Mercury: 14, Venus: 18, Mars: 16, Jupiter: 26, Saturn: 19, Uranus: 17, Neptune: 17, Pluto: 12 };
const DBODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const DR = 170, DLANES = [134, 104, 74];
const df = n => n.toFixed(1);

function dMoon(x, y, r, phase, uid) {
  // phase: 0 new, 180 full; lit limb on the right while waxing (northern view). Shadowed disc, then the sunlit part in texture.
  const a = phase * Math.PI / 180, k = Math.cos(a), waxing = phase < 180, rx = Math.abs(k) * r;
  const sl = waxing ? 1 : 0, st = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  return `<circle cx="${df(x)}" cy="${df(y)}" r="${r}" fill="#55554f"/><path d="M${df(x)} ${df(y - r)} A${r} ${r} 0 0 ${sl} ${df(x)} ${df(y + r)} A${df(rx)} ${r} 0 0 ${st} ${df(x)} ${df(y - r)}Z" fill="url(#mp-${uid})"/>`;
}

// opts: { pos: {Body: {lon}}, rot, phase, hero, natal: {lon, glyph}, uid }
// Geometry is drawn once at rot 0 inside a group that turns; glyphs and planets sit in "upright" groups that
// counter-turn, so turning the instrument only rewrites a few transforms (turnDial), never the markup.
export function dialSVG(o) {
  const { pos, rot = 0, phase = 180, hero = null, natal = null, uid = 'd' } = o;
  const P = lon => { const a = lon * Math.PI / 180; return [Math.cos(a), -Math.sin(a)]; };
  const up = (x, y, inner, cls = '') => `<g class="up ${cls}" data-x="${df(x)}" data-y="${df(y)}" transform="translate(${df(x)} ${df(y)}) rotate(${df(rot)})">${inner}</g>`;
  const s = [];
  s.push(`<defs><pattern id="jp-${uid}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="assets/img/jupiter-map.webp" x="-.5" width="2" height="1" preserveAspectRatio="none"/></pattern><pattern id="mp-${uid}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="assets/img/moon-map.webp" x="-.5" width="2" height="1" preserveAspectRatio="none"/></pattern><radialGradient id="js-${uid}" r=".5"><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".35"/></radialGradient></defs>`);
  s.push(`<g class="d-rot" transform="rotate(${df(-rot)})">`);
  s.push(`<circle class="d-out" r="${DR + 14}"/><circle class="d-in" r="${DR - 14}"/>`);
  for (let d = 0; d < 360; d += 5) {
    const [c, n] = P(d), l = d % 30 === 0 ? 11 : d % 10 === 0 ? 6 : 3.5;
    s.push(`<line class="d-tick${d % 30 ? '' : ' major'}" x1="${df((DR + 14) * c)}" y1="${df((DR + 14) * n)}" x2="${df((DR + 14 - l) * c)}" y2="${df((DR + 14 - l) * n)}"/>`);
  }
  SIGN_GLYPH.forEach((g, i) => { const [c, n] = P(i * 30 + 15); s.push(up((DR + 30) * c, (DR + 30) * n, `<text class="d-sign">${g}${VS}</text>`)); });
  // bodies, spread into lanes so close neighbours never collide
  const list = DBODIES.filter(b => pos[b]).map(b => ({ b, lon: pos[b].lon })).sort((a, b) => a.lon - b.lon);
  // greedy: each body takes the outermost lane where it clears everything already placed (Saturn's rings need more room)
  const gap = (a, b) => { const d = norm(a - b); return Math.min(d, 360 - d); };
  const need = (a, b) => 14 + (a.b === 'Saturn' || b.b === 'Saturn' ? 9 : 0);
  list.forEach((it, i) => {
    const placed = list.slice(0, i);
    const score = l => Math.min(360, ...placed.filter(o => o.lane === l).map(o => gap(o.lon, it.lon) - need(o, it)));
    it.lane = [0, 1, 2].find(l => score(l) >= 0) ?? [0, 1, 2].reduce((m, l) => score(l) > score(m) ? l : m, 0);
  });
  list.forEach(it => { const [c, n] = P(it.lon); it.c = c; it.n = n; it.r = DLANES[it.lane]; it.z = DSIZE[it.b]; });
  for (const it of list) s.push(`<line class="d-lead" x1="${df((DR - 14) * it.c)}" y1="${df((DR - 14) * it.n)}" x2="${df((it.r + it.z / 2 + 2) * it.c)}" y2="${df((it.r + it.z / 2 + 2) * it.n)}"/>`);
  // the natal point today's headline is about, and the chord from the planet touching it
  const h = list.find(it => it.b === hero);
  if (natal) {
    const [c, n] = P(natal.lon);
    if (h) s.push(`<line class="d-chord" x1="${df(h.r * h.c)}" y1="${df(h.r * h.n)}" x2="${df((DR - 16) * c)}" y2="${df((DR - 16) * n)}"/>`);
    s.push(`<line class="d-natal" x1="${df((DR + 14) * c)}" y1="${df((DR + 14) * n)}" x2="${df((DR - 16) * c)}" y2="${df((DR - 16) * n)}"/>`);
    s.push(up((DR - 30) * c, (DR - 30) * n, `<text class="d-natlab">${natal.glyph}${VS}</text>`));
  }
  for (const it of list) {
    const z = it.z;
    let art;
    if (it.b === 'Moon') art = dMoon(0, 0, z / 2, phase, uid);
    else if (it.b === 'Jupiter') art = `<circle r="${z / 2}" fill="url(#jp-${uid})"/><circle r="${z / 2}" fill="url(#js-${uid})"/>`;
    else if (it.b === 'Saturn') art = `<image href="assets/img/saturn.webp" x="${df(-z * 1.27)}" y="${df(-z / 2)}" width="${df(z * 2.54)}" height="${z}"/>`;
    else art = `<image href="assets/img/${DIMG[it.b]}.webp" x="${df(-z / 2)}" y="${df(-z / 2)}" width="${z}" height="${z}"/>`;
    if (it.b === hero) art += `<circle class="d-hero" r="${z / 2 + 6}"/>`;
    s.push(up(it.r * it.c, it.r * it.n, art, 'd-body'));
  }
  s.push('</g>');
  return s.join('');
}

// Turn an instrument already on screen: one transform for the ring, one per upright glyph or planet.
export function turnDial(svg, rot) {
  const g = svg.querySelector('.d-rot'); if (!g) return;
  g.setAttribute('transform', `rotate(${df(-rot)})`);
  for (const u of g.querySelectorAll('.up')) u.setAttribute('transform', `translate(${u.dataset.x} ${u.dataset.y}) rotate(${df(rot)})`);
}

// Rotation that puts a longitude at twelve o'clock.
export const rotFor = lon => 90 - lon;

// Turn by hand: 1:1 tracking, momentum projection on release, spring settle. Interruptible at any moment.
export function attachDial(box, { get, set, reset }) {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let v = 0, target = 0, raf = 0, drag = null, hist = [];
  const angle = e => { const r = box.getBoundingClientRect(); return Math.atan2(-(e.clientY - r.top - r.height / 2), e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  const spring = (damping = 0.86, response = 0.55) => {
    cancelAnimationFrame(raf);
    let t0 = performance.now(), rot = get();
    const k = (2 * Math.PI / response) ** 2, c = 4 * Math.PI * damping / response;
    const step = now => {
      let dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      while (dt > 0) { const h = Math.min(dt, 1 / 240); v += (-k * (rot - target) - c * v) * h; rot += v * h; dt -= h; }
      set(rot);
      if (Math.abs(rot - target) > 0.05 || Math.abs(v) > 0.5) raf = requestAnimationFrame(step); else set(target);
    };
    raf = requestAnimationFrame(step);
  };
  box.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    cancelAnimationFrame(raf); box.setPointerCapture(e.pointerId);
    drag = { a: angle(e), moved: 0 }; hist = [[e.timeStamp, get()]]; box.classList.add('grab');
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    let d = angle(e) - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    drag.a = angle(e); drag.moved += Math.abs(d);
    set(get() + d);
    hist.push([e.timeStamp, get()]); if (hist.length > 6) hist.shift();
  });
  const up = () => {
    if (!drag) return; drag = null; box.classList.remove('grab');
    const [ta, ra] = hist[0], [tb, rb] = hist[hist.length - 1];
    v = tb > ta + 1 ? (rb - ra) / (tb - ta) * 1000 : 0; // deg/s
    if (reduce()) { v = 0; return; }
    target = get() + (v / 1000) * 0.995 / (1 - 0.995);
    spring(Math.abs(v) > 200 ? 0.82 : 1);
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('dblclick', () => { v = 0; target = reset(); if (reduce()) set(target); else spring(1, 0.6); });
  box.addEventListener('keydown', e => {
    const step = e.key === 'ArrowLeft' ? 15 : e.key === 'ArrowRight' ? -15 : 0;
    if (e.key === 'Home') { e.preventDefault(); target = reset(); v = 0; reduce() ? set(target) : spring(1, 0.5); return; }
    if (!step) return; e.preventDefault(); v = 0; target = get() + step; reduce() ? set(target) : spring(1, 0.35);
  });
  return () => cancelAnimationFrame(raf);
}

// Share card ring: a fine degree scale around the corner planet, cropped with it by the card edges.
// The scale is turned so the planet's true ecliptic longitude points into the card (down-left), where it stays visible.
export function shareRing(lon, label) {
  const AIM = 225, rot = AIM - lon, R1 = 64, R2 = 72;
  const P = (d, r) => { const a = (d + rot) * Math.PI / 180; return [df(r * Math.cos(a)), df(-r * Math.sin(a))]; };
  const s = [`<circle class="r-line" r="${R2}"/><circle class="r-line faint" r="${R1}"/>`];
  for (let d = 0; d < 360; d += 2) {
    const l = d % 30 === 0 ? 9 : d % 10 === 0 ? 5.5 : d % 5 === 0 ? 3.5 : 2;
    const [x1, y1] = P(d, R2), [x2, y2] = P(d, R2 - l);
    s.push(`<line class="r-tick${d % 30 ? '' : ' major'}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  }
  // The marker's own sign is named by the position label, so its ring glyph (which would sit under the label) is left out.
  SIGN_GLYPH.forEach((g, i) => {
    if (i === Math.floor((((lon % 360) + 360) % 360) / 30)) return;
    const [x, y] = P(i * 30 + 15, R2 + 8); s.push(`<text class="r-sign" x="${x}" y="${y}">${g}${VS}</text>`);
  });
  const [ax, ay] = P(lon, R1 - 3), [bx, by] = P(lon, R2 + 4), [dx, dy] = P(lon, R2);
  s.push(`<line class="r-mark" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/><circle class="r-dot" cx="${dx}" cy="${dy}" r="2.4"/>`);
  const [tx, ty] = P(lon, R2 + 20);
  s.push(`<text class="r-lab" x="${tx}" y="${ty}">${label}</text>`);
  return `<svg class="sc-ring" viewBox="-130 -130 260 260" aria-hidden="true">${s.join('')}</svg>`;
}
