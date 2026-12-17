// Photographic planets. Public-domain NASA imagery, credited in "You".
// The Moon and Jupiter are rendered as real spheres from cylindrical maps:
// the Moon lit by its actual phase today, Jupiter turning slowly (about one turn a minute).
// Every other body is a still photograph of its disc: rotating a flat photo would be fake motion.

const BASE = 'assets/img/';
export const IMG = {
  Sun: 'sun.webp', Mercury: 'mercury.webp', Venus: 'venus.webp', Mars: 'mars.webp', Saturn: 'saturn.webp',
  Uranus: 'uranus.webp', Neptune: 'neptune.webp', Pluto: 'pluto.webp', Moon: 'moon-map.webp', Jupiter: 'jupiter-map.webp'
};
const MAPPED = { Moon: 1, Jupiter: 1 };

export const CREDITS = [
  ['Sun', 'NASA/SDO (HMI), NASA Scientific Visualization Studio'],
  ['Mercury', 'NASA/JHUAPL/Carnegie Institution of Washington (MESSENGER), PIA11364'],
  ['Venus', 'NASA/JPL-Caltech (Mariner 10), PIA23791'],
  ['Moon', 'NASA Scientific Visualization Studio, CGI Moon Kit (LRO/LROC colour map)'],
  ['Mars', 'NASA/JPL-Caltech/USGS (Viking Orbiter), PIA00407'],
  ['Jupiter', 'NASA/JPL/Space Science Institute (Cassini), PIA07782'],
  ['Saturn', 'NASA/JPL/Space Science Institute (Cassini), PIA06193'],
  ['Uranus', 'NASA/JPL-Caltech (Voyager 2), PIA18182'],
  ['Neptune', 'NASA/JPL (Voyager 2), PIA01492 · colour enhanced by NASA'],
  ['Pluto', 'NASA/JHUAPL/SwRI (New Horizons), PIA19857'],
];

export const SHORT = {
  Sun: 'NASA SDO', Mercury: 'NASA MESSENGER', Venus: 'NASA Mariner 10', Moon: 'NASA LRO',
  Mars: 'NASA Viking', Jupiter: 'NASA Cassini', Saturn: 'NASA Cassini', Uranus: 'NASA Voyager 2',
  Neptune: 'NASA Voyager 2', Pluto: 'NASA New Horizons'
};

// Monochrome specimens: public-domain objects from museum and agency collections, shown as catalogue plates.
// Purely editorial: none of them stands for a sign or planet.
export const SPECIMENS = {
  astrolabe: { no: '01', en: 'Astrolabe', es: 'Astrolabio', note: 'Regiomontanus, 1462', src: 'The Metropolitan Museum of Art, 2025.347, public domain' },
  head: { no: '02', en: 'Marble head of a youth', es: 'Cabeza de joven en mármol', note: 'Greek, 4th century BCE', src: 'The Metropolitan Museum of Art, 14.130.11, public domain' },
  sphalerite: { no: '03', en: 'Sphalerite', es: 'Esfalerita', note: 'Zinc sulphide crystal', src: 'Smithsonian NMNH, Mineral Sciences, CC0' },
  ammonite: { no: '04', en: 'Ammonite', es: 'Amonites', note: 'Desmoscaphites, Late Cretaceous', src: 'Smithsonian NMNH, Paleobiology USNM 104724, CC0' },
  sturgeon: { no: '05', en: 'Lake sturgeon', es: 'Esturión de lago', note: 'Acipenser fulvescens', src: 'Ryan Hagerty, U.S. Fish & Wildlife Service, public domain' },
  crab: { no: '06', en: 'Horseshoe crab', es: 'Cangrejo herradura', note: 'Limulus polyphemus', src: 'U.S. Fish & Wildlife Service, public domain' },
  fern: { no: '07', en: 'Spiraea aruncus', es: 'Spiraea aruncus', note: 'Anna Atkins, cyanotype, 1851–54', src: 'The Metropolitan Museum of Art, 2004.172, public domain' },
  egret: { no: '08', en: 'Snowy egret', es: 'Garceta nívea', note: 'Egretta thula', src: 'U.S. Fish & Wildlife Service, public domain' },
  hare: { no: '09', en: 'White-tailed jackrabbit', es: 'Liebre de cola blanca', note: 'Lepus townsendii', src: 'U.S. Fish & Wildlife Service, public domain' },
  owl: { no: '10', en: 'Short-eared owl', es: 'Búho campestre', note: 'Asio flammeus', src: 'U.S. Fish & Wildlife Service, public domain' }
};
export const DAILY_SPECIMENS = ['head', 'sphalerite', 'sturgeon', 'fern', 'crab', 'ammonite', 'egret', 'hare'];

