// Identificadores únicos para equipos, jugadores, partidos y eventos.

export function crearId(prefijo = 'id') {
  const azar =
    globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefijo}_${Date.now().toString(36)}${azar}`
}
