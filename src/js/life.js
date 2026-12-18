// Life: four personal perspectives (romance, family, work, sex & intimacy), a secondary screen reached from
// "Beyond today" on Today and from "Life" on You. FRONTEND PROTOTYPE ONLY: every text here is a fixed,
// illustrative sample written for founder review. Nothing is read from the chart or the server, and the page
// says so plainly; it must never be presented as a personal reading.
import { lens } from './art.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const LIFE_KEYS = ['romance', 'family', 'work', 'intimacy'];

export const LIFE = {
  en: {
    beyond: 'Beyond today', beyondSub: 'Explore love, family, work and intimacy.',
    life: 'Life', lifeSub: 'Four personal perspectives.',
    back: 'Back', backLife: 'Life',
    sample: 'Sample text for this prototype. These are illustrations, not readings of your chart.',
    reportSample: 'Sample report. Placeholder content, not a reading of your chart.',
    readMore: 'Read more', ahead: 'The months ahead', refs: 'In your chart',
    refsNote: 'The placements behind this perspective will appear here.',
    months: ['Next month', 'In two months', 'In three months'],
    cat: {
      romance: {
        title: 'Romance',
        short: 'You’re not bad at love. You’re very good at auditioning people for a role you never wrote down. Write it down.',
        head: 'The script you never shared',
        lede: 'Most disappointments in love are not about the other person. They are about a brief nobody was given.',
        parts: [
          ['The pattern', 'You notice everything and say almost none of it. Attention is your love language; announcement is not. So people fail tests they didn’t know they were sitting.'],
          ['Where it shows up', 'In the second week, when the charm wears off and the small things start to count. A late reply becomes a verdict. A forgotten detail becomes evidence.'],
          ['A better move', 'Say the quiet part kindly, early, and once. “I like it when you…” is not needy. It is information, and information is attractive.']
        ],
        quote: 'Being understood starts with being specific.',
        ahead: ['Conversations land better than gestures.', 'An old pattern asks for a new ending.', 'Room for something unplanned.']
      },
      family: {
        title: 'Family',
        short: 'Eleven minutes after arriving home you are sixteen again. Not a flaw, just muscle memory. Change one line of the script.',
        head: 'The role you were cast in',
        lede: 'Families keep the first version of you on file. Updating it takes patience, not a speech.',
        parts: [
          ['The pattern', 'You were the reliable one, or the funny one, or the one who left. The role was useful once. It is just a little small for you now.'],
          ['Where it shows up', 'Holidays, group chats, the way one sentence from a parent can undo a week of calm. The reaction is fast because it is old.'],
          ['A better move', 'Don’t argue with the role. Quietly act outside it: one unexpected question, one boundary said warmly, one visit that ends on time.']
        ],
        quote: 'You can love where you come from and still edit the story.',
        ahead: ['A good moment for an overdue call.', 'Listen for what is not being said.', 'Lighter, if you let it be.']
      },
      work: {
        title: 'Work',
        short: 'Your best idea this month will arrive disguised as an irritation. Before you complain about the process, sketch the better one.',
        head: 'Irritation is a brief',
        lede: 'What annoys you at work is usually pointing at something you could do better than the current way.',
        parts: [
          ['The pattern', 'You see the flaw before anyone else, and you say so before you have a fix. People hear criticism; you meant a proposal.'],
          ['Where it shows up', 'Meetings that run long, handovers that lose things, tools everyone hates and nobody changes.'],
          ['A better move', 'Write the alternative on one page. Send it without the essay about why the old way is wrong. Let the better idea do the arguing.']
        ],
        quote: 'Complaints are drafts. Finish one.',
        ahead: ['Visibility for work done quietly.', 'A useful “no” saves a month.', 'Good timing for a bigger ask.']
      },
      intimacy: {
        title: 'Sex & intimacy',
        short: 'Desire likes a little mystery, and lately you’ve been running things like a well-kept calendar. Leave one evening unscheduled.',
        head: 'Closeness without a schedule',
        lede: 'Intimacy is less about technique than about attention, permission and a little surprise.',
        parts: [
          ['The pattern', 'You are generous and thoughtful, and sometimes so organised that there is no room left for curiosity.'],
          ['Where it shows up', 'When closeness starts to feel like another task done well, rather than something you are actually in.'],
          ['A better move', 'Say yes and no plainly, ask one real question, and leave space for something unplanned. Clarity is not the opposite of romance.']
        ],
        quote: 'Wanting and asking can happen in the same breath.',
        ahead: ['Slower is better than more.', 'A conversation worth having in daylight.', 'Playfulness returns.']
      }
    }
  },
  es: {
    beyond: 'Más allá de hoy', beyondSub: 'Explora el amor, la familia, el trabajo y la intimidad.',
    life: 'Vida', lifeSub: 'Cuatro perspectivas personales.',
    back: 'Atrás', backLife: 'Vida',
    sample: 'Textos de muestra para este prototipo. Son ejemplos, no lecturas de tu carta.',
    reportSample: 'Informe de muestra. Contenido provisional, no es una lectura de tu carta.',
    readMore: 'Leer más', ahead: 'Los próximos meses', refs: 'En tu carta',
    refsNote: 'Aquí aparecerán las posiciones que hay detrás de esta perspectiva.',
    months: ['El mes que viene', 'Dentro de dos meses', 'Dentro de tres meses'],
    cat: {
      romance: {
        title: 'Amor',
        short: 'No se te da mal el amor. Se te da de maravilla hacer castings para un papel que nunca has escrito. Escríbelo.',
        head: 'El guion que nunca enseñaste',
        lede: 'Casi todas las decepciones amorosas no van de la otra persona. Van de unas instrucciones que nadie recibió.',
        parts: [
          ['El patrón', 'Te fijas en todo y no dices casi nada. Lo tuyo es prestar atención, no anunciarlo. Así que la gente suspende exámenes a los que no sabía que se presentaba.'],
          ['Dónde se nota', 'En la segunda semana, cuando se pasa el encanto y empiezan a contar los detalles. Un mensaje tardío se convierte en sentencia. Un olvido, en prueba.'],
          ['Mejor así', 'Di lo que callas con cariño, pronto y una sola vez. «Me gusta cuando…» no es pedir demasiado. Es información, y la información atrae.']
        ],
        quote: 'Para que te entiendan, primero hay que concretar.',
        ahead: ['Las conversaciones llegan más que los gestos.', 'Un patrón de siempre pide otro final.', 'Hueco para algo no planeado.']
      },
      family: {
        title: 'Familia',
        short: 'A los once minutos de llegar a casa vuelves a tener dieciséis años. No es un defecto, es memoria muscular. Cambia una frase del guion.',
        head: 'El papel que te tocó',
        lede: 'La familia guarda la primera versión de ti. Actualizarla pide paciencia, no un discurso.',
        parts: [
          ['El patrón', 'Eras la persona responsable, o la graciosa, o la que se fue. El papel sirvió en su momento. Ahora te queda un poco pequeño.'],
          ['Dónde se nota', 'En las fiestas, en el grupo de WhatsApp, en cómo una sola frase de tu madre o tu padre deshace una semana de calma. La reacción es rápida porque es antigua.'],
          ['Mejor así', 'No discutas con el papel. Sal de él sin hacer ruido: una pregunta inesperada, un límite dicho con cariño, una visita que acaba a su hora.']
        ],
        quote: 'Puedes querer de dónde vienes y aun así corregir la historia.',
        ahead: ['Buen momento para esa llamada pendiente.', 'Escucha lo que no se dice.', 'Más ligero, si lo dejas.']
      },
      work: {
        title: 'Trabajo',
        short: 'Tu mejor idea de este mes llegará disfrazada de fastidio. Antes de quejarte del proceso, dibuja uno mejor.',
        head: 'El fastidio es un encargo',
        lede: 'Lo que te molesta en el trabajo suele señalar algo que podrías hacer mejor que como se hace ahora.',
        parts: [
          ['El patrón', 'Ves el fallo antes que nadie y lo dices antes de tener la solución. Los demás oyen una crítica; tú querías proponer algo.'],
          ['Dónde se nota', 'Reuniones que se alargan, traspasos en los que se pierden cosas, herramientas que todo el mundo odia y nadie cambia.'],
          ['Mejor así', 'Escribe la alternativa en una página. Mándala sin el ensayo sobre por qué lo de antes está mal. Que la mejor idea discuta por ti.']
        ],
        quote: 'Las quejas son borradores. Termina uno.',
        ahead: ['Se ve el trabajo hecho en silencio.', 'Un «no» a tiempo ahorra un mes.', 'Buen momento para pedir más.']
      },
      intimacy: {
        title: 'Sexo e intimidad',
        short: 'Al deseo le gusta un poco de misterio, y últimamente lo llevas todo como una agenda impecable. Deja una noche sin planes.',
        head: 'Cercanía sin agenda',
        lede: 'La intimidad tiene menos que ver con la técnica que con la atención, el permiso y alguna sorpresa.',
        parts: [
          ['El patrón', 'Pones atención y cuidado, y a veces lo organizas tanto que no queda sitio para la curiosidad.'],
          ['Dónde se nota', 'Cuando la cercanía empieza a parecer otra tarea bien hecha, en lugar de algo en lo que de verdad estás.'],
          ['Mejor así', 'Di sí y no con claridad, haz una pregunta de verdad y deja hueco para lo imprevisto. La claridad no está reñida con el romanticismo.']
        ],
        quote: 'Desear y pedir caben en la misma frase.',
        ahead: ['Mejor despacio que más.', 'Una conversación que merece tenerse de día.', 'Vuelve el juego.']
      }
    }
  }
};

