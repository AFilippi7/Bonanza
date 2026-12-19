// ÚNICO módulo que toca localStorage.
// Si algún día se pasa a un backend, se reemplaza solo este archivo.
import { ALMACENAMIENTO } from '../config/reglas.js'

const { prefijo, versionEsquema } = ALMACENAMIENTO
const CLAVE_VERSION = `${prefijo}version`

// Respaldo en memoria por si el navegador bloquea localStorage (modo privado, etc.)
const memoria = new Map()

function hayLocalStorage() {
  try {
    const prueba = `${prefijo}__prueba__`
    globalThis.localStorage.setItem(prueba, '1')
    globalThis.localStorage.removeItem(prueba)
    return true
  } catch {
    return false
  }
}

const nombreCompleto = (clave) => `${prefijo}${clave}`

/** Indica si los datos se guardan de verdad en el navegador. */
export function almacenamientoPersistente() {
  return hayLocalStorage()
}

/** Lee una clave. Si no existe o está dañada, devuelve `porDefecto`. */
export function leer(clave, porDefecto = null) {
  const nombre = nombreCompleto(clave)
  try {
    const crudo = hayLocalStorage() ? globalThis.localStorage.getItem(nombre) : memoria.get(nombre)
    return crudo == null ? porDefecto : JSON.parse(crudo)
  } catch {
    return porDefecto
  }
}

/** Guarda una clave. Devuelve { ok: true } o { ok: false, error }. */
export function guardar(clave, valor) {
  const nombre = nombreCompleto(clave)
  try {
    const texto = JSON.stringify(valor)
    if (hayLocalStorage()) {
      globalThis.localStorage.setItem(nombre, texto)
      globalThis.localStorage.setItem(CLAVE_VERSION, String(versionEsquema))
    } else {
      memoria.set(nombre, texto)
    }
    return { ok: true }
  } catch (error) {
    // Lo más probable: se llenó el espacio (por ejemplo, logos muy pesados).
    return { ok: false, error: error?.name === 'QuotaExceededError' ? 'sin_espacio' : 'error_desconocido' }
  }
}

export function borrar(clave) {
  const nombre = nombreCompleto(clave)
  if (hayLocalStorage()) globalThis.localStorage.removeItem(nombre)
  else memoria.delete(nombre)
}

/** Claves guardadas del torneo, sin el prefijo. */
export function listarClaves() {
  const nombres = hayLocalStorage()
    ? Array.from({ length: globalThis.localStorage.length }, (_, i) => globalThis.localStorage.key(i))
    : Array.from(memoria.keys())
  return nombres
    .filter((n) => n && n.startsWith(prefijo) && n !== CLAVE_VERSION)
    .map((n) => n.slice(prefijo.length))
    .sort()
}

/** Borra todos los datos del torneo (no toca datos de otros sitios). */
export function limpiarTodo() {
  listarClaves().forEach(borrar)
  if (hayLocalStorage()) globalThis.localStorage.removeItem(CLAVE_VERSION)
  else memoria.delete(CLAVE_VERSION)
}

// ---------- Respaldo ----------

/** Devuelve un objeto con todos los datos, listo para descargarlo como JSON. */
export function exportarTodo() {
  const datos = {}
  listarClaves().forEach((clave) => {
    datos[clave] = leer(clave)
  })
  return {
    app: 'torneo-bonanza',
    versionEsquema,
    exportadoEn: new Date().toISOString(),
    datos,
  }
}

/**
 * Reemplaza los datos actuales por los de un respaldo.
 * Valida antes de tocar nada: si algo está mal, no cambia los datos existentes.
 */
export function importarTodo(respaldo) {
  if (!respaldo || typeof respaldo !== 'object' || respaldo.app !== 'torneo-bonanza') {
    return { ok: false, error: 'archivo_invalido' }
  }
  if (typeof respaldo.versionEsquema !== 'number' || respaldo.versionEsquema > versionEsquema) {
    return { ok: false, error: 'version_no_soportada' }
  }
  if (!respaldo.datos || typeof respaldo.datos !== 'object' || Array.isArray(respaldo.datos)) {
    return { ok: false, error: 'archivo_invalido' }
  }

  const copiaPrevia = exportarTodo().datos
  limpiarTodo()
  for (const [clave, valor] of Object.entries(respaldo.datos)) {
    const resultado = guardar(clave, valor)
    if (!resultado.ok) {
      // Si falla a mitad de camino, se restaura lo anterior.
      limpiarTodo()
      Object.entries(copiaPrevia).forEach(([c, v]) => guardar(c, v))
      return { ok: false, error: resultado.error }
    }
  }
  return { ok: true }
}

// ---------- Preferencias de este navegador ----------
// Van con otro prefijo para no mezclarse con los datos del torneo (no entran en el respaldo).
const PREFIJO_PREFERENCIA = 'bonanza-pref:'

export function leerPreferencia(clave) {
  try {
    return globalThis.localStorage.getItem(PREFIJO_PREFERENCIA + clave)
  } catch {
    return null
  }
}

export function guardarPreferencia(clave, valor) {
  try {
    if (valor == null) globalThis.localStorage.removeItem(PREFIJO_PREFERENCIA + clave)
    else globalThis.localStorage.setItem(PREFIJO_PREFERENCIA + clave, valor)
  } catch {
    // Sin localStorage la preferencia dura hasta cerrar la pestaña: no es grave.
  }
}
