// "Sky now": a heliocentric orbit view with photographic planets.
import { heliocentric } from './astro.js';

const ORDER = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const SRC = { Mercury: 'mercury', Venus: 'venus', Mars: 'mars', Saturn: 'saturn', Uranus: 'uranus', Neptune: 'neptune', Pluto: 'pluto' };
const SIZE = { Mercury: 11, Venus: 13, Mars: 12, Jupiter: 19, Saturn: 16, Uranus: 14, Neptune: 14, Pluto: 10 };

export function drawOrrery(svg, date, names) {
  const h = heliocentric(date);
  const C = 500, parts = [];
  parts.push(`<defs><pattern id="jpat" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="assets/img/jupiter-map.webp" x="-.5" y="0" width="2" height="1" preserveAspectRatio="none"/></pattern><radialGradient id="jshade" r=".5"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>`);
  // Direction of the March equinox point (0° Aries), to the right
  parts.push(`<line class="eqx" x1="${C}" y1="${C}" x2="985" y2="${C}"/><text class="eqxl" x="980" y="${C - 12}">♈︎ 0°</text>`);
  parts.push(`<image href="assets/img/sun.webp" x="${C - 36}" y="${C - 36}" width="72" height="72"/>`);
  ORDER.forEach((p, i) => {
    const r = 82 + i * 46; // compressed: equal spacing, true direction
    const a = h[p].lon * Math.PI / 180;
    const x = C + r * Math.cos(a), y = C - r * Math.sin(a);
    const earth = p === 'Earth', s = SIZE[p] || 8;
    parts.push(`<circle class="orbit${earth ? ' earth' : ''}" cx="${C}" cy="${C}" r="${r}"/>`);
    let art;
    if (earth) art = `<circle class="earthdot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8"/>`;
    else if (p === 'Jupiter') art = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s}" fill="url(#jpat)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s}" fill="url(#jshade)"/>`;
    else if (p === 'Saturn') art = `<image href="assets/img/saturn.webp" x="${(x - s * 2.54).toFixed(1)}" y="${(y - s).toFixed(1)}" width="${(s * 5.08).toFixed(1)}" height="${s * 2}"/>`;
    else art = `<image href="assets/img/${SRC[p]}.webp" x="${(x - s).toFixed(1)}" y="${(y - s).toFixed(1)}" width="${s * 2}" height="${s * 2}"/>`;
    const lx = x + s + (p === 'Saturn' ? s * 1.6 : 6);
    parts.push(`<g class="body${earth ? ' earth' : ''}">${art}<text x="${lx.toFixed(1)}" y="${(y + 8).toFixed(1)}">${earth ? names.Earth : names[p]}</text></g>`);
  });
  svg.setAttribute('viewBox', '0 0 1000 1000');
  svg.innerHTML = parts.join('');
}
