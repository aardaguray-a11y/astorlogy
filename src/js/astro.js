// Astronomy layer: every position here is calculated with Astronomy Engine
// (MIT, ~1 arcminute). Western tropical zodiac: longitudes are measured from
// the true equinox of date on the true ecliptic of date.

const A = globalThis.Astronomy;

export const PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const ELEMENT = ['fire', 'earth', 'air', 'water'];
export const MODE = ['cardinal', 'fixed', 'mutable'];

// Orb thresholds, documented in one place. Prototype values: validate before production.
// Rulebook orb policy (approved 2026-12-17). The daily horizon has two tiers:
// primary transits can lead the Glance; secondary ones may only enrich it and never trigger notifications.
export const ORBS = {
  natal: { conj: 8, opp: 8, tri: 7, sq: 7, sex: 4.5, luminaryBonus: 2 },
  daily: { Moon: 3, fast: 1, slow: 1 },        // primary tier
  dailyWide: { Moon: 4, fast: 2, slow: 2 },    // secondary tier: context only
  weekly: { Moon: 0, fast: 2, slow: 0 },       // Sun, Mercury, Venus, Mars to natal points
  annual: { Moon: 0, fast: 0, slow: 2 },       // Jupiter to Pluto to natal points
  lunation: 3,                                 // New/Full Moon or eclipse on a natal point
  intraday: { Moon: 1, fast: 1, slow: 0 }      // notifications: tight
};
export const ASPECTS = [
  { id: 'conj', angle: 0, nature: 'blend' },
  { id: 'sex', angle: 60, nature: 'flow' },
  { id: 'sq', angle: 90, nature: 'strain' },
  { id: 'tri', angle: 120, nature: 'flow' },
  { id: 'opp', angle: 180, nature: 'strain' }
];

const rad = Math.PI / 180, deg = 180 / Math.PI;
export const norm = x => ((x % 360) + 360) % 360;
export const sep = (a, b) => { const d = Math.abs(norm(a - b)); return d > 180 ? 360 - d : d; };
export const signOf = lon => Math.floor(norm(lon) / 30);
export const degIn = lon => norm(lon) % 30;

// Geocentric apparent ecliptic longitude of date (tropical).
export function longitude(body, date) {
  const t = A.MakeTime(date);
  if (body === 'Sun') return A.SunPosition(t).elon;
  if (body === 'Moon') return A.EclipticGeoMoon(t).lon;
  return A.Ecliptic(A.GeoVector(A.Body[body], t, true)).elon;
}

export function positions(date) {
  const out = {};
  const later = new Date(date.getTime() + 3600e3);
  for (const p of PLANETS) {
    const lon = longitude(p, date);
    let speed = norm(longitude(p, later) - lon); if (speed > 180) speed -= 360;
    out[p] = { lon, speed: speed * 24, retro: speed < 0 && p !== 'Sun' && p !== 'Moon' };
  }
  return out;
}

// ---------- Angles and houses ----------
function frame(date, lat, lon) {
  const t = A.MakeTime(date);
  const eps = A.e_tilt(t).tobl;            // true obliquity, degrees
  const ramc = norm(A.SiderealTime(t) * 15 + lon); // local apparent sidereal time, degrees
  return { eps, ramc, lat };
}
const raToLon = (ra, eps) => norm(Math.atan2(Math.sin(ra * rad), Math.cos(ra * rad) * Math.cos(eps * rad)) * deg);

export function angles(date, lat, lon) {
  const { eps, ramc } = frame(date, lat, lon);
  const r = ramc * rad, e = eps * rad, f = lat * rad;
  const mc = raToLon(ramc, eps);
  let asc = norm(Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(e) + Math.tan(f) * Math.sin(e))) * deg);
  // The Ascendant must sit on the eastern side of the MC.
  if (norm(asc - mc) > 180) asc = norm(asc + 180);
  return { asc, mc, ramc, eps };
}

