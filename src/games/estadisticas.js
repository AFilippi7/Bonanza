// Rankings de jugadores: funciones puras.
// Se calculan siempre a partir de las planillas de puntos por jugador de los partidos finalizados.

/** Suma, por jugador, todo lo que anotó en el torneo. */
export function acumularJugadores(estado) {
  const jugadores = new Map(estado.jugadores.map((j) => [j.id, j]))
  const equipos = new Map(estado.equipos.map((e) => [e.id, e]))
  const acumulado = new Map()

  ;(estado.partidos ?? []).forEach((p) => {
    if (p.estado !== 'finalizado' || !p.planilla) return
    p.planilla.forEach((linea) => {
      const jugador = jugadores.get(linea.jugadorId)
      if (!jugador) return
      if (!acumulado.has(jugador.id)) {
        acumulado.set(jugador.id, {
          jugadorId: jugador.id,
          nombre: jugador.nombre,
          camiseta: jugador.camiseta,
          equipoId: jugador.equipoId,
          equipoNombre: equipos.get(jugador.equipoId)?.nombre ?? '',
          puntos: 0,
          triples: 0,
          faltas: 0,
          partidos: 0,
        })
      }
      const fila = acumulado.get(jugador.id)
      fila.puntos += linea.puntos
      fila.triples += linea.triples
      fila.faltas += linea.faltas
      fila.partidos += 1
    })
  })
  return [...acumulado.values()]
}

/** Ordena y asigna posición; quienes tienen el mismo valor principal comparten posición. */
function rankear(filas, principal, secundario) {
  const ordenadas = [...filas]
    .filter((f) => f[principal] > 0)
    .sort(
      (a, b) =>
        b[principal] - a[principal] ||
        b[secundario] - a[secundario] ||
        a.nombre.localeCompare(b.nombre, 'es'),
    )
  let posicion = 0
  return ordenadas.map((f, i) => {
    if (i === 0 || f[principal] !== ordenadas[i - 1][principal]) posicion = i + 1
    return { ...f, posicion }
  })
}

/** Goleadores: más puntos totales; si empatan, más triples. */
export const rankingGoleadores = (estado) => rankear(acumularJugadores(estado), 'puntos', 'triples')

/** Triplistas: más triples convertidos; si empatan, más puntos. */
export const rankingTriples = (estado) => rankear(acumularJugadores(estado), 'triples', 'puntos')

/** Cuántos partidos jugados tienen la planilla de puntos cargada (para avisar si el ranking está incompleto). */
export function coberturaPlanillas(estado) {
  const jugados = (estado.partidos ?? []).filter((p) => p.estado === 'finalizado' && !p.noPresentado)
  return { conPlanilla: jugados.filter((p) => p.planilla).length, jugados: jugados.length }
}

/**
 * Se queda con los primeros `cantidad` del ranking.
 * `empatadosFuera`: cuántos jugadores quedan afuera con el mismo valor que el último de la tabla.
 */
export function recortarRanking(ranking, cantidad, principal) {
  const filas = ranking.slice(0, cantidad)
  const ultimo = filas[filas.length - 1]
  const empatadosFuera = ultimo
    ? ranking.slice(cantidad).filter((f) => f[principal] === ultimo[principal]).length
    : 0
  return { filas, empatadosFuera }
}
