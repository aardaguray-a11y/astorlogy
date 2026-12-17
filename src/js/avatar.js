// Profile pictures: an artwork from the collection seen through the circular lens, or the person's own photo.
// Uploads are decoded and redrawn in the browser (square, 512 px, WebP or JPEG), which drops all camera metadata
// such as location and device, before anything is sent.
import { ART, artTitle } from './art.js';

// Subjects that stay recognisable in a small circle (same list as the database's private.avatar_keys()).
export const AVATAR_KEYS = ['owl', 'elephant', 'wolf', 'bear', 'rhinoceros', 'rhinovico', 'leopard', 'griffin', 'seamonster', 'shell',
  'swallowtail', 'moth', 'wasp', 'bat', 'jellyfish', 'medusa', 'peromedusa', 'ammonite', 'crinoid', 'boxfish',
  'ferns', 'clock', 'keyplate', 'skull', 'hercules', 'laocoon', 'capital', 'muff'];
export const randomArt = (not = '') => { const k = AVATAR_KEYS.filter(x => x !== not); return k[Math.floor(Math.random() * k.length)]; };

const escV = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The picture as a lens. `me` carries avatar_kind / avatar_art; `url` is the signed address of an upload.
export function avatarHTML(me, { size = 48, url = '', lang = 'en', cls = '' } = {}) {
  if (me?.avatar_kind === 'upload' && url) {
    return `<span class="avatar up ${cls}" style="--av:${size}px"><img src="${escV(url)}" alt="" decoding="async"></span>`;
  }
  const k = ART[me?.avatar_art] ? me.avatar_art : 'owl';
  const a = ART[k];
  // Avatars sit closer than page lenses: centre on the subject and magnify a little more.
  const W = a.z * 118, H = W / a.ar;
  const style = `width:${W.toFixed(1)}%;left:${(50 - a.fx * W).toFixed(1)}%;top:${(50 - a.fy * H).toFixed(1)}%`;
  return `<span class="avatar ${cls}" style="--av:${size}px" title="${escV(artTitle(k, lang))}"><img src="assets/art/${k}.webp" alt="" style="${style}" decoding="async"></span>`;
}

// File -> clean square WebP blob, or throws Error('image') / Error('too_big').
export async function cleanImage(file) {
  if (!file || !/^image\/(jpeg|png|webp|gif|heic|heif|avif)$/.test(file.type || '')) throw new Error('image');
  if (file.size > 15 * 1024 * 1024) throw new Error('too_big');
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('image'); }
  if (bmp.width < 64 || bmp.height < 64) throw new Error('image');
  const side = Math.min(bmp.width, bmp.height);
  const sx = (bmp.width - side) / 2, sy = (bmp.height - side) / 2;
  for (const [px, q] of [[512, 0.86], [384, 0.8], [320, 0.7]]) {
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, sx, sy, side, side, 0, 0, px, px);
    // WebP where the browser can write it; JPEG otherwise (Safari). Either way, a fresh file without metadata.
    let blob = await new Promise(ok => c.toBlob(ok, 'image/webp', q));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
    if (blob && /^image\/(webp|jpeg)$/.test(blob.type) && blob.size <= 250 * 1024) return blob;
  }
  throw new Error('too_big');
}
