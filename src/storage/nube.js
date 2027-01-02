// ÚNICO módulo que habla con Firebase: base de datos compartida y login de la Mesa.
//
// Cómo se guarda el torneo en Firestore:
//   torneo/equipos    → { datos: JSON de la lista de equipos }
//   torneo/jugadores  → { datos: JSON de la lista de jugadores }
//   partidos/{id}     → { datos: JSON del partido }   (uno por documento: en vivo se escribe solo el que cambia)
// Se guarda como texto JSON para no depender de las limitaciones de tipos de Firestore
// (valores undefined, listas dentro de listas, etc.): lo que entra es exactamente lo que sale.
import { initializeApp } from 'firebase/app'
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, collection, onSnapshot, writeBatch, getDocs, serverTimestamp, setDoc, deleteDoc,
} from 'firebase/firestore'
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'
import { FIREBASE_CONFIG, CUENTA_MESA } from '../config/firebase.js'

let servicios = null

/** Inicializa Firebase una sola vez (y solo si se usa: los tests no lo tocan). */
function conectar() {
  if (servicios) return servicios
  const app = initializeApp(FIREBASE_CONFIG)
  // Caché local persistente: si se corta internet en la cancha, la Mesa sigue cargando
  // y Firestore sube los cambios solo cuando vuelve la conexión.
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  // Sin getAuth: así no se descarga el código de Google para ventanas emergentes (solo se entra con contraseña).
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  servicios = { db, auth }
  return servicios
}

// Último texto conocido de cada documento ('equipos', 'jugadores', 'p:<id>'):
// si llega igual al que ya está aplicado (por ejemplo, la confirmación de un cambio propio), se ignora.
const ultimo = new Map()

const aTexto = (clave, valor) => {
  const datos = JSON.stringify(valor)
  ultimo.set(clave, datos)
  return { datos, actualizado: serverTimestamp() }
}
/** Devuelve el valor del documento, o undefined si no cambió desde la última vez. */
const deTexto = (clave, snap) => {
  const datos = snap.data()?.datos
  if (typeof datos !== 'string' || ultimo.get(clave) === datos) return undefined
  try {
    const valor = JSON.parse(datos)
    ultimo.set(clave, datos)
    return valor
  } catch {
    return undefined
  }
}

/**
 * Escucha el torneo en tiempo real.
 * - `alInicial({ vacia, equipos, jugadores, partidos })`: una sola vez, cuando llegaron las tres partes.
 *   `vacia` = todavía nadie subió el torneo a la nube.
 * - `alCambiar(cambio)`: después, con { equipos? } | { jugadores? } | { partidos: { cambiados, borrados } }.
 *   Los cambios que hizo este mismo navegador y el servidor todavía no confirmó se ignoran:
 *   ya están en la pantalla.
 * - `alEstado(estado)`: 'conectado' | 'sin_conexion' | 'error'.
 * Devuelve la función para dejar de escuchar.
 */
export function escucharTorneo({ alInicial, alCambiar, alEstado }) {
  const { db } = conectar()
  const inicial = {}
  let entregado = false

  const entregarSiEsta = () => {
    if (entregado || !('equipos' in inicial && 'jugadores' in inicial && 'partidos' in inicial)) return
    entregado = true
    alInicial({
      vacia: inicial.equipos === null,
      equipos: inicial.equipos ?? [],
      jugadores: inicial.jugadores ?? [],
      partidos: inicial.partidos,
    })
  }
  const error = (e) => alEstado?.(e?.code === 'unavailable' ? 'sin_conexion' : 'error')

  const lista = (clave) => (snap) => {
    if (clave === 'equipos') alEstado?.(snap.metadata.fromCache ? 'sin_conexion' : 'conectado')
    if (!entregado) {
      // "No existe" según la caché no alcanza para decir que la nube está vacía: se espera al servidor.
      if (!snap.exists() && snap.metadata.fromCache) return
      inicial[clave] = snap.exists() ? (deTexto(clave, snap) ?? null) : null
      entregarSiEsta()
      return
    }
    if (!snap.exists() || snap.metadata.hasPendingWrites) return
    const valor = deTexto(clave, snap)
    if (valor !== undefined) alCambiar({ [clave]: valor })
  }

  const cortes = [
    onSnapshot(doc(db, 'torneo', 'equipos'), { includeMetadataChanges: true }, lista('equipos'), error),
    onSnapshot(doc(db, 'torneo', 'jugadores'), { includeMetadataChanges: true }, lista('jugadores'), error),
    onSnapshot(collection(db, 'partidos'), (snap) => {
      if (!entregado) {
        inicial.partidos = snap.docs.map((d) => deTexto(`p:${d.id}`, d)).filter(Boolean)
        entregarSiEsta()
        return
      }
      const cambiados = []
      const borrados = []
      snap.docChanges().forEach((c) => {
        if (c.doc.metadata.hasPendingWrites) return
        if (c.type === 'removed') {
          ultimo.delete(`p:${c.doc.id}`)
          borrados.push(c.doc.id)
        } else {
          const partido = deTexto(`p:${c.doc.id}`, c.doc)
          if (partido) cambiados.push(partido)
        }
      })
      if (cambiados.length || borrados.length) alCambiar({ partidos: { cambiados, borrados } })
    }, error),
  ]
  return () => cortes.forEach((cortar) => cortar())
}

