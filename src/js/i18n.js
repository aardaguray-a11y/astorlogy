// Interface strings and astrological vocabulary. Spanish is es-ES, written natively.
export const UI = {
  en: {
    moonTonight: 'The Moon tonight, in its real phase', plateTransit: ' sets the tone today', imageBy: 'Image:', plateMoon: ' tonight, in its real phase',
    yourP: p => `Your ${p}`, theirP: p => `their ${p}`, closestContact: 'The closest contact between your charts', nobodyYet: 'Nobody here yet. Add someone whose birth details you know.',
    credits: 'Artwork & credits', creditsNote: 'Planets appear in their natural colours from public-domain NASA imagery. The artworks seen through the lens are public-domain prints and drawings from The Metropolitan Museum of Art’s Open Access collection and Wikimedia Commons, shown in ink only. They are details of real works, not symbols.', dialLabel: 'Today’s sky, a turnable instrument. Arrow keys turn it, Home resets.', dialHint: 'Drag to turn the sky · double-tap to reset', lensWord: 'Lens', skyOf: 'sky of', publicDomain: 'public domain',
    animals: { egret: 'Egret', hare: 'Hare', owl: 'Owl' },
    together: 'Together', addPerson: 'Add a person', label: 'Name or nickname', relation: 'Relationship',
    rel: { friend: 'Friend', partner: 'Partner', family: 'Family', work: 'Colleague' },
    talk: 'How you talk', clash: 'Where you clash', bond: 'What holds you together', noneHere: 'No tight contact here. Neutral ground.',
    noScore: 'No percentage. Two charts are a conversation, not a grade.', between2: 'Between your charts', youRing: 'You (inner)', themRing: 'Them (outer)',
    demoPerson: 'Demo person', storedLocal: 'Stored only on this device.', remove: 'Remove', addSave: 'Add and compare', cancel: 'Cancel',
    prevDay: 'Previous day', nextDay: 'Next day', backToday: 'Back to today', previewDay: 'Preview of another day',
    why: 'Why today sounds like this', season: 'Long view', scoreL: 'weight', threshold: 'threshold', prototype: 'Prototype',
    seasonLine: (t, n) => ({
      Jupiter: `Jupiter is crossing your natal ${n} for a few weeks. Traditionally a season of widening: say yes to the invitation you would normally overthink, and keep a little in reserve.`,
      Saturn: `For a few weeks, Saturn is pressing on your natal ${n}. Traditionally it asks what is load-bearing. Fewer commitments, done properly, will feel better than more done in a hurry.`,
      Uranus: `Uranus is unsettling your natal ${n} this season. Old routines may suddenly feel too small. Change one thing on purpose before restlessness changes three by accident.`,
      Neptune: `Neptune is softening the edges of your natal ${n}. Read it as a season for imagination rather than decisions: write things down and check them on a clearer day.`,
      Pluto: `Pluto is working slowly on your natal ${n}. Traditionally a long, private renovation: something is being rebuilt from the foundations, and it does not need an audience.`
    })[t],
    edit: 'Edit',
    shareNow: 'Share card', saveImg: 'Save image', copyImg: 'Copy image', copyLink: 'Copy link', imgCopied: 'Image copied', linkCopied: 'Link copied',
    saved: 'Image saved', savedFallback: 'This browser can’t share images, so it was saved instead.',
    copyImgFail: 'This browser can’t copy images. Save it instead.', holdToSave: 'Press and hold the image to save it.',
    imgFail: 'The image couldn’t be prepared. You can still copy the link.',
    pubLead: 'A reading of today’s real sky, shared anonymously.', pubCta: 'Get your own reading', pubOpen: 'Open your reading',
    pubBad: 'This card link is incomplete.', pubNote: 'Real planetary positions. Astrology as entertainment and reflection, not prediction.',
    today: 'Today', chart: 'Chart', sky: 'Sky', you: 'You',
    headline: 'The Headline', skyNote: 'Sky Note', between: 'Between the Lines', privateOnly: 'Only you see this',
    notToday: 'Not today', notTodayDone: 'Swapped for a softer one from the same sky.', share: 'Share card', report: 'This crossed a line',
    reported: 'Thanks. In the live app this goes to a human editor.',
    exact: 'exact', exactAt: 'exact at', applying: 'building', separating: 'easing',
    moments: 'Moments today', momentsNote: 'Prototype: in the app these arrive as notifications.',
    noMoments: 'No qualifying moments today. That is a valid number.',
    register: { roast: 'Roast', boost: 'Boost', celebrate: 'Celebrate', charm: 'Charm', steady: 'Steady' },
    noStrong: 'No transit clears the threshold today, so the voice defaults to Roast.',
    strongest: 'Strongest transit today',
    shareTitle: 'Share card', shareHint: 'Public layers only: Headline, Sky Note, date, sign. No name, no birth data, nothing private.', copy: 'Copy text', copied: 'Copied', close: 'Close',
    bigThree: 'Your big three', planets: 'Planets', housesT: 'Houses', aspects: 'Aspects',
    rising: 'Rising', sunSign: 'Sun', moonSign: 'Moon',
    house: 'House', inHouse: n => `house ${n}`, retro: 'retrograde', noTime: 'No birth time',
    noTimeNote: 'Without a birth time there are no houses, no Ascendant, and the Moon’s exact degree is unknown. Add a time in You to unlock them.',
    moonRange: (a, b) => `The Moon moved from ${a} to ${b} that day.`,
    usingSystem: s => `Houses: ${s}`, fallbackNote: 'Placidus can’t be calculated reliably at this birthplace’s latitude, so we switched to Porphyry automatically.',
    clockNote: f => `Your birth clock isn’t known: Beijing time or Xinjiang time, ${f.hours === 3 ? 'three' : 'two'} hours apart on your birth date. This chart uses Beijing time. With Xinjiang time, your Rising sign would be ${f.asc[1]} instead of ${f.asc[0]}, the Midheaven ${f.mc[1]} instead of ${f.mc[0]}, and the Moon ${f.moon[1]} instead of ${f.moon[0]}. ${f.moved.length ? 'These would change house: ' + f.moved.join(', ') + '.' : 'No planet would change house.'} Until you know, daily readings leave out your Rising sign and Midheaven. You can change the clock in You.`,
    whatItIs: 'What it is', inYourChart: 'In your chart', theFact: 'The calculation',
    tapHint: 'Tap any planet, house or line on the wheel.',
    skyNow: 'The sky right now', skyNowSub: 'Positions update live. The orbit view is to scale in direction, compressed in distance.',
    signVsConst: 'Sign vs. constellation', signVsConstNote: 'Signs are 30° slices measured from the equinox. Constellations are star patterns of uneven size. They no longer line up, and we show both, labelled honestly.',
    sign: 'Sign', constellation: 'Constellation',
    moonPhase: 'Moon', illum: 'lit',
    profile: 'Birth data', name: 'First name (optional, never shared)', date: 'Date of birth', time: 'Time of birth', unknownTime: 'I don’t know my birth time',
    place: 'Place of birth', search: 'Search a city', save: 'Save and recalculate', language: 'Language',
    notifications: 'Notifications', notifAll: 'All moments', notifMorning: 'Morning only', notifOff: 'Off', notifNote: 'Prototype: this setting is saved but nothing is sent.',
    advanced: 'Advanced settings', houseSystem: 'House system', current: 'In use',
    systems: {
      placidus: ['Placidus', 'Divides the sky by time: each house is a third of the time a point takes to rise to its highest point or to set. The most common modern system. Default.'],
      porphyry: ['Porphyry', 'Splits each quarter between the Ascendant and Midheaven into three equal parts. Works at every latitude; used automatically where Placidus fails.'],
      wholesign: ['Whole Sign', 'The sign on your Ascendant becomes the whole first house, the next sign the second, and so on. The oldest system, simple and clean.']
    },
    recalcDone: 'Chart, interpretations and moments recalculated.',
    aboutData: 'About the data',
    aboutText: 'Planet positions are calculated in your browser with Astronomy Engine, accurate to about one arcminute. Western tropical zodiac. Birth times are converted to UTC with the historical time zone of the birthplace.',
    about: 'About', aboutProto: 'This prototype', aboutProtoText: 'This is an early prototype, still in development. Features, readings and design may change, and moments are not yet sent as notifications.', astroLabel: 'Astrology', astroText: 'Astrology is presented as entertainment and reflection, not prediction. Nothing here promises luck, success, romance or misfortune.',
    onboardTitle: 'Your sky, read properly.',
    onboardSub: 'Tell us when and where you were born. We calculate the real sky at that moment, and today’s sky against it.',
    begin: 'Calculate my chart', demoProfile: 'Use demo birth data',
    demoBadge: 'Demo birth data',
    orb: 'orb', of: 'of',
    houseCusp: 'Cusp', ruler: 'Traditional ruler', planetsHere: 'Planets here', empty: 'No planets here. The house still matters: look at its sign and ruler.',
    angles: { Asc: 'Ascendant', MC: 'Midheaven' }
  },
  es: {
    moonTonight: 'La Luna esta noche, en su fase real', plateTransit: ' marca el tono de hoy', imageBy: 'Imagen:', plateMoon: ' esta noche, en su fase real',
    yourP: p => `Tu ${p}`, theirP: p => `su ${p}`, closestContact: 'El contacto más estrecho entre vuestras cartas', nobodyYet: 'Aún no hay nadie. Añade a alguien cuyos datos de nacimiento conozcas.',
    credits: 'Obras y créditos', creditsNote: 'Los planetas aparecen con sus colores naturales a partir de imágenes de la NASA de dominio público. Las obras que se ven a través de la lente son grabados y dibujos de dominio público de la colección Open Access del Metropolitan Museum of Art y de Wikimedia Commons, solo en tinta. Son detalles de obras reales, no símbolos.', dialLabel: 'El cielo de hoy, un instrumento que puedes girar. Las flechas lo giran; Inicio lo restablece.', dialHint: 'Arrastra para girar el cielo · doble toque: volver', lensWord: 'Lente', skyOf: 'cielo del', publicDomain: 'dominio público',
    animals: { egret: 'Garceta', hare: 'Liebre', owl: 'Búho campestre' },
    together: 'Afinidad', addPerson: 'Añadir a alguien', label: 'Nombre o apodo', relation: 'Relación',
    rel: { friend: 'Amistad', partner: 'Pareja', family: 'Familia', work: 'Trabajo' },
    talk: 'Cómo habláis', clash: 'Dónde chocáis', bond: 'Qué os une', noneHere: 'Aquí no hay contactos cerrados. Terreno neutral.',
    noScore: 'Sin porcentajes. Dos cartas son una conversación, no una nota.', between2: 'Entre vuestras cartas', youRing: 'Tú (dentro)', themRing: 'Su carta (fuera)',
    demoPerson: 'Persona de demostración', storedLocal: 'Se guarda solo en este dispositivo.', remove: 'Quitar', addSave: 'Añadir y comparar', cancel: 'Cancelar',
    prevDay: 'Día anterior', nextDay: 'Día siguiente', backToday: 'Volver a hoy', previewDay: 'Vista previa de otro día',
    why: 'Por qué hoy suena así', season: 'A largo plazo', scoreL: 'peso', threshold: 'umbral', prototype: 'Prototipo',
    seasonLine: (t, n) => ({
      Jupiter: `Júpiter cruza tu ${n} natal durante unas semanas. Tradicionalmente es una etapa de apertura: di que sí a esa invitación a la que normalmente le darías mil vueltas, y guarda algo de energía en reserva.`,
      Saturn: `Durante unas semanas, Saturno presiona tu ${n} natal. Tradicionalmente pregunta qué es lo que sostiene todo lo demás. Menos compromisos, bien hechos, te sentarán mejor que muchos hechos deprisa.`,
      Uranus: `Urano está agitando tu ${n} natal esta temporada. Puede que las rutinas de siempre se te queden pequeñas de repente. Cambia una cosa a propósito antes de que la inquietud cambie tres por accidente.`,
      Neptune: `Neptuno difumina los bordes de tu ${n} natal. Tómalo como una etapa para imaginar más que para decidir: apunta las ideas y revísalas en un día más claro.`,
      Pluto: `Plutón trabaja despacio sobre tu ${n} natal. Tradicionalmente es una reforma larga y discreta: algo se está reconstruyendo desde los cimientos, y no necesita público.`
    })[t],
    edit: 'Editar',
    shareNow: 'Compartir', saveImg: 'Guardar imagen', copyImg: 'Copiar imagen', copyLink: 'Copiar enlace', imgCopied: 'Imagen copiada', linkCopied: 'Enlace copiado',
    saved: 'Imagen guardada', savedFallback: 'Este navegador no permite compartir imágenes, así que la hemos guardado.',
    copyImgFail: 'Este navegador no puede copiar imágenes. Mejor guárdala.', holdToSave: 'Mantén pulsada la imagen para guardarla.',
    imgFail: 'No hemos podido preparar la imagen. Aún puedes copiar el enlace.',
    pubLead: 'Una lectura del cielo real de hoy, compartida de forma anónima.', pubCta: 'Descubre la tuya', pubOpen: 'Abrir tu lectura',
    pubBad: 'Este enlace está incompleto.', pubNote: 'Posiciones planetarias reales. Astrología como entretenimiento y reflexión, no como predicción.',
    today: 'Hoy', chart: 'Carta', sky: 'Cielo', you: 'Tú',
    headline: 'El Titular', skyNote: 'Nota del cielo', between: 'Entre líneas', privateOnly: 'Solo lo ves tú',
    notToday: 'Hoy no', notTodayDone: 'Cambiado por uno más suave del mismo cielo.', share: 'Tarjeta para compartir', report: 'Esto se ha pasado',
    reported: 'Gracias. En la app real, esto lo revisa una persona del equipo editorial.',
    exact: 'exacto', exactAt: 'exacto a las', applying: 'acercándose', separating: 'alejándose',
    moments: 'Momentos de hoy', momentsNote: 'Prototipo: en la app llegarán como notificaciones.',
    noMoments: 'Hoy no hay momentos que lo merezcan. Cero también es una cifra válida.',
    register: { roast: 'Zasca', boost: 'Impulso', celebrate: 'Brindis', charm: 'Encanto', steady: 'Calma' },
    noStrong: 'Hoy ningún tránsito supera el umbral, así que la voz vuelve a su registro de zasca.',
    strongest: 'Tránsito más fuerte de hoy',
    shareTitle: 'Tarjeta para compartir', shareHint: 'Solo las capas públicas: Titular, Nota del cielo, fecha y signo. Ni nombre, ni datos de nacimiento, ni nada privado.', copy: 'Copiar texto', copied: 'Copiado', close: 'Cerrar',
    bigThree: 'Tus tres grandes', planets: 'Planetas', housesT: 'Casas', aspects: 'Aspectos',
    rising: 'Ascendente', sunSign: 'Sol', moonSign: 'Luna',
    house: 'Casa', inHouse: n => `casa ${n}`, retro: 'retrógrado', noTime: 'Sin hora de nacimiento',
    noTimeNote: 'Sin hora de nacimiento no hay casas ni Ascendente, y el grado exacto de la Luna es desconocido. Añade la hora en Tú para verlos.',
    moonRange: (a, b) => `Ese día la Luna pasó de ${a} a ${b}.`,
    usingSystem: s => `Casas: ${s}`, fallbackNote: 'En la latitud de tu lugar de nacimiento, Placidus no se puede calcular con fiabilidad, así que hemos pasado a Porphyry automáticamente.',
    clockNote: f => `No sabemos con qué hora se registró tu nacimiento: la de Pekín o la de Xinjiang, que en esa fecha se llevaban ${f.hours === 3 ? 'tres' : 'dos'} horas. Esta carta usa la hora de Pekín. Con la hora de Xinjiang, tu Ascendente sería ${f.asc[1]} en lugar de ${f.asc[0]}, el Medio Cielo ${f.mc[1]} en lugar de ${f.mc[0]} y la Luna ${f.moon[1]} en lugar de ${f.moon[0]}. ${f.moved.length ? 'Cambiarían de casa: ' + f.moved.join(', ') + '.' : 'Ningún planeta cambiaría de casa.'} Mientras no lo sepas, las lecturas diarias no tienen en cuenta tu Ascendente ni tu Medio Cielo. Puedes cambiar la hora en Tú.`,
    whatItIs: 'Qué es', inYourChart: 'En tu carta', theFact: 'El cálculo',
    tapHint: 'Toca cualquier planeta, casa o línea de la rueda.',
    skyNow: 'El cielo ahora mismo', skyNowSub: 'Las posiciones se actualizan en directo. La vista orbital respeta las direcciones y comprime las distancias.',
    signVsConst: 'Signo frente a constelación', signVsConstNote: 'Los signos son tramos de 30° medidos desde el equinoccio. Las constelaciones son grupos de estrellas de tamaños desiguales. Ya no coinciden, y mostramos ambos con su nombre real.',
    sign: 'Signo', constellation: 'Constelación',
    moonPhase: 'Luna', illum: 'iluminada',
    profile: 'Datos de nacimiento', name: 'Nombre (opcional, nunca se comparte)', date: 'Fecha de nacimiento', time: 'Hora de nacimiento', unknownTime: 'No sé mi hora de nacimiento',
    place: 'Lugar de nacimiento', search: 'Busca una ciudad', save: 'Guardar y recalcular', language: 'Idioma',
    notifications: 'Notificaciones', notifAll: 'Todos los momentos', notifMorning: 'Solo por la mañana', notifOff: 'Desactivadas', notifNote: 'Prototipo: el ajuste se guarda, pero no se envía nada.',
    advanced: 'Ajustes avanzados', houseSystem: 'Sistema de casas', current: 'En uso',
    systems: {
      placidus: ['Placidus', 'Divide el cielo por tiempo: cada casa es un tercio de lo que tarda un punto en subir a lo más alto o en ponerse. El sistema moderno más usado. Por defecto.'],
      porphyry: ['Porphyry', 'Reparte en tres partes iguales cada cuadrante entre el Ascendente y el Medio Cielo. Funciona en cualquier latitud y se usa automáticamente donde Placidus falla.'],
      wholesign: ['Signos enteros', 'El signo del Ascendente ocupa toda la casa 1, el siguiente la casa 2, y así sucesivamente. El sistema más antiguo, sencillo y limpio.']
    },
    recalcDone: 'Carta, interpretaciones y momentos recalculados.',
    aboutData: 'Sobre los datos',
    aboutText: 'Las posiciones planetarias se calculan en tu navegador con Astronomy Engine, con una precisión de un minuto de arco. Zodiaco tropical occidental. La hora de nacimiento se pasa a UTC con el huso horario histórico del lugar de nacimiento.',
    about: 'Acerca de', aboutProto: 'Este prototipo', aboutProtoText: 'Es un prototipo en desarrollo. Las funciones, las lecturas y el diseño pueden cambiar, y los momentos todavía no llegan como notificaciones.', astroLabel: 'Astrología', astroText: 'La astrología se presenta como entretenimiento y reflexión, no como predicción. Nada de lo que ves aquí promete suerte, éxito, amor ni desgracia.',
    onboardTitle: 'Tu cielo, bien leído.',
    onboardSub: 'Dinos cuándo y dónde naciste. Calculamos el cielo real de ese momento, y el de hoy frente a él.',
    begin: 'Calcular mi carta', demoProfile: 'Usar datos de demostración',
    demoBadge: 'Datos de demostración',
    orb: 'orbe', of: 'de',
    houseCusp: 'Cúspide', ruler: 'Regente tradicional', planetsHere: 'Planetas aquí', empty: 'No hay planetas aquí. La casa sigue contando: fíjate en su signo y su regente.',
    angles: { Asc: 'Ascendente', MC: 'Medio Cielo' }
  }
};

