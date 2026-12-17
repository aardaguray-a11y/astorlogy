// Coordinates -> IANA time-zone id, entirely from our own static files (no outside service).
// Data: timezone-boundary-builder full dataset, built by tools/build_tzgeo.cjs into assets/tzgeo/.
// The full dataset keeps zones that only differ before 1970 (e.g. Oslo vs Berlin), which matters for birth charts.

const TZGEO_BASE = 'assets/tzgeo/';
let tzgeoIndex = null;
const tzgeoBundles = new Map();
let tzgeoFetch = (url, bin) => fetch(url).then(r => { if (!r.ok) throw new Error('tz data ' + r.status); return bin ? r.arrayBuffer() : r.json(); });
export function setTzgeoFetcher(fn) { tzgeoFetch = fn; }

async function tzgeoLoadIndex() {
  if (!tzgeoIndex) tzgeoIndex = tzgeoFetch(TZGEO_BASE + 'index.json', false);
  return tzgeoIndex;
}
async function tzgeoBundle(key) {
  if (!tzgeoBundles.has(key)) tzgeoBundles.set(key, tzgeoFetch(TZGEO_BASE + 'b/' + key + '.bin', true).then(b => new Uint8Array(b)));
  return tzgeoBundles.get(key);
}

// Decode one chunk: features -> {zone, polys: [[ring Float64Array(x,y,x,y...)]]}
function tzgeoDecode(bytes, q) {
  let p = 0;
  const v = () => { let n = 0, m = 1, b; do { b = bytes[p++]; n += (b & 127) * m; m *= 128; } while (b >= 128); return n; };
  const z = () => { const n = v(); return n % 2 ? -(n + 1) / 2 : n / 2; };
  const feats = [];
  for (let nf = v(); nf--;) {
    const zone = v(), polys = [];
    for (let np = v(); np--;) {
      const rings = [];
      for (let nr = v(); nr--;) {
        const n = v(), ring = new Float64Array(n * 2);
        let x = 0, y = 0;
        for (let i = 0; i < n; i++) { x += z(); y += z(); ring[2 * i] = x / q; ring[2 * i + 1] = y / q; }
        rings.push(ring);
      }
      polys.push(rings);
    }
    feats.push({ zone, polys });
  }
  return feats;
}

function tzgeoInRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function tzgeoInPoly(rings, x, y) {
  if (!tzgeoInRing(rings[0], x, y)) return false;
  for (let k = 1; k < rings.length; k++) if (tzgeoInRing(rings[k], x, y)) return false;
  return true;
}

// Nautical zones for open sea, as geo-tz does.
function tzgeoSea(lon) {
  const h = Math.round(lon / 15);
  return [h === 0 ? 'Etc/GMT' : `Etc/GMT${h > 0 ? '-' : '+'}${Math.abs(h)}`];
}

// Returns a list of zone ids (usually one; two in a few disputed areas).
export async function zonesAt(lat, lon) {
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) throw new Error('bad coordinates');
  const idx = await tzgeoLoadIndex();
  lat = Math.max(-89.9999, Math.min(89.9999, lat));
  lon = Math.max(-179.9999, Math.min(179.9999, lon));
  const box = { t: 89.9999, b: -89.9999, l: -179.9999, r: 179.9999, mlat: 0, mlon: 0 };
  let node = idx.tree, path = '';
  for (;;) {
    let k;
    if (lat >= box.mlat && lon >= box.mlon) { k = 'a'; box.b = box.mlat; box.l = box.mlon; }
    else if (lat >= box.mlat) { k = 'b'; box.b = box.mlat; box.r = box.mlon; }
    else if (lon < box.mlon) { k = 'c'; box.t = box.mlat; box.r = box.mlon; }
    else { k = 'd'; box.t = box.mlat; box.l = box.mlon; }
    path += k; node = node[k];
    if (!node) return tzgeoSea(lon);
    if (Array.isArray(node) && !(node[0] < 0)) return node.map(i => idx.zones[i]);
    if (Array.isArray(node)) {
      const off = -node[0] - 1, bundle = await tzgeoBundle(path.slice(0, 6));
      const feats = tzgeoDecode(bundle.subarray(off, off + node[1]), idx.q);
      const hits = [];
      for (const f of feats) if (f.polys.some(r => tzgeoInPoly(r, lon, lat))) hits.push(idx.zones[f.zone]);
      return hits.length ? [...new Set(hits)] : tzgeoSea(lon);
    }
    box.mlat = (box.t + box.b) / 2; box.mlon = (box.l + box.r) / 2;
  }
}
