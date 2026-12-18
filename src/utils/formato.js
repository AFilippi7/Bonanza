// Funciones de formato (puras, sin React).

/** Segundos -> "mm:ss". Nunca devuelve negativos. */
export function formatearReloj(segundos) {
  const total = Math.max(0, Math.floor(segundos))
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

/** Convierte "10:24" a 624 segundos. Devuelve null si el texto no es válido. */
export function leerReloj(texto) {
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(texto).trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** "2026-12-12" -> "sáb, 12 dic". Devuelve '' si la fecha no es válida. */
export function formatearFecha(fecha) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha ?? '')
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** true si el texto es una fecha real con formato AAAA-MM-DD. */
export function esFechaValida(fecha) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha ?? '')
  if (!m) return false
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3])
}