// A specimen sits on a hairline like an object on a museum shelf, with a catalogue label.
export function specimen(name, lang, cls = '') {
  const x = SPECIMENS[name]; if (!x) return '';
  return `<figure class="specimen sp-${name} ${cls}"><img src="${BASE}${name}.webp" alt="" decoding="async"><figcaption><span class="sp-no">No. ${x.no}</span><b>${x[lang] || x.en}</b><span>${x.note}</span></figcaption></figure>`;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Markup for a globe. opts.phase (0..360, Moon only) sets the light; opts.spin turns mapped bodies.
export function globe(body, size, opts = {}) {
  const { phase = 180, spin = true, cls = '', alt = '' } = opts;
  if (!IMG[body]) return '';
  const a = alt ? ` role="img" aria-label="${alt}"` : ' aria-hidden="true"';
  if (MAPPED[body]) {
    return `<canvas class="globe ${cls}" data-globe="${body}" data-phase="${phase}" data-spin="${spin && body === 'Jupiter' ? 1 : 0}" style="--gs0:${size}px" width="${size}" height="${size}"${a}></canvas>`;
  }
  const wide = body === 'Saturn';
  return `<img class="globe ${cls}${wide ? ' saturn' : ''}" src="${BASE}${IMG[body]}" style="--gs0:${size}px" width="${wide ? Math.round(size * 2.54) : size}" height="${size}" alt="${alt}" decoding="async" loading="lazy"${alt ? '' : ' aria-hidden="true"'}>`;
}

export function animal(name, cls = '') {
  return `<img class="animal ${cls}" src="${BASE}${name}.webp" alt="" aria-hidden="true" decoding="async">`;
}

// ---- sphere renderer ----
const maps = {};
function loadMap(body) {
  if (maps[body]) return maps[body];
  maps[body] = new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        res({ w: im.width, h: im.height, px: new Uint32Array(x.getImageData(0, 0, im.width, im.height).data.buffer) });
      } catch (e) { rej(e); } // file:// pages cannot read pixels
    };
    im.onerror = rej;
    im.src = BASE + IMG[body];
  });
  return maps[body];
}

const live = new Set();
let raf = 0;
function tick(now) {
  raf = 0;
  for (const g of live) if (g.visible && !document.hidden) g.draw(now);
  if (live.size) raf = requestAnimationFrame(tick);
}

