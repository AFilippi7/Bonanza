// Tabla de posiciones: función pura. Se calcula siempre a partir de los partidos,
// nunca se guarda aparte.
import { TABLA } from '../config/reglas.js'

const fila = (equipoId) => ({ equipoId, pj: 0, pg: 0, pp: 0, pf: 0, pc: 0, dif: 0, pts: 0, np: 0 })

/** Puntos de tabla que recibe un equipo en un partido. */
function puntosDeTabla(gano, noSePresento) {
  if (gano) return TABLA.puntosVictoria
  return noSePresento ? TABLA.puntosNoPresentacion : TABLA.puntosDerrota
}

function sumar(f, aFavor, enContra, noSePresento) {
  const gano = aFavor > enContra
  f.pj += 1
  f.pf += aFavor
  f.pc += enContra
  if (gano) f.pg += 1
  else f.pp += 1
  if (noSePresento) f.np += 1
  f.pts += puntosDeTabla(gano, noSePresento)
  f.dif = f.pf - f.pc
}

/** Puntos de tabla que sumó cada equipo del grupo solo en los partidos entre ellos. */
function puntosEntreEmpatados(ids, partidos) {
  const grupo = new Set(ids)
  const puntos = Object.fromEntries(ids.map((id) => [id, 0]))
  partidos.forEach((p) => {
    if (!grupo.has(p.localId) || !grupo.has(p.visitaId)) return
    const localGano = p.marcador.local > p.marcador.visita
    puntos[p.localId] += puntosDeTabla(localGano, p.noPresentado === 'local')
    puntos[p.visitaId] += puntosDeTabla(!localGano, p.noPresentado === 'visita')
  })
  return puntos
}

// Valor de cada fila según el criterio (más alto = mejor puesto). Recibe el grupo todavía empatado.
const CRITERIOS = {
  puntos: () => (f) => f.pts,
  diferenciaDePuntos: () => (f) => f.dif,
  resultadoDirecto: (grupo, jugados) => {
    const directo = puntosEntreEmpatados(grupo.map((f) => f.equipoId), jugados)
    return (f) => directo[f.equipoId]
  },
  puntosAFavor: () => (f) => f.pf,
}

/** Ordena por el primer criterio y, a los que siguen iguales, los desempata con los siguientes. */
function ordenar(grupo, [criterio, ...siguientes], jugados) {
  if (grupo.length < 2 || !criterio) return grupo
  const valor = CRITERIOS[criterio](grupo, jugados)
  const valores = [...new Set(grupo.map(valor))].sort((a, b) => b - a)
  return valores.flatMap((v) => ordenar(grupo.filter((f) => valor(f) === v), siguientes, jugados))
}

/**
 * Devuelve las filas ordenadas, con `posicion` (1 = líder).
 * Orden (ver TABLA.desempate): puntos, diferencia de puntos, resultado entre los
 * que siguen empatados, puntos a favor y, si sigue igual, orden alfabético.
 */
export function calcularTabla(equipos, partidos) {
  const filas = new Map(equipos.map((e) => [e.id, fila(e.id)]))
  const nombre = new Map(equipos.map((e) => [e.id, e.nombre]))

  const jugados = partidos.filter(
    (p) => p.estado === 'finalizado' && p.marcador && filas.has(p.localId) && filas.has(p.visitaId),
  )
  jugados.forEach((p) => {
    sumar(filas.get(p.localId), p.marcador.local, p.marcador.visita, p.noPresentado === 'local')
    sumar(filas.get(p.visitaId), p.marcador.visita, p.marcador.local, p.noPresentado === 'visita')
  })

  const alfabetico = [...filas.values()].sort((a, b) => nombre.get(a.equipoId).localeCompare(nombre.get(b.equipoId), 'es'))
  const ordenados = ordenar(alfabetico, TABLA.desempate, jugados)

  return ordenados.map((f, i) => ({ ...f, posicion: i + 1 }))
}
