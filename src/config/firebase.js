// Conexión con Firebase (base de datos compartida + login de la Mesa).
// Esta configuración es pública a propósito: va dentro de la página.
// Lo que protege los datos son las reglas de seguridad de Firestore.
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAtHAc-YNvbglfgSWEpisbcQy0NY7paTFc',
  authDomain: 'bonanza-cup.firebaseapp.com',
  projectId: 'bonanza-cup',
  storageBucket: 'bonanza-cup.firebasestorage.app',
  messagingSenderId: '102745262126',
  appId: '1:102745262126:web:c0a3212fc749b078d0f7bf',
}

// Cuenta de la Mesa (creada en Firebase → Authentication). La contraseña NO va acá:
// la escribe la Mesa al ingresar y la verifica Firebase.
export const CUENTA_MESA = 'mesa@bonanza-cup.firebaseapp.com'

