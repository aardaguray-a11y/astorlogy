// Compares our static coordinate -> zone lookup with the geo-tz reference implementation.
// Usage: node tests/tzgeo.test.mjs [path to a node_modules dir that has geo-tz@8.1.11]
import fs from 'fs';
import { createRequire } from 'module';
import { zonesAt, setTzgeoFetcher } from '../src/js/tzgeo.js';
const root = new URL('..', import.meta.url).pathname;
setTzgeoFetcher(async (url, bin) => { const b = fs.readFileSync(root + url); return bin ? b.buffer.slice(b.byteOffset, b.byteOffset + b.length) : JSON.parse(b); });

const known = [
  [59.9139, 10.7522, 'Europe/Oslo'], [52.3676, 4.9041, 'Europe/Amsterdam'], [40.4168, -3.7038, 'Europe/Madrid'],
  [28.1235, -15.4363, 'Atlantic/Canary'], [16.7666, -3.0026, 'Africa/Bamako'], [12.0317, 39.0473, 'Africa/Addis_Ababa'],
  [-37.0675, -12.3105, 'Atlantic/St_Helena'], [30.7457, 120.4869, 'Asia/Shanghai'], [27.7172, 85.324, 'Asia/Kathmandu'],
  [76.4180, -82.8950, 'America/Iqaluit'], [39.7684, -86.1581, 'America/Indiana/Indianapolis'], [-27.1127, -109.3497, 'Pacific/Easter'],
  [-25.066, -130.1, 'Pacific/Pitcairn'], [-31.5553, 159.0821, 'Australia/Lord_Howe'], [1.8721, -157.4278, 'Pacific/Kiritimati'],
  [-43.95, -176.55, 'Pacific/Chatham'], [78.2232, 15.6267, 'Arctic/Longyearbyen'], [-13.8333, -171.75, 'Pacific/Apia'],
  [47.5615, -52.7126, 'America/St_Johns'], [-31.4201, -64.1888, 'America/Argentina/Cordoba'], [37.8882, -4.7794, 'Europe/Madrid'],
];
let bad = 0;
for (const [la, lo, want] of known) {
  const got = await zonesAt(la, lo);
  if (!got.includes(want)) { bad++; console.log('MISMATCH', la, lo, 'want', want, 'got', got); }
}
console.log(`known places: ${known.length - bad}/${known.length} ok`);

const nm = process.argv[2];
if (nm) {
  const ref = createRequire(nm + '/')('geo-tz/all');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let diff = 0; const N = 20000;
  for (let i = 0; i < N; i++) {
    const la = rnd() * 150 - 70, lo = rnd() * 360 - 180;
    const a = (await zonesAt(la, lo)).sort().join(), b = ref.find(la, lo).sort().join();
    if (a !== b) { diff++; if (diff < 10) console.log('DIFF', la.toFixed(5), lo.toFixed(5), a, '|', b); }
  }
  console.log(`random points: ${N - diff}/${N} identical to geo-tz`);
}
process.exit(bad ? 1 : 0);
