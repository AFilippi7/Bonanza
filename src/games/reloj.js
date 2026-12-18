// Reloj del partido: funciones puras. El reloj no "cuenta": guarda desde cuándo corre,
// así que sigue bien aunque se recargue la página o se bloquee el celular.
// Forma: { base: segundos que quedaban, corriendo: boolean, inicio: milisegundos o null }
import { PARTIDO } from '../config/reglas.js'

export const duracionPeriodo = (periodo) =>
  (periodo <= PARTIDO.cuartos ? PARTIDO.minutosPorCuarto : PARTIDO.minutosTiempoExtra) * 60

export const crearReloj = (segundos) => ({ base: segundos, corriendo: false, inicio: null })

function restanteExacto(reloj, ahora) {
  if (!reloj.corriendo) return reloj.base
  return Math.max(0, reloj.base - Math.max(0, ahora - reloj.inicio) / 1000)
}

/** Segundos que quedan, redondeados hacia arriba (como un tablero: 0:00 recién cuando se acaba). */
export const segundosRestantes = (reloj, ahora = Date.now()) => Math.ceil(restanteExacto(reloj, ahora))

export function iniciarReloj(reloj, ahora = Date.now()) {
  if (reloj.corriendo || reloj.base <= 0) return reloj
  return { base: reloj.base, corriendo: true, inicio: ahora }
}

export function pausarReloj(reloj, ahora = Date.now()) {
  if (!reloj.corriendo) return reloj
  return { base: restanteExacto(reloj, ahora), corriendo: false, inicio: null }
}

/** Fija los segundos que quedan, sin cambiar si estaba corriendo o en pausa. */
export function ajustarReloj(reloj, segundos, ahora = Date.now()) {
  return reloj.corriendo
    ? { base: segundos, corriendo: true, inicio: ahora }
    : { base: segundos, corriendo: false, inicio: null }
}
