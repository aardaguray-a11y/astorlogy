// Birthplace search client: goes through the Worker, falls back to the keyless provider when the
// primary one is unavailable, and parses coordinates typed by hand.
//   node tests/geosearch.test.mjs
import assert from 'node:assert/strict';
const { searchPlaces, reversePlace, parseCoords, GEO_CONFIG } = await import(new URL('../src/js/geosearch.js', import.meta.url));
const seen = [];
const photonHit = { features: [{ geometry: { coordinates: [2.6502, 39.5696] }, properties: { name: 'Palma', countrycode: 'ES', osm_value: 'city', country: 'Spain' } }] };
globalThis.fetch = async (url) => {
  const u = new URL(url); seen.push(u.searchParams.get('p'));
  assert.equal(u.origin, new URL(GEO_CONFIG.worker).origin, 'all calls go through our Worker');
  if (u.searchParams.get('p') === 'geoapify') return new Response('{"error":"provider not configured"}', { status: 503 });
  return new Response(JSON.stringify(photonHit), { status: 200 });
};
assert.ok(GEO_CONFIG.worker.startsWith('https://'), 'Worker address set');
const r = await searchPlaces('Palma', 'es');
assert.deepEqual(seen, ['geoapify', 'photon']); assert.equal(r[0].name, 'Palma'); assert.equal(r[0].source, 'photon');
console.log('ok 1 falls back to Photon when Geoapify is unavailable');
seen.length = 0;
const rev = await reversePlace(39.5696, 2.6502, 'en');
assert.equal(rev.name, 'Palma'); assert.deepEqual(seen, ['geoapify', 'photon']);
console.log('ok 2 reverse lookup (map pin) falls back too');
const ac = new AbortController(); ac.abort();
globalThis.fetch = async () => { throw Object.assign(new Error('aborted'), { name: 'AbortError' }); };
await assert.rejects(searchPlaces('Palma', 'en', ac.signal)); console.log('ok 3 a cancelled search is not retried');
assert.deepEqual(parseCoords('40°25\'0.5"N 3°42\'13.7"W'), { lat: 40.416806, lon: -3.703806 });
assert.deepEqual(parseCoords('-33.8688, 151.2093'), { lat: -33.8688, lon: 151.2093 });
assert.equal(parseCoords('95, 10'), null);
console.log('ok 4 manual coordinates (DMS and decimal), out-of-range refused');
