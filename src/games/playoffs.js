// Llaves de los playoffs: función pura. Solo lee la tabla de posiciones; no guarda ni cambia nada.
import { PLAYOFFS } from '../config/reglas.js'

const lugar = (filas, puesto) => ({ puesto, fila: filas[puesto - 1] ?? null })

/**
 * Arma las llaves a partir de las filas de calcularTabla().
 * Los cuartos salen de los puestos; semifinales y final indican de qué cruce sale cada equipo.
 */
export function armarLlaves(filas) {
  const cuartos = PLAYOFFS.cuartos.map(([mejor, peor], i) => ({
    id: `cuartos-${i + 1}`, lados: [lugar(filas, mejor), lugar(filas, peor)],
  }))
  const semifinales = PLAYOFFS.semifinales.map(([a, b], i) => ({
    id: `semifinal-${i + 1}`,
    lados: [a, b].map((n) => ({ ganadorDe: PLAYOFFS.cuartos[n].map((puesto) => `${puesto}.º`).join(' / ') })),
  }))
  const final = { id: 'final', lados: semifinales.map((_, i) => ({ ganadorDe: `Semifinal ${i + 1}` })) }
  return { cuartos, semifinales, final }
}

/** Partidos de la liga que faltan terminar (todos contra todos, una rueda). 0 = los cruces ya son definitivos. */
export function partidosQueFaltan(equipos, partidos) {
  const total = (equipos.length * (equipos.length - 1)) / 2
  return Math.max(0, total - partidos.filter((p) => p.estado === 'finalizado').length)
}
