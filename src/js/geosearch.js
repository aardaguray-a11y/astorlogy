// Birthplace search with swappable providers. Every provider returns the same shape:
//   { name, detail, cc, lat, lon, kind, source }
// To add or replace a provider: write one entry in GEO_PROVIDERS and allow it in the Worker (worker/src/index.js).
//
// With GEO_WORKER set, requests go through our Cloudflare Worker, which holds the keys, hides the
// user's IP address and enforces hard daily limits. Without it (local demo), only the keyless
// Photon service is used, directly.

export const GEO_CONFIG = {
  worker: 'https://astro-geo.aardaguray.workers.dev',   // our Cloudflare Worker (free plan); '' = keyless Photon direct
  primary: 'geoapify',                // first search when the Worker is live
  wider: ['geonames', 'photon'],      // "Search more widely"
  keyless: 'photon'                   // used when there is no Worker
};

const GEO_KIND = {
  country: 'country', state: 'region', county: 'region', city: 'town', town: 'town', village: 'village', hamlet: 'village',
  locality: 'village', suburb: 'district', district: 'district', neighbourhood: 'district', quarter: 'district',
  street: 'street', building: 'address', house: 'address', amenity: 'place', postcode: 'postcode', island: 'island', islet: 'island'
};
const geoJoin = (...xs) => [...new Set(xs.filter(Boolean))].join(', ');

export const GEO_PROVIDERS = {
  geoapify: {
    credit: 'Geoapify · © OpenStreetMap contributors',
    search: (q, lang) => ['search', { p: 'geoapify', q, lang }],
    reverse: (lat, lon, lang) => ['reverse', { p: 'geoapify', lat, lon, lang }],
    parse: j => (j.results || []).map(r => {
      const street = r.street ? geoJoin(r.street + (r.housenumber ? ' ' + r.housenumber : '')) : '';
      const name = r.result_type === 'street' || r.result_type === 'building' ? (street || r.name) : (r.name || r.city || r.village || r.town || r.county || r.state || r.country);
      return { name, detail: geoJoin(r.result_type === 'building' || r.result_type === 'street' ? (r.city || r.village || r.town) : '', r.suburb && r.suburb !== name ? r.suburb : '', r.city && r.city !== name ? r.city : '', r.county !== name ? r.county : '', r.state !== name ? r.state : '', r.country !== name ? r.country : ''),
        cc: (r.country_code || '').toUpperCase(), lat: r.lat, lon: r.lon, kind: GEO_KIND[r.result_type] || 'place', source: 'geoapify' };
    })
  },
  geonames: {
    credit: 'GeoNames (CC BY 4.0)',
    search: (q, lang) => ['search', { p: 'geonames', q, lang }],
    parse: j => (j.geonames || []).map(r => ({
      name: r.name, detail: geoJoin(r.adminName2 !== r.name ? r.adminName2 : '', r.adminName1 !== r.name ? r.adminName1 : '', r.countryName),
      cc: (r.countryCode || '').toUpperCase(), lat: +r.lat, lon: +r.lng,
      kind: r.fcl === 'P' ? 'town' : r.fcode && r.fcode.startsWith('ISL') ? 'island' : r.fcl === 'A' ? 'region' : 'place', source: 'geonames'
    }))
  },
  photon: {
    credit: 'Photon by Komoot · © OpenStreetMap contributors',
    direct: {
      search: (q, lang) => `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8${['en', 'de', 'fr'].includes(lang) ? '&lang=' + lang : ''}`,
      reverse: (lat, lon) => `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`
    },
    search: (q, lang) => ['search', { p: 'photon', q, lang }],
    reverse: (lat, lon, lang) => ['reverse', { p: 'photon', lat, lon, lang }],
    parse: j => (j.features || []).map(f => {
      const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
      const street = p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '';
      const name = p.name || street || p.city || p.county || p.state || p.country;
      return { name, detail: geoJoin(p.name && street !== name ? street : '', p.district !== name ? p.district : '', p.city !== name ? p.city : '', p.county !== name ? p.county : '', p.state !== name ? p.state : '', p.country !== name ? p.country : ''),
        cc: (p.countrycode || '').toUpperCase(), lat, lon, kind: GEO_KIND[p.osm_value] || GEO_KIND[p.type] || 'place', source: 'photon' };
    })
  }
};

