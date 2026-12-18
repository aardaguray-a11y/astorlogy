// The artistic layer: engravings, etchings and plates seen through a circular lens, ink only (paper removed).
// Purely artistic: no astrological meaning. Sources: The Metropolitan Museum of Art Open Access (public domain;
// src gives the Met object ID) and Ernst Haeckel, Kunstformen der Natur, 1904 (public domain, via Wikimedia Commons).
// fx, fy: the point the lens centres on (0..1 of the image); z: magnification (image width / lens width); ar: width / height.
export const ART = {
  melencolia: { ar: 788/1000, fx: 0.42, fy: 0.42, z: 2.3, who: 'Albrecht Dürer', en: 'Melencolia I', es: 'Melencolia I', date: '1514', src: 'Met 336228' },
  rhinoceros: { ar: 1000/667, fx: 0.72, fy: 0.5, z: 1.5, who: 'Albrecht Dürer', en: 'The Rhinoceros', es: 'El rinoceronte', date: '1515', src: 'Met 356497' },
  bear: { ar: 1000/771, fx: 0.3, fy: 0.3, z: 2.4, who: 'Leonardo da Vinci', en: 'A Bear Walking', es: 'Oso caminando', date: 'c. 1482–85', src: 'Met 459184' },
  jerome: { ar: 775/1000, fx: 0.33, fy: 0.76, z: 2.6, who: 'Albrecht Dürer', en: 'Saint Jerome in His Study', es: 'San Jerónimo en su estudio', date: '1514', src: 'Met 336229' },
  scamozzi: { ar: 526/1000, fx: 0.5, fy: 0.42, z: 2.4, who: 'Vincenzo Scamozzi', en: 'L’Idea dell’architettura universale', es: 'L’Idea dell’architettura universale', date: '1615', src: 'Met 700428' },
  vesalius: { ar: 701/1000, fx: 0.5, fy: 0.3, z: 2.4, who: 'Jan Steven van Calcar (for Vesalius)', en: 'Anatomical study, from Icones Anatomicae', es: 'Estudio anatómico, de Icones Anatomicae', date: '1543', src: 'Met 633632' },
  proportion: { ar: 674/1000, fx: 0.76, fy: 0.2, z: 2.6, who: 'Albrecht Dürer', en: 'Four Books on Human Proportion', es: 'Cuatro libros de la proporción humana', date: '1528', src: 'Met 387806' },
  owl: { ar: 659/900, fx: 0.5, fy: 0.46, z: 1.05, who: 'Anonymous, British', en: 'The Great White Owl', es: 'El gran búho blanco', date: '1771', src: 'Met 750817' },
  elephant: { ar: 900/666, fx: 0.5, fy: 0.48, z: 1.15, who: 'Martin Schongauer', en: 'The Elephant', es: 'El elefante', date: '1470–91', src: 'Met 336141' },
  wolf: { ar: 900/594, fx: 0.52, fy: 0.45, z: 1.2, who: 'Stefano della Bella', en: 'Wolf, from Various Animals', es: 'Lobo, de Diversos animales', date: 'c. 1641', src: 'Met 377372' },
  rhinovico: { ar: 900/512, fx: 0.5, fy: 0.5, z: 1.2, who: 'Enea Vico', en: 'Rhinoceros', es: 'Rinoceronte', date: '1548', src: 'Met 368613' },
  leopard: { ar: 900/682, fx: 0.6, fy: 0.5, z: 1.25, who: 'Battista Franco', en: 'Six Animals (detail: leopard)', es: 'Seis animales (detalle: leopardo)', date: 'c. 1530–61', src: 'Met 371918' },
  griffin: { ar: 900/568, fx: 0.45, fy: 0.5, z: 1.25, who: 'Wenceslaus Hollar', en: 'A Griffin', es: 'Un grifo', date: '1662–63', src: 'Met 358992' },
  seamonster: { ar: 900/664, fx: 0.4, fy: 0.45, z: 1.6, who: 'Albrecht Dürer', en: 'The Sea Monster (detail)', es: 'El monstruo marino (detalle)', date: 'c. 1498', src: 'Met 391044' },
  shell: { ar: 900/560, fx: 0.5, fy: 0.48, z: 1.15, who: 'Wenceslaus Hollar', en: 'Shell: Hebrew Volute', es: 'Concha: voluta hebrea', date: 'c. 1646', src: 'Met 356520' },
  swallowtail: { ar: 900/435, fx: 0.5, fy: 0.5, z: 1.1, who: 'Wenceslaus Hollar', en: 'Five Butterflies (detail)', es: 'Cinco mariposas (detalle)', date: '1646', src: 'Met 361551' },
  wasp: { ar: 900/624, fx: 0.5, fy: 0.5, z: 1.15, who: 'Wenceslaus Hollar', en: 'Three Butterflies and a Wasp', es: 'Tres mariposas y una avispa', date: '1646', src: 'Met 361547' },
  moth: { ar: 900/786, fx: 0.45, fy: 0.5, z: 1.4, who: 'Wenceslaus Hollar', en: 'Butterflies, a Moth and Two Beetles (detail)', es: 'Mariposas, una polilla y dos escarabajos (detalle)', date: '1646', src: 'Met 361550' },
  clock: { ar: 506/900, fx: 0.5, fy: 0.22, z: 1.6, who: 'Giovanni Giardini', en: 'Design for a Clock', es: 'Diseño para un reloj', date: '1714', src: 'Met 428493' },
  keyplate: { ar: 780/900, fx: 0.5, fy: 0.55, z: 1.3, who: 'Jean Berain', en: 'Locksmith’s designs, keyhole plate', es: 'Diseños de cerrajería, bocallave', date: 'c. 1663', src: 'Met 664908' },
  muff: { ar: 900/467, fx: 0.5, fy: 0.5, z: 1.15, who: 'Wenceslaus Hollar', en: 'A Muff in Five Views', es: 'Un manguito en cinco vistas', date: '1645–46', src: 'Met 360621' },
  skull: { ar: 661/900, fx: 0.35, fy: 0.72, z: 1.8, who: 'Albrecht Dürer', en: 'Coat of Arms with a Skull (detail)', es: 'Escudo con calavera (detalle)', date: '1503', src: 'Met 336220' },
  hercules: { ar: 577/900, fx: 0.5, fy: 0.42, z: 1.08, who: 'Hendrick Goltzius', en: 'Farnese Hercules', es: 'Hércules Farnesio', date: 'c. 1592', src: 'Met 343588' },
  laocoon: { ar: 751/900, fx: 0.45, fy: 0.32, z: 1.5, who: 'Nicolas Beatrizet', en: 'Laocoön', es: 'Laocoonte', date: '16th century', src: 'Met 402947' },
  vredeman: { ar: 900/726, fx: 0.5, fy: 0.55, z: 1.4, who: 'Hans Vredeman de Vries', en: 'Perspective of a vaulted hall', es: 'Perspectiva de una sala abovedada', date: '1601', src: 'Met 398889' },
  capital: { ar: 682/900, fx: 0.5, fy: 0.35, z: 1.4, who: 'Sebald Beham', en: 'Capital and Base of a Column', es: 'Capitel y basa de una columna', date: '1543', src: 'Met 417970' },
  bat: { ar: 900/501, fx: 0.5, fy: 0.42, z: 1.6, who: 'Ernst Haeckel', en: 'Chiroptera (bats)', es: 'Quirópteros (murciélagos)', date: '1904', src: 'Kunstformen der Natur, plate “Chiroptera” (Wikimedia Commons)' },
  crinoid: { ar: 900/897, fx: 0.42, fy: 0.4, z: 1.5, who: 'Ernst Haeckel', en: 'Crinoidea (sea lilies)', es: 'Crinoideos (lirios de mar)', date: '1904', src: 'Kunstformen der Natur, plate “Crinoidea” (Wikimedia Commons)' },
  jellyfish: { ar: 704/816, fx: 0.5, fy: 0.42, z: 1.3, who: 'Ernst Haeckel', en: 'Leptomedusae (jellyfish)', es: 'Leptomedusas (medusas)', date: '1904', src: 'Kunstformen der Natur, plate “Leptomedusae” (Wikimedia Commons)' },
  medusa: { ar: 832/826, fx: 0.5, fy: 0.42, z: 1.3, who: 'Ernst Haeckel', en: 'Discomedusae (jellyfish)', es: 'Discomedusas (medusas)', date: '1904', src: 'Kunstformen der Natur, plate “Discomedusae” (Wikimedia Commons)' },
  peromedusa: { ar: 809/900, fx: 0.5, fy: 0.45, z: 1.25, who: 'Ernst Haeckel', en: 'Peromedusae (deep-sea jellyfish)', es: 'Peromedusas (medusas abisales)', date: '1904', src: 'Kunstformen der Natur, plate “Peromedusae” (Wikimedia Commons)' },
  boxfish: { ar: 287/900, fx: 0.5, fy: 0.18, z: 0.95, who: 'Ernst Haeckel', en: 'Ostraciontes (boxfish)', es: 'Ostraciones (peces cofre)', date: '1904', src: 'Kunstformen der Natur, plate “Ostraciontes” (Wikimedia Commons)' },
  ammonite: { ar: 887/900, fx: 0.5, fy: 0.5, z: 1.25, who: 'Ernst Haeckel', en: 'Ammonitida (fossil ammonites)', es: 'Ammonites (fósiles)', date: '1904', src: 'Kunstformen der Natur, plate “Ammonitida” (Wikimedia Commons)' },
  ferns: { ar: 900/684, fx: 0.5, fy: 0.55, z: 1.25, who: 'Ernst Haeckel', en: 'Filicinae (ferns)', es: 'Filicíneas (helechos)', date: '1904', src: 'Kunstformen der Natur, plate “Filicinae” (Wikimedia Commons)' },
};
const ART_KEYS = Object.keys(ART);
const ART_PAGES = ['today', 'chart', 'together', 'sky', 'you', 'life']; // life: four slots (last page, so no overlap)