/** Sube solo lo que cambió entre dos estados del torneo (compara por referencia). */
export function subirCambios(antes, despues) {
  const { db } = conectar()
  const lote = writeBatch(db)
  let cambios = 0
  if (antes.equipos !== despues.equipos) {
    lote.set(doc(db, 'torneo', 'equipos'), aTexto('equipos', despues.equipos ?? []))
    cambios++
  }
  if (antes.jugadores !== despues.jugadores) {
    lote.set(doc(db, 'torneo', 'jugadores'), aTexto('jugadores', despues.jugadores ?? []))
    cambios++
  }
  if (antes.partidos !== despues.partidos) {
    const previos = new Map((antes.partidos ?? []).map((p) => [p.id, p]))
    for (const p of despues.partidos ?? []) {
      if (previos.get(p.id) !== p) {
        lote.set(doc(db, 'partidos', p.id), aTexto(`p:${p.id}`, p))
        cambios++
      }
      previos.delete(p.id)
    }
    for (const id of previos.keys()) {
      ultimo.delete(`p:${id}`)
      lote.delete(doc(db, 'partidos', id))
      cambios++
    }
  }
  return cambios ? lote.commit() : Promise.resolve()
}

/** Reemplaza todo el torneo de la nube por `estado` (subir los datos de este navegador o un respaldo). */
export async function subirTodo(estado) {
  const { db } = conectar()
  const existentes = await getDocs(collection(db, 'partidos'))
  const lote = writeBatch(db)
  const nuevos = new Set((estado.partidos ?? []).map((p) => p.id))
  existentes.forEach((d) => { if (!nuevos.has(d.id)) lote.delete(d.ref) })
  lote.set(doc(db, 'torneo', 'equipos'), aTexto('equipos', estado.equipos ?? []))
  lote.set(doc(db, 'torneo', 'jugadores'), aTexto('jugadores', estado.jugadores ?? []))
  for (const p of estado.partidos ?? []) lote.set(doc(db, 'partidos', p.id), aTexto(`p:${p.id}`, p))
  await lote.commit()
}

// ---------- MVP de cada fecha (mvp/fecha-N → { datos: JSON de { jugadorId, foto } }) ----------

const refMvp = (fecha) => doc(conectar().db, 'mvp', `fecha-${fecha}`)

/** Avisa el MVP de una fecha (o null) cada vez que cambia. Devuelve la función para dejar de escuchar. */
export function escucharMvp(fecha, alCambiar) {
  return onSnapshot(refMvp(fecha), (snap) => {
    try {
      alCambiar(snap.exists() ? JSON.parse(snap.data().datos) : null)
    } catch {
      alCambiar(null)
    }
  }, () => alCambiar(null))
}

export function guardarMvp(fecha, mvp) {
  return mvp ? setDoc(refMvp(fecha), { datos: JSON.stringify(mvp), actualizado: serverTimestamp() }) : deleteDoc(refMvp(fecha))
}

// ---------- Sesión de la Mesa ----------

/** Avisa cada vez que cambia la sesión: `alCambiar(esMesa)`. Devuelve la función para dejar de escuchar. */
export function escucharSesion(alCambiar) {
  const { auth } = conectar()
  return onAuthStateChanged(auth, (usuario) => alCambiar(usuario?.email === CUENTA_MESA))
}

const ERRORES_LOGIN = {
  'auth/invalid-credential': 'contrasena_incorrecta',
  'auth/wrong-password': 'contrasena_incorrecta',
  'auth/user-not-found': 'contrasena_incorrecta',
  'auth/too-many-requests': 'demasiados_intentos',
  'auth/network-request-failed': 'sin_conexion',
}

/** Ingresa como Mesa. Devuelve { ok } o { ok: false, error }. */
export async function ingresarMesa(contrasena) {
  const { auth } = conectar()
  try {
    await signInWithEmailAndPassword(auth, CUENTA_MESA, contrasena)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: ERRORES_LOGIN[e?.code] ?? 'error_desconocido' }
  }
}

export function salirMesa() {
  const { auth } = conectar()
  return signOut(auth)
}
