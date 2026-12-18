// Words for accounts, sign-in and loading states. English and European Spanish.
export const ACC = {
  en: {
    cont: 'Continue', haveAccount: 'I already have an account',
    // profile setup and You
    setupTitle: 'Your profile', setupSub: 'A few details, once. Your birth details are private and only used to calculate your chart.',
    picture: 'Profile picture', shuffle: 'Another artwork', browse: 'Browse the collection', upload: 'Upload a photo', useArt: 'Use an artwork instead',
    browseTitle: 'Choose an artwork', uploading: 'Preparing your photo…',
    imgBad: 'That file isn’t an image we can read. Try a JPEG or PNG.', imgBig: 'That image is too large. Try a smaller one.',
    photoNote: 'Photos are cropped to a square and saved without location or camera details. Only you can see them.',
    displayName: 'Display name', username: 'Username', usernameHint: '3–20 characters: letters, numbers, dot and underscore.',
    unChecking: 'Checking…', unFree: 'Available', unTaken: 'Already taken', unBad: 'Use 3–20 letters, numbers, dots or underscores.',
    nameNeeded: 'Please add a display name.', complete: 'Complete profile', saved: 'Saved.',
    personal: 'Personal information', birthChart: 'Birth chart', preferences: 'Preferences', privacy: 'Privacy',
    emailLabel: 'Email', emailNote: 'Your email is never shown to anyone.', savePersonal: 'Save', saveBirth: 'Save and recalculate',
    profileVis: 'Profile', chartVis: 'Chart', visPrivate: 'Private', visPublic: 'Public',
    privacyNote: 'Everything is private by default. Public profiles aren’t open yet; when they are, a public profile shows only your name, username and picture, and a public chart only your signs. Never your email, phone or birth details.',
    chartNeedsProfile: 'Make your profile public first.',
    bigThree: 'Sun, Moon and Rising',
    upTitle: 'Your sky, read properly.', upSub: 'Create an account, confirm your email, and we’ll calculate the real sky at your birth and today’s sky against it.',
    inTitle: 'Welcome back', inSub: 'Sign in to read your sky.',
    email: 'Email', password: 'Password', pwHint: 'At least 10 characters.',
    create: 'Create account', signIn: 'Sign in', toIn: 'Already registered? Sign in', toUp: 'New here? Create an account',
    forgot: 'Forgot your password?', back: 'Back',
    consent: 'After you confirm your email we’ll ask for your birth details, stored only to calculate your chart and readings. You can download or delete everything at any time, from You.',
    checkTitle: 'Check your inbox', checkSub: e => `We sent a link to ${e}. Open it to confirm your address. It can take a minute.`,
    resend: 'Send the link again', resent: 'Sent. If it doesn’t arrive, check spam.', confirmedElsewhere: 'Confirmed it on another device? Sign in',
    resetTitle: 'Reset your password', resetSub: 'We’ll email you a link to choose a new one.', sendLink: 'Send link',
    resetSent: 'If an account uses that address, a link is on its way.',
    newPwTitle: 'Choose a new password', savePw: 'Save password', pwSaved: 'Password changed.',
    verified: 'Email confirmed. Welcome.', linkBad: 'That link has expired or was already used. Ask for a new one.',
    err: {
      invalid_credentials: 'That email or password isn’t right.',
      email_not_confirmed: 'Please confirm your email first. We can send the link again.',
      weak_password: 'Choose a longer, less common password.',
      user_already_exists: 'An account already uses this email. Sign in instead.',
      rate: 'Too many attempts. Wait a few minutes and try again.',
      network: 'No connection. Check your internet and try again.',
      generic: 'Something went wrong. Please try again.',
      badEmail: 'Enter a valid email address.', shortPw: 'Use at least 10 characters.',
      captcha_failed: 'We couldn’t confirm you’re a person. Please try again.',
      taken: 'That username was just taken. Try another.'
    },
    loading: 'Reading your sky…', loadFail: 'Your reading couldn’t load.', retry: 'Try again', saving: 'Saving your birth details…',
    unavailable: 'This reading isn’t available right now.',
    needBirthTitle: 'One last thing', needBirthSub: 'Tell us when and where you were born, and we’ll calculate your chart.',
    account: 'Account', signedInAs: e => `Signed in as ${e}`, signOut: 'Sign out', changePw: 'Change password',
    exportData: 'Download my data', exportDone: 'Your data has been downloaded.',
    deleteAcc: 'Delete my account', deleteTitle: 'Delete your account?',
    deleteText: 'This permanently deletes your account, birth details, chart and readings. People saved in Together live only on this device and are cleared too. This can’t be undone.',
    deleteConfirm: 'Delete permanently', deleted: 'Your account has been deleted.',
    partnerNote: 'Saved only on this device. Their details go to our server only to calculate this reading and are never stored there.',
    dataText: 'Planet positions are calculated with Astronomy Engine, accurate to about one arcminute. Western tropical zodiac. Birth times are converted to UTC with the historical time zone of the birthplace. Readings are written on our server; your account data is stored in the EU (Frankfurt).',
    protoText: 'This is an early version, still in development. Features, readings and design may change.',
    // notifications (moments)
    momentLabel: 'Moment', momentGone: 'This moment is no longer available.',
    pushTitle: 'Moments', pushInvite: 'Short notes when today’s sky touches your chart, timed to when it happens.',
    pushTurnOn: 'Turn on notifications', pushLater: 'Not now',
    pushOn: 'Notifications are on for this device.', pushOffDevice: 'Notifications are off for this device.',
    pushDenied: 'Notifications are blocked for this site. You can allow them in your browser or system settings.',
    pushInstall: 'On iPhone and iPad, add this app to your Home Screen first (Share, then Add to Home Screen), then open it from there to turn notifications on.',
    pushUnsupported: 'This browser can’t receive notifications.', pushFailed: 'Couldn’t turn on notifications. Try again in a moment.'
  },
  es: {
    cont: 'Continuar', haveAccount: 'Ya tengo cuenta',
    // profile setup and You
    setupTitle: 'Tu perfil', setupSub: 'Unos datos, una sola vez. Tus datos de nacimiento son privados y solo sirven para calcular tu carta.',
    picture: 'Foto de perfil', shuffle: 'Otra obra', browse: 'Ver la colección', upload: 'Subir una foto', useArt: 'Usar una obra',
    browseTitle: 'Elige una obra', uploading: 'Preparando tu foto…',
    imgBad: 'No podemos leer ese archivo como imagen. Prueba con un JPEG o PNG.', imgBig: 'La imagen es demasiado grande. Prueba con otra más pequeña.',
    photoNote: 'Las fotos se recortan en cuadrado y se guardan sin ubicación ni datos de la cámara. Solo tú puedes verlas.',
    displayName: 'Nombre visible', username: 'Nombre de usuario', usernameHint: 'De 3 a 20 caracteres: letras, números, punto y guion bajo.',
    unChecking: 'Comprobando…', unFree: 'Disponible', unTaken: 'Ya está en uso', unBad: 'Usa de 3 a 20 letras, números, puntos o guiones bajos.',
    nameNeeded: 'Añade un nombre visible.', complete: 'Completar perfil', saved: 'Guardado.',
    personal: 'Datos personales', birthChart: 'Carta natal', preferences: 'Preferencias', privacy: 'Privacidad',
    emailLabel: 'Correo electrónico', emailNote: 'Tu correo nunca se muestra a nadie.', savePersonal: 'Guardar', saveBirth: 'Guardar y recalcular',
    profileVis: 'Perfil', chartVis: 'Carta', visPrivate: 'Privado', visPublic: 'Público',
    privacyNote: 'Todo es privado por defecto. Los perfiles públicos aún no están abiertos; cuando lo estén, un perfil público solo mostrará tu nombre, tu usuario y tu foto, y una carta pública solo tus signos. Nunca tu correo, tu teléfono ni tus datos de nacimiento.',
    chartNeedsProfile: 'Primero haz público tu perfil.',
    bigThree: 'Sol, Luna y Ascendente',
    upTitle: 'Tu cielo, bien leído.', upSub: 'Crea una cuenta, confirma tu correo y calcularemos el cielo real de tu nacimiento y el de hoy frente a él.',
    inTitle: 'Hola de nuevo', inSub: 'Entra para leer tu cielo.',
    email: 'Correo electrónico', password: 'Contraseña', pwHint: 'Mínimo 10 caracteres.',
    create: 'Crear cuenta', signIn: 'Entrar', toIn: '¿Ya tienes cuenta? Entra', toUp: '¿Eres nuevo? Crea una cuenta',
    forgot: '¿Has olvidado la contraseña?', back: 'Volver',
    consent: 'Cuando confirmes tu correo te pediremos tus datos de nacimiento, que guardamos solo para calcular tu carta y tus lecturas. Puedes descargarlo o borrarlo todo cuando quieras, desde Tú.',
    checkTitle: 'Mira tu correo', checkSub: e => `Te hemos enviado un enlace a ${e}. Ábrelo para confirmar tu dirección. Puede tardar un minuto.`,
    resend: 'Enviar el enlace otra vez', resent: 'Enviado. Si no llega, mira en spam.', confirmedElsewhere: '¿Lo has confirmado en otro dispositivo? Entra',
    resetTitle: 'Restablecer la contraseña', resetSub: 'Te mandaremos un enlace para elegir una nueva.', sendLink: 'Enviar enlace',
    resetSent: 'Si hay una cuenta con ese correo, el enlace ya va de camino.',
    newPwTitle: 'Elige una contraseña nueva', savePw: 'Guardar contraseña', pwSaved: 'Contraseña cambiada.',
    verified: 'Correo confirmado. Bienvenido.', linkBad: 'Ese enlace ha caducado o ya se ha usado. Pide uno nuevo.',
    err: {
      invalid_credentials: 'El correo o la contraseña no son correctos.',
      email_not_confirmed: 'Confirma primero tu correo. Podemos enviarte el enlace otra vez.',
      weak_password: 'Elige una contraseña más larga y menos común.',
      user_already_exists: 'Ya hay una cuenta con este correo. Entra con ella.',
      rate: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
      network: 'Sin conexión. Revisa tu internet y vuelve a probar.',
      generic: 'Algo ha fallado. Vuelve a intentarlo.',
      badEmail: 'Escribe un correo válido.', shortPw: 'Usa al menos 10 caracteres.',
      captcha_failed: 'No hemos podido comprobar que eres una persona. Vuelve a intentarlo.',
      taken: 'Ese nombre de usuario acaba de ocuparse. Prueba con otro.'
    },
    loading: 'Leyendo tu cielo…', loadFail: 'No se ha podido cargar tu lectura.', retry: 'Reintentar', saving: 'Guardando tus datos de nacimiento…',
    unavailable: 'Esta lectura no está disponible ahora mismo.',
    needBirthTitle: 'Una última cosa', needBirthSub: 'Dinos cuándo y dónde naciste y calcularemos tu carta.',
    account: 'Cuenta', signedInAs: e => `Has entrado como ${e}`, signOut: 'Cerrar sesión', changePw: 'Cambiar contraseña',
    exportData: 'Descargar mis datos', exportDone: 'Tus datos se han descargado.',
    deleteAcc: 'Eliminar mi cuenta', deleteTitle: '¿Eliminar tu cuenta?',
    deleteText: 'Se borrarán para siempre tu cuenta, tus datos de nacimiento, tu carta y tus lecturas. Las personas guardadas en Juntos solo están en este dispositivo y también se borran. No se puede deshacer.',
    deleteConfirm: 'Eliminar para siempre', deleted: 'Tu cuenta se ha eliminado.',
    partnerNote: 'Se guarda solo en este dispositivo. Sus datos llegan a nuestro servidor solo para calcular esta lectura y nunca se guardan allí.',
    dataText: 'Las posiciones planetarias se calculan con Astronomy Engine, con una precisión de un minuto de arco. Zodiaco tropical occidental. La hora de nacimiento se pasa a UTC con el huso horario histórico del lugar de nacimiento. Las lecturas se escriben en nuestro servidor; los datos de tu cuenta se guardan en la UE (Fráncfort).',
    protoText: 'Es una versión temprana, todavía en desarrollo. Las funciones, las lecturas y el diseño pueden cambiar.',
    momentLabel: 'Momento', momentGone: 'Este momento ya no está disponible.',
    pushTitle: 'Momentos', pushInvite: 'Notas breves cuando el cielo de hoy toca tu carta, justo cuando ocurre.',
    pushTurnOn: 'Activar notificaciones', pushLater: 'Ahora no',
    pushOn: 'Las notificaciones están activadas en este dispositivo.', pushOffDevice: 'Las notificaciones están desactivadas en este dispositivo.',
    pushDenied: 'Las notificaciones están bloqueadas para esta web. Puedes permitirlas en los ajustes del navegador o del sistema.',
    pushInstall: 'En iPhone y iPad, primero añade esta app a la pantalla de inicio (Compartir y luego Añadir a pantalla de inicio) y ábrela desde allí para activar las notificaciones.',
    pushUnsupported: 'Este navegador no puede recibir notificaciones.', pushFailed: 'No se han podido activar las notificaciones. Inténtalo de nuevo en un momento.'
  }
};

// Server error code -> message key.
export function errKey(e) {
  const c = e?.code || '';
  if (e?.status === 0 || c === 'network') return 'network';
  if (e?.status === 429 || /rate_limit/.test(c)) return 'rate';
  if (/captcha/.test(c)) return 'captcha_failed';
  if (c === '23505') return 'taken';
  if (['invalid_credentials', 'email_not_confirmed', 'weak_password', 'user_already_exists', 'email_exists'].includes(c)) return c === 'email_exists' ? 'user_already_exists' : c;
  if (c === 'invalid_grant' || /invalid login/i.test(e?.message || '')) return 'invalid_credentials';
  return 'generic';
}
