// Cálculos del partido en vivo a partir de la lista de eventos: funciones puras.
// El marcador, los puntos y las faltas NUNCA se guardan aparte: se calculan de los eventos.
//
// Evento de punto:  { id, tipo: 'punto',  jugadorId, valor: 1|2|3, periodo, reloj }
// Evento de falta:  { id, tipo: 'falta',  jugadorId, clase, periodo, reloj }
// Técnica al banco: { id, tipo: 'tecnica_banco', equipoId, capitanId, periodo, reloj }
// Evento de cambio: { id, tipo: 'cambio', equipoId, saleId, entraId, periodo, reloj }
import { FALTAS, PARTIDO } from '../config/reglas.js'

export const etiquetaPeriodo = (periodo) =>
  periodo <= PARTIDO.cuartos ? `Cuarto ${periodo}` : `Tiempo extra ${periodo - PARTIDO.cuartos}`

const cuentaParaEliminacion = (clase) => FALTAS.tipos[clase]?.cuentaParaEliminacion === true
const expulsaDirecto = (clase) => FALTAS.tipos[clase]?.expulsaDirecto === true

/** Por jugador: puntos, triples, tiros libres, faltas y si está eliminado. */
export function estadisticasDeEventos(eventos) {
  const stats = new Map()
  const de = (id) => {
    if (!stats.has(id)) {
      stats.set(id, {
        puntos: 0, triples: 0, libres: 0, faltas: 0, faltasContadas: 0, porClase: {},
        descalificado: false, eliminado: false, motivo: null, claseExpulsion: null,
      })
    }
    return stats.get(id)
  }
  const alBanco = new Map() // equipoId -> técnicas al banco
  eventos.forEach((e) => {
    if (e.tipo === 'tecnica_banco') {
      const cuantas = (alBanco.get(e.equipoId) ?? 0) + 1
      alBanco.set(e.equipoId, cuantas)
      // Se calcula de los eventos: si se borra una de las técnicas, el capitán vuelve a estar habilitado.
      if (e.capitanId && cuantas >= FALTAS.tecnicasBancoParaExpulsarCapitan) de(e.capitanId).expulsadoPorBanco = true
    } else if (e.tipo === 'punto') {
      const s = de(e.jugadorId)
      s.puntos += e.valor
      if (e.valor === 3) s.triples += 1
      if (e.valor === 1) s.libres += 1
    } else if (e.tipo === 'falta') {
      const s = de(e.jugadorId)
      s.faltas += 1
      if (cuentaParaEliminacion(e.clase)) s.faltasContadas += 1
      s.porClase[e.clase] = (s.porClase[e.clase] ?? 0) + 1
      if (expulsaDirecto(e.clase)) s.descalificado = true
    }
  })
  stats.forEach((s) => {
    // Motivo de salida: descalificante, expulsión por acumular (técnicas/antideportivas) o la 5ª falta.
    const tiene = (minimos) => Object.entries(minimos).every(([c, n]) => (s.porClase[c] ?? 0) >= n)
    const claseExpulsion =
      Object.keys(FALTAS.expulsaAlAcumular).find((c) => tiene({ [c]: FALTAS.expulsaAlAcumular[c] })) ??
      (FALTAS.expulsaAlCombinar && tiene(FALTAS.expulsaAlCombinar) ? 'combinada' : undefined)
    if (s.descalificado) s.motivo = 'descalificado'
    else if (claseExpulsion) { s.motivo = 'expulsado'; s.claseExpulsion = claseExpulsion }
    else if (s.faltasContadas >= FALTAS.maxPorJugador) s.motivo = 'faltas'
    else if (s.expulsadoPorBanco) s.motivo = 'banco'
    s.eliminado = s.motivo !== null
  })
  return stats
}

/** Marcador: suma de puntos de cada equipo. `equipoDe`: Map jugadorId -> equipoId. */
export function marcadorDeEventos(eventos, equipoDe, localId) {
  const marcador = { local: 0, visita: 0 }
  eventos.forEach((e) => {
    if (e.tipo !== 'punto') return
    if (equipoDe.get(e.jugadorId) === localId) marcador.local += e.valor
    else marcador.visita += e.valor
  })
  return marcador
}

/** En FIBA el tiempo extra continúa el 4° cuarto para las faltas de equipo. */
const periodoParaFaltasDeEquipo = (periodo) =>
  FALTAS.tiempoExtraContinuaCuarto4 && periodo > PARTIDO.cuartos ? PARTIDO.cuartos : periodo

/** Faltas del equipo en el período indicado (todas las clases suman). */
export function faltasDeEquipo(eventos, equipoDe, equipoId, periodo) {
  const objetivo = periodoParaFaltasDeEquipo(periodo)
  return eventos.filter(
    (e) =>
      e.tipo === 'falta' &&
      equipoDe.get(e.jugadorId) === equipoId &&
      periodoParaFaltasDeEquipo(e.periodo) === objetivo,
  ).length
}

export const enBonus = (faltasDelEquipo) => faltasDelEquipo >= FALTAS.faltasDeEquipoParaBonus

/** Líneas de planilla (puntos por jugador) para guardar al finalizar el partido. */
export function lineasDePlanilla(eventos) {
  const lineas = []
  estadisticasDeEventos(eventos).forEach((s, jugadorId) => {
    if (s.puntos || s.triples || s.faltas) {
      lineas.push({ jugadorId, puntos: s.puntos, triples: s.triples, faltas: s.faltas })
    }
  })
  return lineas
}

/** Técnicas al banco que lleva un equipo en el partido. */
export const tecnicasBancoDe = (eventos, equipoId) =>
  eventos.filter((e) => e.tipo === 'tecnica_banco' && e.equipoId === equipoId).length