function mount(cv) {
  if (cv._g) return;
  const body = cv.dataset.globe, phase = +cv.dataset.phase, spin = cv.dataset.spin === '1';
  const css = cv.getBoundingClientRect().width || parseFloat(cv.style.getPropertyValue('--gs0')) || 120;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const N = +cv.dataset.n || Math.max(32, Math.round(css * dpr));
  cv.width = N; cv.height = N;
  let ready; const g = { visible: true, last: -1, ready: new Promise(r => { ready = r; }) };
  cv._g = g;
  loadMap(body).then(map => {
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(N, N);
    const out = new Uint32Array(img.data.buffer);
    // per-pixel lookup tables: map row, base column, shade, alpha
    const idx = [], row = [], col = [], shade = [], alpha = [];
    const e = phase * Math.PI / 180, L = [Math.sin(e), 0, -Math.cos(e)]; // light from the Sun, view frame
    const R = N / 2 - 0.5;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const nx = (x + 0.5 - N / 2) / R, ny = (N / 2 - y - 0.5) / R, rr = nx * nx + ny * ny;
      if (rr > 1) continue;
      const nz = Math.sqrt(1 - rr);
      const lat = Math.asin(ny), lon = Math.atan2(nx, nz);
      idx.push(y * N + x);
      row.push(Math.min(map.h - 1, Math.floor((0.5 - lat / Math.PI) * map.h)) * map.w);
      col.push((lon / (2 * Math.PI) + 0.5) * map.w);
      const edge = Math.min(1, (1 - Math.sqrt(rr)) * R / 1.2); // anti-aliased rim
      if (body === 'Moon') {
        const d = nx * L[0] + ny * L[1] + nz * L[2];
        const lit = Math.max(0, Math.min(1, (d + 0.04) / 0.16)); const s = lit * lit * (3 - 2 * lit);
        // night side stays visible as a dim sphere (like earthshine), so the lit side reads brighter on a light page
        shade.push(0.3 + 0.9 * s * (0.75 + 0.25 * Math.max(0, d)));
        alpha.push(edge * (0.5 + 0.5 * s));
      } else {
        shade.push(0.5 + 0.5 * Math.pow(nz, 0.55)); // limb darkening
        alpha.push(edge);
      }
    }
    const n = idx.length;
    g.draw = now => {
      const off = spin && !reduced() ? ((now / 60000) % 1) * map.w : 0;
      if (Math.abs(off - g.last) < 0.25) return;
      g.last = off;
      for (let i = 0; i < n; i++) {
        let u = Math.floor(col[i] - off) % map.w; if (u < 0) u += map.w;
        const p = map.px[row[i] + u], s = shade[i];
        const r = Math.min(255, (p & 255) * s), gg = Math.min(255, ((p >> 8) & 255) * s), b = Math.min(255, ((p >> 16) & 255) * s);
        out[idx[i]] = ((alpha[i] * 255) << 24) | (b << 16) | (gg << 8) | r;
      }
      ctx.putImageData(img, 0, 0);
    };
    g.draw(performance.now());
    cv.classList.add('ready'); ready(cv);
    if (spin) {
      live.add(g);
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { g.visible = es[0].isIntersecting; }).observe(cv);
      if (!raf) raf = requestAnimationFrame(tick);
    }
  }).catch(() => {
    // Fallback when pixels cannot be read (e.g. opened from a file): a plain disc of the map.
    const ctx = cv.getContext('2d'), im = new Image();
    im.onload = () => { ctx.save(); ctx.beginPath(); ctx.arc(N / 2, N / 2, N / 2 - 1, 0, 7); ctx.clip(); ctx.drawImage(im, im.width * 0.25, 0, im.width * 0.5, im.height, 0, 0, N, N); ctx.restore(); cv.classList.add('ready'); ready(cv); };
    im.onerror = () => ready(cv);
    im.src = BASE + IMG[body];
  });
}

// A still sphere at an exact pixel size, for exported images (share card). Resolves with the drawn canvas.
export function sphereCanvas(body, phase, N) {
  const cv = document.createElement('canvas');
  Object.assign(cv.dataset, { globe: body, phase: String(phase), spin: '0', n: String(Math.round(N)) });
  mount(cv);
  return cv._g.ready;
}

// Call after rendering a view: mounts new globes, forgets ones that left the page.
export function mountGlobes(root = document) {
  for (const g of [...live]) if (!g.cv?.isConnected) live.delete(g);
  root.querySelectorAll('canvas[data-globe]').forEach(cv => { mount(cv); cv._g.cv = cv; });
}
