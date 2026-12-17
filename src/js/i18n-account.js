// Words for accounts, sign-in and loading states. English and European Spanish.
export const ACC = {
  en: {
    cont: 'Continue', haveAccount: 'I already have an account',
    upTitle: 'Keep your sky', upSub: 'Create an account to see your readings. Your birth details stay on this device until you confirm your email.',
    inTitle: 'Welcome back', inSub: 'Sign in to read your sky.',
    email: 'Email', password: 'Password', pwHint: 'At least 10 characters.',
    create: 'Create account', signIn: 'Sign in', toIn: 'Already registered? Sign in', toUp: 'New here? Create an account',
    forgot: 'Forgot your password?', back: 'Back',
    consent: 'We store your birth details only to calculate your chart and readings. You can download or delete everything at any time, from You.',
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
      captcha_failed: 'We couldn’t confirm you’re a person. Please try again.'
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
    protoText: 'This is an early version, still in development. Features, readings and design may change, and moments are not yet sent as notifications.'
  },
  es: {
    cont: 'Continuar', haveAccount: 'Ya tengo cuenta',
    upTitle: 'Guarda tu cielo', upSub: 'Crea una cuenta para ver tus lecturas. Tus datos de nacimiento se quedan en este dispositivo hasta que confirmes tu correo.',
    inTitle: 'Hola de nuevo', inSub: 'Entra para leer tu cielo.',
    email: 'Correo electrónico', password: 'Contraseña', pwHint: 'Mínimo 10 caracteres.',
    create: 'Crear cuenta', signIn: 'Entrar', toIn: '¿Ya tienes cuenta? Entra', toUp: '¿Eres nuevo? Crea una cuenta',
    forgot: '¿Has olvidado la contraseña?', back: 'Volver',
    consent: 'Guardamos tus datos de nacimiento solo para calcular tu carta y tus lecturas. Puedes descargarlo o borrarlo todo cuando quieras, desde Tú.',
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
      captcha_failed: 'No hemos podido comprobar que eres una persona. Vuelve a intentarlo.'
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
    protoText: 'Es una versión temprana, todavía en desarrollo. Las funciones, las lecturas y el diseño pueden cambiar, y los momentos todavía no llegan como notificaciones.'
  }
};

// Server error code -> message key.
export function errKey(e) {
  const c = e?.code || '';
  if (e?.status === 0 || c === 'network') return 'network';
  if (e?.status === 429 || /rate_limit/.test(c)) return 'rate';
  if (/captcha/.test(c)) return 'captcha_failed';
  if (['invalid_credentials', 'email_not_confirmed', 'weak_password', 'user_already_exists', 'email_exists'].includes(c)) return c === 'email_exists' ? 'user_already_exists' : c;
  if (c === 'invalid_grant' || /invalid login/i.test(e?.message || '')) return 'invalid_credentials';
  return 'generic';
}