const ARROW = '<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';

// The compact editorial entry used on Today ("Beyond today") and on You ("Life"). Opens the Life screen.
export function lifeEntry(title, sub, id) {
  return `<a class="beyond" href="#life" id="${id}"><span class="bt"><span class="bh">${esc(title)}</span><span class="bs">${esc(sub)}</span></span>${ARROW}</a>`;
}

const backBtn = label => `<button type="button" class="backbtn" id="lifeBack">${CHEVRON}<span>${esc(label)}</span></button>`;

// The Life screen: four sections, each with a heading, a short illustrative reading, a Read more link and a lens.
// arts: four artwork keys, today's picks for this page (no repeats with other pages).
export function lifeHTML(lang, arts) {
  const L = LIFE[lang] || LIFE.en;
  return `
  <section class="lifev">
    <nav class="subnav">${backBtn(L.back)}</nav>
    <header class="lifehead">
      <h1>${esc(L.life)}</h1>
      <p class="lede">${esc(L.lifeSub)}</p>
      <p class="samplenote">${esc(L.sample)}</p>
    </header>
    ${LIFE_KEYS.map((k, i) => {
      const c = L.cat[k];
      return `<article class="lifesec${i % 2 ? ' flip' : ''}" aria-labelledby="ls-${k}">
        <div class="lstop">
          <div class="lsh"><p class="lnum">${String(i + 1).padStart(2, '0')}</p><h2 id="ls-${k}">${esc(c.title)}</h2></div>
          ${lens(arts[i], lang, 'life', false)}
        </div>
        <p class="lread">${esc(c.short)}</p>
        <a class="more" href="#life/${k}" aria-label="${esc(`${L.readMore}: ${c.title}`)}">${esc(L.readMore)}${ARROW}</a>
      </article>`;
    }).join('')}
  </section>`;
}