function placidus(date, lat, lon) {
  const { asc, mc, ramc, eps } = angles(date, lat, lon);
  // Inside the polar circles (|lat| >= 90° − obliquity) Placidus is undefined; the caller falls back to Porphyry,
  // as Swiss Ephemeris does. Rarer failures just outside them are caught by the checks below.
  if (Math.abs(lat) >= 90 - eps) return null;
  const f = lat * rad, e = eps * rad;
  const cusp = (fraction, above) => {
    let ra = above ? norm(ramc + 90 * fraction) : norm(ramc + 180 - 90 * fraction);
    for (let i = 0; i < 60; i++) {
      const l = raToLon(ra, eps);
      const dec = Math.asin(Math.sin(e) * Math.sin(l * rad));
      const x = Math.tan(f) * Math.tan(dec);
      if (Math.abs(x) >= 1) return NaN;
      const ad = Math.asin(x) * deg;
      const next = above ? norm(ramc + fraction * (90 + ad)) : norm(ramc + 180 - fraction * (90 - ad));
      if (sep(next, ra) < 1e-7) { ra = next; break; }
      ra = next;
    }
    return raToLon(ra, eps);
  };
  const c11 = cusp(1 / 3, true), c12 = cusp(2 / 3, true), c2 = cusp(2 / 3, false), c3 = cusp(1 / 3, false);
  const c = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12];
  if (c.some(Number.isNaN)) return null;
  // Sanity: cusps must run in zodiacal order.
  for (let i = 0; i < 12; i++) { const d = norm(c[(i + 1) % 12] - c[i]); if (d <= 0 || d >= 180) return null; }
  return c;
}

function porphyry(date, lat, lon) {
  const { asc, mc } = angles(date, lat, lon);
  const ic = norm(mc + 180), dsc = norm(asc + 180);
  const q = (a, b) => { const d = norm(b - a); return [a, norm(a + d / 3), norm(a + 2 * d / 3)]; };
  return [...q(asc, ic), ...q(ic, dsc), ...q(dsc, mc), ...q(mc, asc)];
}

function wholeSign(date, lat, lon) {
  const { asc } = angles(date, lat, lon);
  const first = signOf(asc) * 30;
  return Array.from({ length: 12 }, (_, i) => norm(first + i * 30));
}

// Returns { system actually used, requested, fellBack, cusps }.
export function houses(date, lat, lon, requested = 'placidus') {
  if (requested === 'wholesign') return { system: 'wholesign', requested, fellBack: false, cusps: wholeSign(date, lat, lon) };
  if (requested === 'porphyry') return { system: 'porphyry', requested, fellBack: false, cusps: porphyry(date, lat, lon) };
  const p = placidus(date, lat, lon);
  if (p) return { system: 'placidus', requested, fellBack: false, cusps: p };
  return { system: 'porphyry', requested, fellBack: true, cusps: porphyry(date, lat, lon) };
}

export function houseOf(lon, cusps) {
  for (let i = 0; i < 12; i++) {
    const a = cusps[i], b = cusps[(i + 1) % 12];
    if (norm(lon - a) < norm(b - a)) return i + 1;
  }
  return 1;
}

