// Build the app's coordinate -> time-zone lookup from timezone-boundary-builder
// (via the geo-tz package, full "all" dataset: keeps zones that differed before 1970).
//
//   node tools/build_tzgeo.cjs
//
// Needs network (npm). Writes:
//   assets/tzgeo/index.json   quadtree: each leaf is either a list of zone indices or [-(offset+1), length]
//                             into the bundle named by the first 6 letters of the leaf's path
//   assets/tzgeo/b/<6 letters>.bin   polygon chunks in a small varint format (see src/js/tzgeo.js)
// Coordinates are quantised to 1e-5 degrees (about 1 m).
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const GEO_TZ = '8.1.11';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tzgeo-'));
cp.execSync(`npm init -y >/dev/null && npm i --silent geo-tz@${GEO_TZ} geobuf@3 pbf@3`, { cwd: tmp, stdio: 'inherit' });
const req = m => require(path.join(tmp, 'node_modules', m));
const geobuf = req('geobuf'), Pbf = req('pbf');
const data = path.join(tmp, 'node_modules', 'geo-tz', 'data');
const idx = JSON.parse(fs.readFileSync(path.join(data, 'timezones.geojson.index.json')));
const fd = fs.openSync(path.join(data, 'timezones.geojson.geo.dat'), 'r');
const OUT = path.join(__dirname, '..', 'assets', 'tzgeo');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'b'), { recursive: true });

const zoneIx = new Map(idx.timezones.map((z, i) => [z, i]));
const Q = 1e5;
function varint(arr, n) { while (n >= 128) { arr.push((n % 128) + 128); n = Math.floor(n / 128); } arr.push(n); }
const zz = n => n >= 0 ? 2 * n : -2 * n - 1;
function encodeChunk(fc) {
  const a = [];
  varint(a, fc.features.length);
  for (const f of fc.features) {
    varint(a, zoneIx.get(f.properties.tzid));
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null;
    if (!polys) throw new Error('unexpected geometry ' + g.type);
    varint(a, polys.length);
    for (const rings of polys) {
      varint(a, rings.length);
      for (const ring of rings) {
        varint(a, ring.length);
        let px = 0, py = 0;
        for (const [x, y] of ring) {
          const qx = Math.round(x * Q), qy = Math.round(y * Q);
          varint(a, zz(qx - px)); varint(a, zz(qy - py)); px = qx; py = qy;
        }
      }
    }
  }
  return Buffer.from(a);
}

const bundles = new Map();
function walk(node, p) {
  if (node && node.pos >= 0 && node.len) {
    const b = Buffer.alloc(node.len); fs.readSync(fd, b, 0, node.len, node.pos);
    const enc = encodeChunk(geobuf.decode(new Pbf(b)));
    const key = p.slice(0, 6);
    const list = bundles.get(key) || []; bundles.set(key, list);
    const off = list.reduce((s, x) => s + x.length, 0);
    list.push(enc);
    return [-(off + 1), enc.length];             // negative first value marks a chunk leaf
  }
  if (Array.isArray(node)) return node;               // leaf: zone indices
  if (node && typeof node === 'object') {
    const o = {};
    for (const k of Object.keys(node)) o[k] = walk(node[k], p + k);
    return o;
  }
  return node;
}
const tree = walk(idx.lookup, '');
let total = 0;
for (const [k, list] of bundles) { const buf = Buffer.concat(list); total += buf.length; fs.writeFileSync(path.join(OUT, 'b', k + '.bin'), buf); }
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ source: `timezone-boundary-builder via geo-tz ${GEO_TZ} (all)`, q: Q, zones: idx.timezones, tree }));
console.log('bundles', bundles.size, 'bytes', total);
