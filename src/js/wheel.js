// Interactive natal wheel, drawn as SVG. Ascendant on the left, like a printed chart.
import { GLYPH, SIGN_GLYPH } from './i18n.js';
import { norm, PLANETS } from './astro.js';

const C = 500, R_OUT = 486, R_SIGN = 420, R_HOUSE = 388, R_ASP = 268;
const VS = '\uFE0E';

function spread(items, minGap) {
  // items: [{lon}] -> adds .d (display longitude) so glyphs never collide
  const s = [...items].sort((a, b) => a.lon - b.lon);
  s.forEach(i => (i.d = i.lon));
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < s.length; i++) {
      const a = s[i], b = s[(i + 1) % s.length];
      if (s.length < 2) break;
      const gap = norm(b.d - a.d);
      if (gap < minGap) { const push = (minGap - gap) / 2; a.d = norm(a.d - push); b.d = norm(b.d + push); moved = true; }
    }
    if (!moved) break;
  }
  return s;
}

export function drawWheel(svg, chart, opts = {}) {
  const { partner = null, links = null, labels = {} } = opts;
  const base = chart.timeKnown ? chart.asc : 0;
  const ang = lon => (180 + norm(lon - base)) * Math.PI / 180;
  const P = (lon, r) => [C + r * Math.cos(ang(lon)), C - r * Math.sin(ang(lon))];
  const f = n => n.toFixed(1);
  const parts = [];

  // Zodiac ring
  parts.push(`<circle class="ring" cx="${C}" cy="${C}" r="${R_OUT}"/><circle class="ring" cx="${C}" cy="${C}" r="${R_SIGN}"/><circle class="ring faint" cx="${C}" cy="${C}" r="${R_HOUSE}"/><circle class="ring faint" cx="${C}" cy="${C}" r="${R_ASP}"/>`);
  for (let s = 0; s < 12; s++) {
    const [x1, y1] = P(s * 30, R_SIGN), [x2, y2] = P(s * 30, R_OUT);
    parts.push(`<line class="tick major" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`);
    const [gx, gy] = P(s * 30 + 15, (R_OUT + R_SIGN) / 2);
    parts.push(`<text class="sg el${s % 4}" x="${f(gx)}" y="${f(gy)}" data-k="s:${s}">${SIGN_GLYPH[s]}${VS}</text>`);
    for (let d = 5; d < 30; d += 5) {
      const [a1, b1] = P(s * 30 + d, R_SIGN), [a2, b2] = P(s * 30 + d, R_SIGN + (d % 10 ? 7 : 12));
      parts.push(`<line class="tick" x1="${f(a1)}" y1="${f(b1)}" x2="${f(a2)}" y2="${f(b2)}"/>`);
    }
  }

  // Houses
  if (chart.timeKnown && chart.houses) {
    const cs = chart.houses.cusps;
    for (let i = 0; i < 12; i++) {
      const a = cs[i], b = cs[(i + 1) % 12], mid = norm(a + norm(b - a) / 2);
      const axis = i % 3 === 0;
      const [x1, y1] = P(a, axis ? R_ASP - 10 : R_ASP), [x2, y2] = P(a, R_SIGN);
      parts.push(`<line class="cusp${axis ? ' axis' : ''}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`);
      // clickable house band
      const [p1x, p1y] = P(a, R_SIGN), [p2x, p2y] = P(b, R_SIGN), [p3x, p3y] = P(b, R_HOUSE), [p4x, p4y] = P(a, R_HOUSE);
      const large = norm(b - a) > 180 ? 1 : 0;
      parts.push(`<path class="hband" data-k="h:${i + 1}" d="M${f(p1x)} ${f(p1y)} A${R_SIGN} ${R_SIGN} 0 ${large} 0 ${f(p2x)} ${f(p2y)} L${f(p3x)} ${f(p3y)} A${R_HOUSE} ${R_HOUSE} 0 ${large} 1 ${f(p4x)} ${f(p4y)}Z"/>`);
      const [hx, hy] = P(mid, (R_SIGN + R_HOUSE) / 2);
      parts.push(`<text class="hn" x="${f(hx)}" y="${f(hy)}" data-k="h:${i + 1}">${i + 1}</text>`);
    }
    for (const [k, lon, lab] of [['Asc', chart.asc, 'AC'], ['MC', chart.mc, 'MC']]) {
      const [lx, ly] = P(lon, R_ASP - 30);
      parts.push(`<text class="axlab" x="${f(lx)}" y="${f(ly)}" data-k="p:${k}">${lab}</text>`);
    }
  }

  // Aspect lines
  const asps = links || chart.aspects.filter(a => a.a !== 'MC' && a.b !== 'MC' && (a.a !== 'Asc' || a.type === 'conj' || a.orb < 3));
  asps.forEach((a, i) => {
    const la = chart.points[a.a], lb = (partner || chart).points[a.b];
    if (la == null || lb == null) return;
    const [x1, y1] = P(la, R_ASP), [x2, y2] = P(lb, R_ASP);
    if (a.type === 'conj') return; // conjunctions show as adjacency, not a line
    const w = Math.max(1, 3.2 - a.orb * 0.35);
    parts.push(`<g class="asp ${a.nature}" data-k="a:${i}" data-a="${a.a}" data-b="${a.b}"><line class="hit" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/><line class="vis" style="stroke-width:${f(w)}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/></g>`);
  });

  // Planets
  const ring = (pts, r, cls, prefix) => {
    const items = spread(pts.map(k => ({ k, lon: (prefix === 'q' ? partner : chart).points[k] })), 7.5);
    items.forEach((it, i) => {
      const [tx, ty] = P(it.lon, R_ASP), [tx2, ty2] = P(it.lon, R_ASP + 10);
      const [gx, gy] = P(it.d, r);
      const [dx, dy] = P(it.d, r - 48);
      const dg = Math.floor(norm(it.lon) % 30);
      const retro = (prefix === 'q' ? partner : chart).planets[it.k]?.retro;
      parts.push(`<g class="pl ${cls}" data-k="${prefix}:${it.k}" style="--i:${i}"><line class="lead" x1="${f(tx)}" y1="${f(ty)}" x2="${f(tx2)}" y2="${f(ty2)}"/><circle class="halo" cx="${f(gx)}" cy="${f(gy)}" r="31"/><text class="pg" x="${f(gx)}" y="${f(gy)}">${GLYPH[it.k]}${VS}</text><text class="pd" x="${f(dx)}" y="${f(dy)}">${dg}°${retro ? 'ʀ' : ''}</text></g>`);
    });
  };
  if (partner) { ring(PLANETS, 318, 'me', 'p'); ring(PLANETS, 352, 'them', 'q'); }
  else ring(PLANETS, 345, 'me', 'p');

  svg.setAttribute('viewBox', '0 0 1000 1000');
  svg.innerHTML = parts.join('');
  return asps;
}

export function highlight(svg, key) {
  svg.classList.toggle('focus', !!key);
  svg.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  if (!key) return;
  const [type, name] = key.split(':');
  svg.querySelectorAll(`[data-k="${key}"]`).forEach(e => e.classList.add('on'));
  if (type === 'p' || type === 'q') {
    svg.querySelectorAll('.asp').forEach(g => { if ((type === 'p' && g.dataset.a === name) || (type === 'q' && g.dataset.b === name) || (type === 'p' && !svg.querySelector('.them') && g.dataset.b === name)) g.classList.add('on'); });
  }
  if (type === 'a') {
    const g = svg.querySelector(`[data-k="${key}"]`);
    if (g) svg.querySelectorAll(`.pl[data-k="p:${g.dataset.a}"], .pl[data-k="${svg.querySelector('.them') ? 'q' : 'p'}:${g.dataset.b}"]`).forEach(e => e.classList.add('on'));
  }
}