// The Read more report: a visual prototype with static placeholder content.
export function lifeReportHTML(lang, key, art) {
  const L = LIFE[lang] || LIFE.en, c = L.cat[key];
  if (!c) return '';
  return `
  <section class="lifev report">
    <nav class="subnav">${backBtn(L.backLife)}</nav>
    <header class="rephead">
      <p class="label">${esc(c.title)}</p>
      <h1>${esc(c.head)}</h1>
      <p class="samplenote">${esc(L.reportSample)}</p>
    </header>
    ${lens(art, lang, 'report')}
    <p class="replede">${esc(c.lede)}</p>
    ${c.parts.map(([h, p]) => `<section class="reppart"><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join('')}
    <blockquote class="pull">${esc(c.quote)}</blockquote>
    <section class="card ahead">
      <p class="label">${esc(L.ahead)}</p>
      <ol>${c.ahead.map((x, i) => `<li><span class="when">${esc(L.months[i])}</span><span>${esc(x)}</span></li>`).join('')}</ol>
    </section>
    <section class="card refs">
      <p class="label">${esc(L.refs)}</p>
      <div class="refph" aria-hidden="true"><i></i><i></i><i></i></div>
      <p class="muted small">${esc(L.refsNote)}</p>
    </section>
  </section>`;
}
