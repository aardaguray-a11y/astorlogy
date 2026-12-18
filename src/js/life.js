// Life: four personal perspectives (romance, family, work, sex & intimacy), a secondary screen reached from
// "Beyond today" on Today and from "Life" on You. Every reading here is written on the server from the person's chart
// and today's sky (engine actions `life` and `life_report`); this file only lays out the finished text it receives.
// No Life wording, rule or corpus lives in the public site.
import { lens } from './art.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const LIFE_KEYS = ['romance', 'family', 'work', 'intimacy'];

// Interface words only.
export const LIFE = {
  en: {
    beyond: 'Beyond today', beyondSub: 'Explore love, family, work and intimacy.',
    life: 'Life', lifeSub: 'Four personal perspectives.',
    back: 'Back', backLife: 'Life',
    readMore: 'Read more', ahead: 'The months ahead', refs: 'In your chart',
    showDetails: 'Show details', hideDetails: 'Hide details',
    cat: { romance: { title: 'Romance' }, family: { title: 'Family' }, work: { title: 'Work' }, intimacy: { title: 'Sex & intimacy' } }
  },
  es: {
    beyond: 'Más allá de hoy', beyondSub: 'Explora el amor, la familia, el trabajo y la intimidad.',
    life: 'Vida', lifeSub: 'Cuatro perspectivas personales.',
    back: 'Atrás', backLife: 'Vida',
    readMore: 'Leer más', ahead: 'Los próximos meses', refs: 'En tu carta',
    showDetails: 'Mostrar detalles', hideDetails: 'Ocultar detalles',
    cat: { romance: { title: 'Amor' }, family: { title: 'Familia' }, work: { title: 'Trabajo' }, intimacy: { title: 'Sexo e intimidad' } }
  }
};

const ARROW = '<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';

// The compact editorial entry used on Today ("Beyond today") and on You ("Life"). Opens the Life screen.
export function lifeEntry(title, sub, id) {
  return `<a class="beyond" href="#life" id="${id}"><span class="bt"><span class="bh">${esc(title)}</span><span class="bs">${esc(sub)}</span></span>${ARROW}</a>`;
}

const backBtn = label => `<button type="button" class="backbtn" id="lifeBack">${CHEVRON}<span>${esc(label)}</span></button>`;

// The Life screen: four sections, each with a heading, today's line for that part of life, Read more and a lens.
// lines: { romance, family, work, intimacy } from the server. arts: four artwork keys, today's picks for this page.
export function lifeHTML(lang, arts, lines) {
  const L = LIFE[lang] || LIFE.en;
  return `
  <section class="lifev">
    <nav class="subnav">${backBtn(L.back)}</nav>
    <header class="lifehead">
      <h1>${esc(L.life)}</h1>
      <p class="lede">${esc(L.lifeSub)}</p>
    </header>
    ${LIFE_KEYS.map((k, i) => {
      const c = L.cat[k];
      return `<article class="lifesec${i % 2 ? ' flip' : ''}" aria-labelledby="ls-${k}">
        <div class="lstop">
          <div class="lsh"><p class="lnum">${String(i + 1).padStart(2, '0')}</p><h2 id="ls-${k}">${esc(c.title)}</h2></div>
          ${lens(arts[i], lang, 'life', false)}
        </div>
        <p class="lread">${esc(lines?.[k] || '')}</p>
        <a class="more" href="#life/${k}" aria-label="${esc(`${L.readMore}: ${c.title}`)}">${esc(L.readMore)}${ARROW}</a>
      </article>`;
    }).join('')}
  </section>`;
}

// The Read more report, as the server wrote it: title, lede, sections, a pull quote, the months ahead, and the chart
// facts behind it at the bottom, collapsed under a quiet "Show details" (founder decision 2026-12-18).
export function lifeReportHTML(lang, key, art, r) {
  const L = LIFE[lang] || LIFE.en, c = L.cat[key];
  if (!c || !r) return '';
  return `
  <section class="lifev report">
    <nav class="subnav">${backBtn(L.backLife)}</nav>
    <header class="rephead">
      <p class="label">${esc(r.label || c.title)}</p>
      <h1>${esc(r.title)}</h1>
    </header>
    ${lens(art, lang, 'report')}
    <p class="replede">${esc(r.lede)}</p>
    ${(r.sections || []).map(x => `<section class="reppart"><h2>${esc(x.heading)}</h2><p>${esc(x.body)}</p></section>`).join('')}
    ${r.quote ? `<blockquote class="pull">${esc(r.quote)}</blockquote>` : ''}
    <section class="card ahead">
      <p class="label">${esc(L.ahead)}</p>
      <ol>${(r.ahead || []).map(x => `<li><span class="when">${esc(x.when)}</span><span>${esc(x.text)}</span></li>`).join('')}</ol>
    </section>
    ${r.details?.length ? `<details class="repdetails">
      <summary><span class="sd-show">${esc(L.showDetails)}</span><span class="sd-hide">${esc(L.hideDetails)}</span></summary>
      <div class="refs">
        <p class="label">${esc(L.refs)}</p>
        <ul>${r.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      </div>
    </details>` : ''}
  </section>`;
}
