// Share card: public layers only (Headline, Sky Note, date, sun sign, today's real sky).
// Never a name, the private reflection, or any birth record.
// - Image: the approved 4:5 card, drawn from its own on-screen layout onto a 1080×1920 paper canvas (Story size),
//   centred and clear of Instagram's top and bottom overlays.
// - Link: the public card is encoded in the URL fragment (#c=…). Fragments never reach a server, so links cost nothing
//   and nothing is stored anywhere.
import { SIGN_GLYPH, fmtDeg } from './i18n.js';
import { signOf } from './astro.js';
import { globe, sphereCanvas, IMG } from './globe.js';
import { shareRing } from './dial.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VS = '\uFE0E';
export const OUT_W = 1080, OUT_H = 1920, CARD_W = 960;

export function cardDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d));
}

// c = { lang, date: 'YYYY-MM-DD', sign: 0..11, hero, lon, phase, reg, h: headline, n: sky note }
export function cardHTML(c) {
  return `<figure class="sharecard reg-${c.reg}${c.hero === 'Saturn' ? ' sat' : ''}">
      <div class="sc-top"><span class="sc-sign">${SIGN_GLYPH[c.sign]}${VS}</span><span>${esc(cardDate(c.date, c.lang))}</span></div>
      ${shareRing(c.lon, esc(fmtDeg(c.lon, c.lang).split(' ')[0]) + ' ' + SIGN_GLYPH[signOf(c.lon)] + VS)}
      ${globe(c.hero, 92, { phase: c.phase, spin: false, cls: 'sc-globe' })}
      <blockquote>${esc(c.h)}</blockquote>
      <figcaption>${esc(c.n)}</figcaption>
      <div class="sc-foot"><span></span><span class="sc-mark"></span></div>
    </figure>`;
}

// ---------- Link ----------
const b64u = s => { let b = ''; new TextEncoder().encode(s).forEach(x => { b += String.fromCharCode(x); }); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0)));
const r2 = (v, p) => Math.round(v * 10 ** p) / 10 ** p;

// Only the fields below are ever written: the card has no other inputs.
export function cardLink(c) {
  const pub = { v: 1, l: c.lang, d: c.date, s: c.sign, p: c.hero, o: r2(c.lon, 2), f: r2(c.phase, 1), r: c.reg, h: c.h, n: c.n };
  return `${location.origin}${location.pathname}#c=${b64u(JSON.stringify(pub))}`;
}

// Returns a validated card, or null. Anything unexpected in the link is rejected, not repaired.
export function readCardLink(hash) {
  if (!hash.startsWith('c=')) return null;
  try {
    const x = JSON.parse(unb64u(hash.slice(2)));
    const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v < hi;
    const str = v => typeof v === 'string' && v.length > 0 && v.length <= 280;
    if (x.v !== 1 || !['en', 'es'].includes(x.l) || !/^\d{4}-\d{2}-\d{2}$/.test(x.d) || !Number.isInteger(x.s) || x.s < 0 || x.s > 11) return null;
    if (!Object.prototype.hasOwnProperty.call(IMG, x.p) || !num(x.o, 0, 360) || !num(x.f, 0, 360) || !str(x.h) || !str(x.n)) return null;
    if (isNaN(Date.parse(x.d))) return null;
    return { lang: x.l, date: x.d, sign: x.s, hero: x.p, lon: x.o, phase: x.f, reg: /^[a-z]{1,16}$/.test(x.r) ? x.r : 'steady', h: x.h, n: x.n };
  } catch { return null; }
}