export const GLYPH = {
  Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇', Asc: 'AC', MC: 'MC'
};
export const SIGN_GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

export const NAMES = {
  en: {
    planet: { Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn', Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto', Asc: 'Ascendant', MC: 'Midheaven' },
    sign: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
    aspect: { conj: 'conjunct', sex: 'sextile', sq: 'square', tri: 'trine', opp: 'opposite' },
    aspectNoun: { conj: 'Conjunction', sex: 'Sextile', sq: 'Square', tri: 'Trine', opp: 'Opposition' }
  },
  es: {
    planet: { Sun: 'Sol', Moon: 'Luna', Mercury: 'Mercurio', Venus: 'Venus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Neptuno', Pluto: 'Plutón', Asc: 'Ascendente', MC: 'Medio Cielo' },
    sign: ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'],
    aspect: { conj: 'en conjunción con', sex: 'en sextil con', sq: 'en cuadratura con', tri: 'en trígono con', opp: 'en oposición a' },
    aspectNoun: { conj: 'Conjunción', sex: 'Sextil', sq: 'Cuadratura', tri: 'Trígono', opp: 'Oposición' }
  }
};

// Spanish articles for planet names used as a sentence subject.
const ES_ART = { Sun: 'el', Moon: 'la' };
export const esPlanet = (p, cap) => { const a = ES_ART[p]; const s = (a ? a + ' ' : '') + NAMES.es.planet[p]; return cap ? s[0].toUpperCase() + s.slice(1) : s; };

export function fmtDeg(lon, lang) {
  const n = ((lon % 360) + 360) % 360, s = Math.floor(n / 30), d = n % 30;
  let deg = Math.floor(d), min = Math.round((d - deg) * 60);
  if (min === 60) { deg += 1; min = 0; }
  return `${deg}°${String(min).padStart(2, '0')}′ ${NAMES[lang].sign[s]}`;
}
