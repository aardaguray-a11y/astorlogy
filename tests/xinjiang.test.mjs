// Xinjiang births: Beijing time vs Xinjiang time, with the historical offsets of each.
import fs from 'fs';
import { createRequire } from 'module';
import { needsClockChoice, resolveXinjiang, setTzdbFetcher } from '../src/js/tzdb.js';
import { zonesAt, setTzgeoFetcher } from '../src/js/tzgeo.js';
const root = new URL('..', import.meta.url).pathname;
setTzdbFetcher(async url => JSON.parse(fs.readFileSync(root + url)));
setTzgeoFetcher(async (url, bin) => { const b = fs.readFileSync(root + url); return bin ? b.buffer.slice(b.byteOffset, b.byteOffset + b.length) : JSON.parse(b); });
globalThis.Astronomy = createRequire(import.meta.url)(root + 'src/js/astronomy.min.js');
const { natalChart, transits } = await import(root + 'src/js/astro.js');

let pass = 0, fail = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); c ? pass++ : fail++; };
const at = s => { const [d, t] = s.split('T'); const [y, m, dd] = d.split('-').map(Number); const [hh, mm] = t.split(':').map(Number); return { y, m, d: dd, hh, mm }; };

for (const [name, lat, lon] of [['Kashgar', 39.4704, 75.9898], ['Ürümqi', 43.8256, 87.6168], ['Hotan', 37.1143, 79.9225]]) {
  const z = (await zonesAt(lat, lon))[0];
  ok(z === 'Asia/Urumqi', `${name} -> ${z}`);
}
ok(!needsClockChoice('Asia/Urumqi', at('1949-09-30T12:00')), 'no question before 1 Oct 1949');
ok(needsClockChoice('Asia/Urumqi', at('1949-10-01T12:00')), 'question from 1 Oct 1949');
ok(!needsClockChoice('Asia/Shanghai', at('1990-01-01T12:00')), 'no question elsewhere in China');

const cases = [
  ['1960-03-01T09:00', 28800, 21600],   // Beijing +8, Xinjiang +6
  ['1988-07-04T06:45', 32400, 21600],   // China summer time 1986-1991: Beijing +9
  ['1991-09-15T12:00', 28800, 21600],   // after summer time ended (15 Sep 1991 02:00)
  ['2024-12-17T12:00', 28800, 21600]
];
for (const [iso, bj, xj] of cases) {
  const r = await resolveXinjiang({ ...at(iso), lon: 75.99, cc: 'CN' });
  ok(r.beijing.options[0].offset === bj && r.local.options[0].offset === xj, `${iso}: Beijing ${r.beijing.options[0].label}, Xinjiang ${r.local.options[0].label}`);
}
// Clock unsure: transits never use the angles.
const ch = natalChart(new Date('1988-07-03T21:45Z'), 39.4704, 75.9898);
ch.anglesUncertain = true;
const tr = transits(ch, new Date('2026-01-01'), new Date('2026-12-31'), 'daily');
ok(tr.length > 0 && !tr.some(x => x.n === 'Asc' || x.n === 'MC'), `uncertain clock: ${tr.length} transits, none to Asc/MC`);
console.log(`${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