// ---------- Aspects ----------
const LUMINARY = new Set(['Sun', 'Moon']);
export function natalAspects(points) {
  const names = Object.keys(points), out = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = names[i], b = names[j];
    if ((a === 'Asc' && b === 'MC') || (a === 'MC' && b === 'Asc')) continue;
    const s = sep(points[a], points[b]);
    for (const asp of ASPECTS) {
      let orb = ORBS.natal[asp.id];
      if (LUMINARY.has(a) || LUMINARY.has(b)) orb += asp.id === 'sex' ? 1 : ORBS.natal.luminaryBonus;
      if (a === 'Asc' || a === 'MC' || b === 'Asc' || b === 'MC') orb -= 2;
      const o = Math.abs(s - asp.angle);
      if (o <= orb) { out.push({ a, b, type: asp.id, nature: asp.nature, orb: o }); break; }
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// ---------- Natal chart ----------
export function natalChart(utc, lat, lon, opts = {}) {
  const pos = positions(utc);
  const chart = { utc, lat, lon, timeKnown: opts.timeKnown !== false, planets: pos, points: {} };
  for (const p of PLANETS) chart.points[p] = pos[p].lon;
  if (chart.timeKnown) {
    const an = angles(utc, lat, lon);
    chart.asc = an.asc; chart.mc = an.mc;
    chart.points.Asc = an.asc; chart.points.MC = an.mc;
    chart.houses = houses(utc, lat, lon, opts.houseSystem || 'placidus');
    chart.placement = {};
    for (const p of PLANETS) chart.placement[p] = houseOf(pos[p].lon, chart.houses.cusps);
  } else {
    // Without a birth time the Moon can be anywhere within roughly ±6.5° of its noon position.
    const m0 = longitude('Moon', new Date(utc.getTime() - 12 * 3600e3));
    const m1 = longitude('Moon', new Date(utc.getTime() + 12 * 3600e3));
    chart.moonRange = [m0, m1];
  }
  chart.aspects = natalAspects(chart.points);
  if (!chart.timeKnown) {
    // Without a birth time the Moon could be anywhere in its range for the day. A Moon aspect is certain only if it
    // holds at both ends of that range (and at noon); if it holds somewhere in the range it is marked possible.
    const asp = natalAspects;
    const at = lon => asp({ ...chart.points, Moon: lon }).filter(x => x.a === 'Moon' || x.b === 'Moon');
    const key = x => [x.a, x.b].sort().join('-') + x.type;
    const sets = [chart.moonRange[0], chart.points.Moon, chart.moonRange[1]].map(l => new Set(at(l).map(key)));
    const span = norm(chart.moonRange[1] - chart.moonRange[0]);
    const seen = new Map();
    for (let k = 0; k <= 24; k++) for (const x of at(chart.moonRange[0] + span * k / 24)) seen.set(key(x), seen.get(key(x)) || x);
    chart.aspects = chart.aspects.filter(x => x.a !== 'Moon' && x.b !== 'Moon');
    for (const [k, x] of seen) chart.aspects.push(sets.every(s => s.has(k)) ? x : { ...x, possible: true });
    chart.aspects.sort((x, y) => x.orb - y.orb);
  }
  return chart;
}

// ---------- Transits ----------
const SLOW = new Set(['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']);
function orbFor(body, horizon) {
  const o = ORBS[horizon];
  return body === 'Moon' ? o.Moon : SLOW.has(body) ? o.slow : o.fast;
}

// Find transits active during [start, end) and the time each is exact (bisection on the
// signed distance from the exact aspect angle).
export function transits(chart, start, end, horizon = 'daily') {
  // Angles are left out when the birth clock is uncertain: they move about 30° per two hours.
  const natalNames = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Asc', 'MC'].filter(n => chart.points[n] != null && !(chart.anglesUncertain && (n === 'Asc' || n === 'MC')));
  const steps = 24, dt = (end - start) / steps;
  const samples = [];
  for (let i = 0; i <= steps; i++) {
    const d = new Date(start.getTime() + i * dt);
    const s = {};
    for (const p of PLANETS) s[p] = longitude(p, d);
    samples.push({ d, s });
  }
  const out = [];
  for (const tp of PLANETS) for (const np of natalNames) for (const asp of ASPECTS) {
    if (!chart.timeKnown && np === 'Moon') continue;
    if (orbFor(tp, horizon) <= 0) continue;
    const target = chart.points[np];
    const f = lon => {
      // signed angular offset from the nearest exact configuration
      const raw = norm(lon - target);
      const d1 = raw - asp.angle, d2 = raw - (360 - asp.angle);
      const pick = Math.abs(d1) <= Math.abs(d2) ? d1 : d2;
      return pick > 180 ? pick - 360 : pick < -180 ? pick + 360 : pick;
    };
    const maxOrb = orbFor(tp, horizon);
    let best = null;
    for (let i = 0; i < samples.length; i++) {
      const o = Math.abs(f(samples[i].s[tp]));
      if (!best || o < best.orb) best = { orb: o, i };
    }
    if (best.orb > maxOrb) continue;
    // exact time inside the window?
    let exact = null;
    for (let i = 0; i < samples.length - 1; i++) {
      const a = f(samples[i].s[tp]), b = f(samples[i + 1].s[tp]);
      if (Math.sign(a) !== Math.sign(b) && Math.abs(a - b) < 10) {
        let lo = samples[i].d.getTime(), hi = samples[i + 1].d.getTime(), fa = a;
        for (let k = 0; k < 30; k++) {
          const mid = (lo + hi) / 2, fm = f(longitude(tp, new Date(mid)));
          if (Math.sign(fm) === Math.sign(fa)) { lo = mid; fa = fm; } else hi = mid;
        }
        exact = new Date((lo + hi) / 2); break;
      }
    }
    out.push({ t: tp, n: np, type: asp.id, nature: asp.nature, orb: best.orb, maxOrb, exact, at: samples[best.i].d });
  }
  return out;
}

export function moonPhase(date) {
  const a = A.MoonPhase(A.MakeTime(date));
  const illum = A.Illumination(A.Body.Moon, A.MakeTime(date)).phase_fraction;
  return { angle: a, illum };
}

export function heliocentric(date) {
  const t = A.MakeTime(date);
  const out = {};
  for (const p of ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']) {
    const v = A.HelioVector(A.Body[p], t);
    const ec = A.Ecliptic(v);
    out[p] = { lon: ec.elon, dist: Math.hypot(v.x, v.y, v.z) };
  }
  return out;
}

export function constellationOf(body, date) {
  const t = A.MakeTime(date);
  const eq = A.Equator(A.Body[body], t, new A.Observer(0, 0, 0), false, true);
  return A.Constellation(eq.ra, eq.dec).name;
}