// ---------- Image ----------
// Draws the card exactly as laid out on screen (same line breaks, positions, fonts and colours), scaled up so the
// 4:5 card is CARD_W wide. Planets are redrawn from their sources at the export size, so they stay sharp.
export async function renderCard(fig) {
  if (document.fonts) { await document.fonts.ready; }
  const box = fig.getBoundingClientRect();
  const k = CARD_W / box.width, cardH = box.height * k;
  const cv = document.createElement('canvas'); cv.width = OUT_W; cv.height = OUT_H;
  const x = cv.getContext('2d');
  const root = getComputedStyle(document.documentElement);
  x.fillStyle = root.getPropertyValue('--paper').trim() || '#F8F8F6';
  x.fillRect(0, 0, OUT_W, OUT_H);
  const ox = (OUT_W - CARD_W) / 2, oy = Math.round((OUT_H - cardH) / 2);
  const fs = getComputedStyle(fig), rad = parseFloat(fs.borderRadius) || 0;
  // The card's own lift (--raise-hi), scaled with it.
  for (const [a, y, b] of [[0.06, 2, 6], [0.12, 24, 60]]) {
    x.save(); x.shadowColor = `rgba(23,23,23,${a})`; x.shadowOffsetY = y * k; x.shadowBlur = b * k;
    x.fillStyle = fs.backgroundColor; roundRect(x, ox, oy, CARD_W, cardH, rad * k); x.fill(); x.restore();
  }
  x.save(); x.translate(ox, oy); x.scale(k, k);
  roundRect(x, 0, 0, box.width, box.height, rad); x.clip();
  x.fillStyle = fs.backgroundColor; x.fillRect(0, 0, box.width, box.height);
  const R = el => { const r = el.getBoundingClientRect(); return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }; };
  // Measure everything first, in one go (the sheet may still be springing into place), then draw in document order.
  const ops = [];
  walk(fig);
  const draws = await Promise.all(ops);
  draws.forEach(d => d());
  x.restore();
  return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('toBlob')), 'image/png'));

  function walk(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (n.textContent.trim()) ops.push(text(n)); continue; }
      if (n.nodeType !== 1) continue;
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      if (n.tagName.toLowerCase() === 'svg') { ops.push(svg(n)); continue; }
      if (n.tagName === 'IMG') { ops.push(img(n)); continue; }
      if (n.tagName === 'CANVAS') { ops.push(sphere(n)); continue; }
      const bg = st.backgroundColor;
      if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) {
        const r = R(n), br = st.borderRadius.endsWith('%') ? Math.min(r.w, r.h) * parseFloat(st.borderRadius) / 100 : parseFloat(st.borderRadius) || 0;
        ops.push(() => { x.fillStyle = bg; roundRect(x, r.x, r.y, r.w, r.h, br); x.fill(); });
      }
      walk(n);
    }
  }

  function setFont(st) {
    x.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    if ('letterSpacing' in x) x.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
    x.fillStyle = st.color; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  }

  // Each word is drawn where the browser placed it, so wrapping (including text-wrap: balance) matches the screen.
  function text(node) {
    const st = getComputedStyle(node.parentElement); setFont(st);
    const s = node.textContent, range = document.createRange(), words = [];
    const put = (i, j) => {
      range.setStart(node, i); range.setEnd(node, j);
      const rects = range.getClientRects();
      if (rects.length !== 1) {
        // A word split across lines: place it character by character.
        if (j - i > 1) { let p = i; for (const ch of s.slice(i, j)) { put(p, p + ch.length); p += ch.length; } }
        return;
      }
      const r = rects[0], w = s.slice(i, j), m = x.measureText(w);
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      const y = asc != null ? r.top - box.top + (r.height - asc - desc) / 2 + asc : r.top - box.top + r.height * 0.78;
      words.push([w, r.left - box.left, y]);
    };
    for (const m of s.matchAll(/\S+/g)) put(m.index, m.index + m[0].length);
    return () => { setFont(st); words.forEach(([w, X, Y]) => x.fillText(w, X, Y)); };
  }

  function svg(el) {
    const r = R(el), vb = el.viewBox.baseVal, s = r.w / vb.width;
    return () => {
    x.save(); x.translate(r.x - vb.x * s, r.y - vb.y * s); x.scale(s, s);
    for (const n of el.querySelectorAll('circle, line, text')) {
      const st = getComputedStyle(n), a = name => n[name]?.baseVal?.value ?? 0;
      if (n.tagName === 'text') {
        setFont(st); x.fillStyle = st.fill;
        x.textAlign = { middle: 'center', end: 'right' }[st.textAnchor] || 'left';
        x.textBaseline = st.dominantBaseline === 'central' || st.dominantBaseline === 'middle' ? 'middle' : 'alphabetic';
        x.globalAlpha = +st.fillOpacity; x.fillText(n.textContent, n.x.baseVal[0]?.value || 0, n.y.baseVal[0]?.value || 0);
        x.globalAlpha = 1; continue;
      }
      x.beginPath();
      if (n.tagName === 'circle') x.arc(a('cx'), a('cy'), a('r'), 0, Math.PI * 2);
      else { x.moveTo(a('x1'), a('y1')); x.lineTo(a('x2'), a('y2')); }
      if (st.fill && st.fill !== 'none' && n.tagName === 'circle') { x.globalAlpha = +st.fillOpacity; x.fillStyle = st.fill; x.fill(); }
      if (st.stroke && st.stroke !== 'none') {
        x.globalAlpha = +st.strokeOpacity; x.strokeStyle = st.stroke; x.lineWidth = parseFloat(st.strokeWidth) || 1; x.lineCap = st.strokeLinecap; x.stroke();
      }
      x.globalAlpha = 1;
    }
    x.restore();
    };
  }

  async function img(el) {
    const r = R(el), im = new Image();
    im.src = el.currentSrc || el.src;
    let src = im;
    try { await im.decode(); } catch (e) { if (el.complete && el.naturalWidth) src = el; else throw e; }
    return () => x.drawImage(src, r.x, r.y, r.w, r.h);
  }

  async function sphere(el) {
    const r = R(el);
    const c = await sphereCanvas(el.dataset.globe, +el.dataset.phase, Math.ceil(r.w * k));
    return () => x.drawImage(c, r.x, r.y, r.w, r.h);
  }
}

function roundRect(x, X, Y, W, H, r) {
  r = Math.min(r, W / 2, H / 2);
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}

// ---------- Delivery ----------
export const canCopyImage = () => !!(window.ClipboardItem && navigator.clipboard?.write) && (!ClipboardItem.supports || ClipboardItem.supports('image/png'));
export const canShareFile = file => !!(navigator.canShare && navigator.share) && navigator.canShare({ files: [file] });
// In-app browsers (Instagram, Facebook, LINE, Android WebView) often ignore downloads.
export const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|Line\/|; wv\)/i.test(navigator.userAgent);

export function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