function geoUrl(prov, kind, args) {
  const P = GEO_PROVIDERS[prov];
  if (!GEO_CONFIG.worker) {
    if (!P.direct || !P.direct[kind]) return null;
    return P.direct[kind](...args);
  }
  const [route, params] = P[kind](...args);
  const u = new URL(route, GEO_CONFIG.worker.replace(/\/?$/, '/'));
  for (const [k, v] of Object.entries(params)) if (v != null && v !== '') u.searchParams.set(k, v);
  return u.toString();
}

async function geoCall(prov, kind, args, signal) {
  const url = geoUrl(prov, kind, args);
  if (!url) return [];
  const r = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (r.status === 429) throw Object.assign(new Error('limit'), { code: 'limit' });
  if (!r.ok) throw new Error('search ' + r.status);
  return GEO_PROVIDERS[prov].parse(await r.json()).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lon) && x.name);
}

// Drop near-duplicates (same name within ~2 km) that come back from several sources.
function geoDedupe(list) {
  const out = [];
  for (const x of list) if (!out.some(y => y.name === x.name && Math.abs(y.lat - x.lat) < 0.02 && Math.abs(y.lon - x.lon) < 0.02)) out.push(x);
  return out;
}

export function geoActive() { return GEO_CONFIG.worker ? GEO_CONFIG.primary : GEO_CONFIG.keyless; }
export function geoCanWiden() { return !!GEO_CONFIG.worker; }
export function geoCredit(src) { return (GEO_PROVIDERS[src] || GEO_PROVIDERS[geoActive()]).credit; }

// If the primary provider is unavailable (not configured, daily cap reached, upstream down),
// fall back to the keyless provider through the same Worker, so search never just stops.
async function withFallback(kind, args, signal) {
  const order = [...new Set([geoActive(), GEO_CONFIG.keyless])];
  let err;
  for (const prov of order) {
    try { return await geoCall(prov, kind, args, signal); }
    catch (e) { if (signal && signal.aborted) throw e; err = e; }
  }
  throw err;
}

export async function searchPlaces(q, lang, signal) {
  q = q.trim();
  if (q.length < 2) return [];
  return geoDedupe(await withFallback('search', [q, lang], signal));
}
export async function searchWider(q, lang, signal) {
  const res = await Promise.allSettled(GEO_CONFIG.wider.map(p => geoCall(p, 'search', [q.trim(), lang], signal)));
  return geoDedupe(res.flatMap(r => r.status === 'fulfilled' ? r.value : []));
}
export async function reversePlace(lat, lon, lang, signal) {
  try { return (await withFallback('reverse', [lat, lon, lang], signal))[0] || null; } catch { return null; }
}

// Accepts "40.4168, -3.7038", "40.4168 N 3.7038 W", "40°25'0.5\"N 3°42'13.7\"W".
export function parseCoords(s) {
  const t = s.trim().replace(/[,;]/g, ' ').replace(/[º˚]/g, '°').replace(/[′’']/g, "'").replace(/[″”"]|''/g, '"');
  const parts = t.match(/[-+]?\d+(?:\.\d+)?\s*°?\s*(?:\d+(?:\.\d+)?\s*'\s*)?(?:\d+(?:\.\d+)?\s*"\s*)?\s*[NSEWnsewOo]?/g);
  if (!parts || parts.length !== 2) return null;
  const val = p => {
    const hemi = (p.match(/[NSEWnsewOo]$/) || [''])[0].toUpperCase();
    const nums = p.match(/[-+]?\d+(?:\.\d+)?/g).map(Number);
    let v = Math.abs(nums[0]) + (nums[1] || 0) / 60 + (nums[2] || 0) / 3600;
    if (nums[0] < 0 || p.trim().startsWith('-') || hemi === 'S' || hemi === 'W' || hemi === 'O') v = -v;
    return { v, hemi: hemi === 'O' ? 'W' : hemi };
  };
  let [a, b] = parts.map(val);
  if ((a.hemi === 'E' || a.hemi === 'W') && (b.hemi === 'N' || b.hemi === 'S' || !b.hemi)) [a, b] = [b, a];
  if (Math.abs(a.v) > 90 || Math.abs(b.v) > 180) return null;
  return { lat: Math.round(a.v * 1e6) / 1e6, lon: Math.round(b.v * 1e6) / 1e6 };
}