// Today's picks: a shuffle artSeeded by the local date, so the selection changes once a day, not on every visit,
// and no artwork appears twice anywhere in the app on the same day. Two per page.
function artSeeded(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let artCache = null;
export function artFor(day, page = 'today', slot = 0) {
  const id = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate();
  if (!artCache || artCache.id !== id) {
    const r = artSeeded(id), k = ART_KEYS.slice();
    for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
    artCache = { id, k };
  }
  return artCache.k[(ART_PAGES.indexOf(page) * 2 + slot) % artCache.k.length];
}

const escA = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const artTitle = (k, lang) => { const a = ART[k]; return `${a.who}, ${a[lang] || a.en}, ${a.date}`; };

// A lens: a circular glass framing one subject, with a monospace caption. Size and placement come from cls.
export function lens(k, lang, cls = '', caption = true) {
  const a = ART[k]; if (!a) return '';
  const W = a.z * 100, H = W / a.ar;
  const style = `width:${W.toFixed(1)}%;left:${(50 - a.fx * W).toFixed(1)}%;top:${(50 - a.fy * H).toFixed(1)}%`;
  const lab = lang === 'es' ? 'Lente' : 'Lens';
  return `<figure class="lens ${cls}"><div class="glass"><img src="assets/art/${k}.webp" alt="${escA(artTitle(k, lang))}" style="${style}" decoding="async"></div>${caption ? `<figcaption><span>${lab} · </span>${escA(artTitle(k, lang))}</figcaption>` : ''}</figure>`;
}
