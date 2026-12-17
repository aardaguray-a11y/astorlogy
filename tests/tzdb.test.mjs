// Historical birth-time cases with documented offsets (sources: IANA tzdb + backzone).
import fs from 'fs';
import { resolveBirthTime, setTzdbFetcher } from '../src/js/tzdb.js';
const root = new URL('..', import.meta.url).pathname;
setTzdbFetcher(async url => JSON.parse(fs.readFileSync(root + url)));

const C = (zone, iso, want, extra = {}) => ({ zone, iso, want, ...extra });
const cases = [
  // Europe
  C('Europe/Oslo', '1960-07-01T12:00', ['+7200'], { conf: 'confirm' }),          // browsers say +1
  C('Europe/Amsterdam', '1935-07-01T12:00', ['+4772']),                          // Amsterdam summer time +1:19:32
  C('Europe/Madrid', '1940-03-17T12:00', ['+3600']),                              // after Spain moved to CET (16 Mar 1940)
  C('Europe/Dublin', '1916-05-01T12:00', ['-1521']),                              // Dublin Mean Time −0:25:21
  C('Europe/London', '1944-07-01T12:00', ['+7200']),                              // British double summer time
  C('Europe/London', '2020-03-29T01:30', ['+0', '+3600'], { kind: 'gap' }),
  // Africa
  C('Africa/Lagos', '1915-07-01T12:00', ['+1800']),
  C('Africa/Accra', '1935-10-01T12:00', ['+1200']),                               // Gold Coast 20-minute summer time
  // Asia
  C('Asia/Kolkata', '1943-07-01T12:00', ['+23400']),                              // war time +6:30
  C('Asia/Kathmandu', '1985-06-01T12:00', ['+19800']),
  C('Asia/Kathmandu', '1987-06-01T12:00', ['+20700']),
  C('Europe/Istanbul', '2017-07-01T12:00', ['+10800']),
  // Americas
  C('America/New_York', '2020-11-01T01:30', ['-14400', '-18000'], { kind: 'ambiguous' }),
  C('America/St_Johns', '2000-01-15T12:00', ['-12600']),
  C('America/Caracas', '2010-06-01T12:00', ['-16200']),                           // −4:30, 2007 to 2016
  C('America/Caracas', '2017-06-01T12:00', ['-14400']),
  C('America/Phoenix', '1990-07-01T12:00', ['-25200']),                           // Arizona: no DST
  C('America/Denver', '1990-07-01T12:00', ['-21600']),                            // Navajo Nation follows DST
  C('America/Indiana/Indianapolis', '1960-07-01T12:00', ['-18000'], { cc: 'US', conf: 'uncertain' }),
  C('Pacific/Honolulu', '1940-01-01T12:00', ['-37800']),                          // Hawaii −10:30
  // Oceania
  C('Pacific/Apia', '2011-12-29T12:00', ['-36000']),
  C('Pacific/Apia', '2011-12-31T12:00', ['+50400']),                              // 30 Dec 2011 skipped
  C('Australia/Lord_Howe', '2020-01-15T12:00', ['+39600']),                       // 30-minute DST
  C('Pacific/Chatham', '2020-07-01T12:00', ['+45900']),
  C('Pacific/Kiritimati', '1990-07-01T12:00', ['-36000']),
  C('Pacific/Kiritimati', '1996-07-01T12:00', ['+50400']),
  // Local mean time from the birthplace's own longitude (Granada −3.5986°)
  C('Europe/Madrid', '1890-05-01T12:00', ['-864'], { lon: -3.5986, conf: 'uncertain' }),
];
let bad = 0;
for (const c of cases) {
  const [date, time] = c.iso.split('T'); const [y, m, d] = date.split('-').map(Number); const [hh, mm] = time.split(':').map(Number);
  const r = await resolveBirthTime({ zone: c.zone, y, m, d, hh, mm, lon: c.lon, cc: c.cc });
  const got = r.options.map(o => (o.offset >= 0 ? '+' : '') + o.offset);
  const ok = JSON.stringify(got) === JSON.stringify(c.want) && (!c.kind || c.kind === r.kind) && (c.kind || r.kind === 'ok') && (!c.conf || c.conf === r.confidence);
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', c.zone, c.iso, got.join('/'), r.kind, r.confidence, r.reasons.join(','), ok ? '' : `want ${c.want.join('/')} ${c.kind || ''} ${c.conf || ''}`);
}
console.log(`${cases.length - bad}/${cases.length} passed`);
process.exit(bad ? 1 : 0);
