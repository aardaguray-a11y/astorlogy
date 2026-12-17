// Birth time -> UTC with the full IANA history (including backzone), never a silent guess.
// Data: assets/tz/tzdb.json, built by tools/build_tz.py.

const TZDB_URL = 'assets/tz/tzdb.json';
let tzdbData = null;
let tzdbFetch = url => fetch(url).then(r => { if (!r.ok) throw new Error('tz data ' + r.status); return r.json(); });
export function setTzdbFetcher(fn) { tzdbFetch = fn; tzdbData = null; }
export function loadTzdb() { if (!tzdbData) tzdbData = tzdbFetch(TZDB_URL); return tzdbData; }

function tzdbZone(db, id) { return db.zones[id] || db.zones[db.links[id]] || null; }

// Offset type in force at a UTC instant (seconds).
function tzdbTypeAt(z, s) {
  let lo = 0, hi = z.t.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (z.t[m] <= s) { k = m; lo = m + 1; } else hi = m - 1; }
  return z.y[k < 0 ? 0 : z.i[k]];
}

export function fmtOffset(sec) {
  const s = sec < 0 ? '−' : '+', a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.floor(a % 3600 / 60), r = a % 60;
  return `UTC${s}${h}${m || r ? ':' + String(m).padStart(2, '0') : ''}${r ? ':' + String(r).padStart(2, '0') : ''}`;
}

// Periods where the zone's recorded rule is known not to describe every town's clock.
// Keyed by ISO country code of the birthplace; `before` is the first year we trust.
const TZ_UNCERTAIN = {
  US: { before: 1967, why: 'uniform' },   // Uniform Time Act (1966) took effect 1967; towns chose their own DST before it
  CA: { before: 1967, why: 'local' },
  CN: { before: 1949, why: 'local' },
  RU: { before: 1931, why: 'local' },
  MX: { before: 1932, why: 'local' },
  BR: { before: 1914, why: 'local' },
  IN: { before: 1948, why: 'local' }
};

/**
 * Resolve a local birth time at a place.
 * @returns {Promise<{zone, options: [{utc: Date, offset, abbr, dst}], kind: 'ok'|'ambiguous'|'gap',
 *           confidence: 'reliable'|'confirm'|'uncertain', reasons: string[]}>}
 * kind 'ambiguous': the clock showed this time twice (clocks went back). Ask which.
 * kind 'gap': this time never appeared on clocks (clocks jumped forward). Ask which reading was meant.
 */
export async function resolveBirthTime({ zone, y, m, d, hh, mm, lon, cc }) {
  const db = await loadTzdb();
  const z = tzdbZone(db, zone);
  if (!z) throw new Error('unknown time zone ' + zone);
  const wall = Date.UTC(y, m - 1, d, hh, mm) / 1000;
  const reasons = [];

  // Candidate offsets: anything in force within two days either side.
  const offs = new Set([tzdbTypeAt(z, wall - 172800)[0], tzdbTypeAt(z, wall + 172800)[0]]);
  for (let k = 0; k < z.t.length; k++) if (Math.abs(z.t[k] - wall) < 172800) offs.add(z.y[z.i[k]][0]);
  const fits = [...offs].map(o => ({ o, ty: tzdbTypeAt(z, wall - o) })).filter(c => c.ty[0] === c.o);

  let kind = 'ok', opts;
  if (fits.length === 1) opts = fits;
  else if (fits.length > 1) { kind = 'ambiguous'; opts = fits.sort((a, b) => b.o - a.o); }
  else {
    // Gap: offer the reading with the offset before the jump and the one after it.
    kind = 'gap';
    const before = tzdbTypeAt(z, wall - 172800), after = tzdbTypeAt(z, wall + 172800);
    opts = [before, after].map(ty => ({ o: ty[0], ty }));
  }

  let confidence = y >= 1970 ? 'reliable' : 'confirm';
  if (y < 1970) reasons.push(db.backzone.includes(zone) || db.backzone.includes(db.links[zone]) ? 'pre1970-backzone' : 'pre1970');

  // Before standard time: the zone only records its main city's mean time. Use the birthplace's own.
  if (opts.some(c => c.ty[2] === 'LMT') && typeof lon === 'number') {
    const own = Math.round(lon * 240);
    opts = opts.map(c => c.ty[2] === 'LMT' ? { o: own, ty: [own, 0, 'LMT'] } : c);
    confidence = 'uncertain'; reasons.push('lmt');
  }
  if (/^Etc\//.test(zone)) { confidence = 'uncertain'; reasons.push('sea'); }
  const rule = cc && TZ_UNCERTAIN[cc.toUpperCase()];
  if (rule && y < rule.before) { confidence = 'uncertain'; reasons.push(rule.why); }

  return {
    zone, kind, confidence, reasons, version: db.version,
    options: opts.map(c => ({ utc: new Date((wall - c.o) * 1000), offset: c.o, label: fmtOffset(c.o), abbr: c.ty[2], dst: !!c.ty[1] }))
  };
}

// Manual override: the user typed the offset from a birth certificate.
export function utcFromOffset({ y, m, d, hh, mm }, offsetSec) {
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - offsetSec * 1000);
}

// Xinjiang keeps two clocks: official Beijing time (UTC+8, with China's 1986-1991 summer time) and
// Xinjiang time (UTC+6), which many people use day to day. Birth records can be in either, so we ask.
// Before the People's Republic adopted Beijing time nationwide (1 Oct 1949) only the local record applies.
export const XINJIANG_ZONES = ['Asia/Urumqi', 'Asia/Kashgar'];
export function needsClockChoice(zone, { y, m, d }) {
  return XINJIANG_ZONES.includes(zone) && (y * 10000 + m * 100 + d) >= 19491001;
}
export async function resolveXinjiang(args) {
  const [beijing, local] = await Promise.all([
    resolveBirthTime({ ...args, zone: 'Asia/Shanghai' }),
    resolveBirthTime({ ...args, zone: 'Asia/Urumqi' })
  ]);
  return { beijing, local };
}
