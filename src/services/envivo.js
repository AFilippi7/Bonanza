// Partido en vivo: transiciones de estado. Funciones puras (sin React ni localStorage).
// Estados del partido: programado → en_juego ⇄ en_revision → finalizado.
// Mismo contrato que el resto: { ok: true, estado, partido, ... } o { ok: false, error }.
// `ahora` (milisegundos) se puede pasar para probar sin depender del reloj real.
import { PARTIDO, PLANTEL, FALTAS } from '../config/reglas.js'
import { crearId } from '../utils/ids.js'
import {
  crearReloj, duracionPeriodo, segundosRestantes, iniciarReloj, pausarReloj, ajustarReloj,
} from '../games/reloj.js'
import { estadisticasDeEventos, marcadorDeEventos, lineasDePlanilla } from '../games/partidoVivo.js'
import { textoErrorPartido } from './partidos.js'

export const ERRORES_VIVO = {
  partido_no_programado: 'El partido ya empezó o ya tiene resultado.',
  partido_no_en_juego: 'El partido no está en juego.',
  quinteto_incompleto: `Cada equipo necesita exactamente ${PARTIDO.jugadoresEnCancha} jugadores en cancha, sin repetir.`,
  federados_en_cancha: `Máximo ${PLANTEL.maxFederadosEnCancha} federados en cancha por equipo.`,
  jugador_no_en_cancha: 'Ese jugador no está en cancha.',
  jugador_en_cancha: 'Ese jugador ya está en cancha.',
  jugador_eliminado: 'Ese jugador está eliminado (faltas o descalificación).',
  valor_invalido: `Los puntos válidos son ${PARTIDO.puntosValidos.join(', ')}.`,
  falta_invalida: 'Tipo de falta desconocido.',
  periodo_invalido: 'El período no es válido.',
  evento_inexistente: 'El evento no existe.',
  evento_no_borrable: 'Los cambios no se pueden borrar: corregí el quinteto.',
  reloj_invalido: 'Ese tiempo no es válido para el período.',
  periodo_terminado: 'El tiempo del período terminó: pasá al siguiente o ajustá el reloj.',
  empate_en_revision: 'El partido está empatado: volvé al partido y jugá el tiempo extra.',
  sin_puntos: 'No hay puntos cargados.',
  no_se_puede_reabrir: 'Este partido no se cargó desde el partido en vivo.',
  tiempo_muerto_usado: 'Ese equipo ya usó su tiempo muerto de este cuarto.',
  tiempo_muerto_en_curso: 'Hay un tiempo muerto en curso: terminalo para seguir con el reloj.',
  sin_tiempo_muerto: 'No hay un tiempo muerto en curso.',
  lado_invalido: 'Equipo desconocido.',
}

export const textoErrorVivo = (codigo) => ERRORES_VIVO[codigo] ?? textoErrorPartido(codigo)

const falla = (error, extra = {}) => ({ ok: false, error, ...extra })
const partidosDe = (estado) => estado.partidos ?? []
const buscar = (estado, id) => partidosDe(estado).find((p) => p.id === id)
const reemplazar = (estado, partido) => ({
  ...estado,
  partidos: partidosDe(estado).map((p) => (p.id === partido.id ? partido : p)),
})
const salida = (estado, partido, extra = {}) => ({ ok: true, partido, estado: reemplazar(estado, partido), ...extra })

function plantelesDe(estado, partido) {
  const jugadores = estado.jugadores.filter((j) => j.equipoId === partido.localId || j.equipoId === partido.visitaId)
  return {
    jugadores: new Map(jugadores.map((j) => [j.id, j])),
    equipoDe: new Map(jugadores.map((j) => [j.id, j.equipoId])),
  }
}
const ladoDe = (partido, equipoId) => (equipoId === partido.localId ? 'local' : 'visita')
const nombreEquipo = (estado, id) => estado.equipos.find((e) => e.id === id)?.nombre ?? ''

/** Marcador actual de un partido con `vivo`. */
export function marcadorEnVivo(estado, partido) {
  const { equipoDe } = plantelesDe(estado, partido)
  return marcadorDeEventos(partido.vivo?.eventos ?? [], equipoDe, partido.localId)
}

function validarQuinteto(estado, equipoId, ids, eliminados = new Set()) {
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.length !== PARTIDO.jugadoresEnCancha) {
    return { error: 'quinteto_incompleto', equipo: nombreEquipo(estado, equipoId) }
  }
  const jugadores = ids.map((id) => estado.jugadores.find((j) => j.id === id))
  if (jugadores.some((j) => !j || j.equipoId !== equipoId)) return { error: 'jugador_ajeno' }
  if (jugadores.some((j) => eliminados.has(j.id))) return { error: 'jugador_eliminado' }
  if (jugadores.filter((j) => j.federado).length > PLANTEL.maxFederadosEnCancha) {
    return { error: 'federados_en_cancha', equipo: nombreEquipo(estado, equipoId) }
  }
  return { ids }
}

/** Tiempos muertos usados por cada equipo, por número de cuarto: { local: [1, 3], visita: [] }. */
export const muertosDe = (vivo) => vivo.tiemposMuertos ?? { local: [], visita: [] }

/** Segundos que faltan del tiempo muerto en curso (0 si no hay ninguno). */
export function segundosTiempoMuerto(vivo, ahora = Date.now()) {
  const activo = vivo.tiempoMuertoActivo
  if (!activo) return 0
  const restan = PARTIDO.tiempoMuerto.duracionSegundos - Math.max(0, ahora - activo.inicio) / 1000
  return Math.max(0, Math.ceil(restan))
}

/** Jugadores que ya no pueden estar en cancha (faltas o descalificación). */
export const eliminadosDe = (vivo) => {
  const s = new Set()
  estadisticasDeEventos(vivo.eventos).forEach((st, id) => st.eliminado && s.add(id))
  return s
}

// ---------- Inicio ----------

/** Empieza el partido con el quinteto inicial de cada equipo: { local: [ids], visita: [ids] }. */
export function iniciarPartido(estado, partidoId, quintetos, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'programado') return falla('partido_no_programado')

  const local = validarQuinteto(estado, partido.localId, quintetos?.local)
  if (local.error) return falla(local.error, { equipo: local.equipo })
  const visita = validarQuinteto(estado, partido.visitaId, quintetos?.visita)
  if (visita.error) return falla(visita.error, { equipo: visita.equipo })

  return salida(estado, {
    ...partido,
    estado: 'en_juego',
    marcador: null,
    noPresentado: null,
    planilla: null,
    vivo: {
      cuarto: 1,
      reloj: crearReloj(duracionPeriodo(1)),
      enCancha: { local: local.ids, visita: visita.ids },
      eventos: [],
      iniciadoEn: ahora,
      tiemposMuertos: { local: [], visita: [] },
      tiempoMuertoActivo: null, // { lado, inicio } mientras dura
      // Hay que confirmar los 5 de cada equipo antes de seguir: true al empezar un cuarto, 'tiempo_muerto' si se pidió uno.
      quintetoPendiente: false,
    },
  })
}

// ---------- Reloj y períodos ----------

/** accion: 'iniciar' | 'pausar' | 'ajustar' (con `segundos`). */
export function controlarReloj(estado, partidoId, accion, segundos = null, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  const { vivo } = partido

  let reloj = vivo.reloj
  if (accion === 'iniciar') {
    if (vivo.tiempoMuertoActivo) return falla('tiempo_muerto_en_curso')
    if (segundosRestantes(reloj, ahora) <= 0) return falla('periodo_terminado')
    reloj = iniciarReloj(reloj, ahora)
  } else if (accion === 'pausar') {
    reloj = pausarReloj(reloj, ahora)
  } else if (accion === 'ajustar') {
    if (!Number.isInteger(segundos) || segundos < 0 || segundos > duracionPeriodo(vivo.cuarto)) {
      return falla('reloj_invalido')
    }
    reloj = ajustarReloj(reloj, segundos, ahora)
  }
  return salida(estado, { ...partido, vivo: { ...vivo, reloj } })
}

/**
 * Termina el período actual. Devuelve `siguiente`:
 *  'cuarto' | 'tiempo_extra' (el partido sigue) o 'revision' (terminó en el 4° o en un tiempo extra).
 */
export function terminarPeriodo(estado, partidoId, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  const { vivo } = partido

  const { local, visita } = marcadorEnVivo(estado, partido)
  const pausado = pausarReloj(vivo.reloj, ahora)
  const sinMuerto = { ...vivo, tiempoMuertoActivo: null }

  if (vivo.cuarto < PARTIDO.cuartos || local === visita) {
    const cuarto = vivo.cuarto + 1
    const siguiente = cuarto <= PARTIDO.cuartos ? 'cuarto' : 'tiempo_extra'
    return salida(estado, { ...partido, vivo: { ...sinMuerto, cuarto, reloj: crearReloj(duracionPeriodo(cuarto)), quintetoPendiente: true } }, { siguiente })
  }
  return salida(estado, { ...partido, estado: 'en_revision', vivo: { ...sinMuerto, reloj: pausado } }, { siguiente: 'revision' })
}

/** Pasa a revisión en cualquier momento (pausa el reloj y corta el tiempo muerto si estaba en curso). */
export function irARevision(estado, partidoId, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  const vivo = { ...partido.vivo, reloj: pausarReloj(partido.vivo.reloj, ahora), tiempoMuertoActivo: null }
  return salida(estado, { ...partido, estado: 'en_revision', vivo })
}

// ---------- Tiempos muertos ----------

/**
 * Pide un tiempo muerto para `lado` ('local' | 'visita'): pausa el reloj y dura 30 segundos.
 * Es uno por equipo y por cuarto: lo que no se usa en un cuarto no pasa al siguiente.
 * Deja el quinteto pendiente de confirmar, porque en el minuto suele haber cambios sin avisar.
 */
export function pedirTiempoMuerto(estado, partidoId, lado, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  if (lado !== 'local' && lado !== 'visita') return falla('lado_invalido')
  const { vivo } = partido
  if (vivo.tiempoMuertoActivo) return falla('tiempo_muerto_en_curso')

  const muertos = muertosDe(vivo)
  if (muertos[lado].includes(vivo.cuarto)) return falla('tiempo_muerto_usado')

  const nuevo = {
    ...vivo,
    reloj: pausarReloj(vivo.reloj, ahora),
    tiemposMuertos: { ...muertos, [lado]: [...muertos[lado], vivo.cuarto] },
    tiempoMuertoActivo: { lado, inicio: ahora },
    quintetoPendiente: vivo.quintetoPendiente || 'tiempo_muerto',
  }
  return salida(estado, { ...partido, vivo: nuevo })
}

/** Termina el tiempo muerto en curso (cuando se acaban los 30 segundos o antes, a mano). */
export function cerrarTiempoMuerto(estado, partidoId) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  if (!partido.vivo.tiempoMuertoActivo) return falla('sin_tiempo_muerto')
  return salida(estado, { ...partido, vivo: { ...partido.vivo, tiempoMuertoActivo: null } })
}

/**
 * Partido al que se pasa después de terminar uno: el primero sin jugar de la misma jornada.
 * Devuelve null si ya no quedan partidos pendientes en esa jornada.
 */
export function siguientePartidoDeLaJornada(estado, partido) {
  const pendientes = partidosDe(estado).filter(
    (p) => p.jornada === partido.jornada && p.id !== partido.id && p.estado !== 'finalizado',
  )
  return pendientes.find((p) => p.estado === 'programado') ?? pendientes[0] ?? null
}

/** Vuelve de la revisión al partido (el reloj queda en pausa). */
export function reanudarEnJuego(estado, partidoId) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_revision') return falla('partido_no_en_juego')
  return salida(estado, { ...partido, estado: 'en_juego' })
}

// ---------- Eventos ----------

function periodoDelEvento(partido, periodo) {
  if (partido.estado === 'en_juego' || periodo === undefined || periodo === null || periodo === '') return partido.vivo.cuarto
  const n = Number(periodo)
  return Number.isInteger(n) && n >= 1 && n <= partido.vivo.cuarto ? n : null
}

const relojDelEvento = (partido, ahora) =>
  partido.estado === 'en_juego' ? segundosRestantes(partido.vivo.reloj, ahora) : 0

function prepararEvento(estado, partidoId, jugadorId, periodo) {
  const partido = buscar(estado, partidoId)
  if (!partido) return { error: 'partido_inexistente' }
  if (partido.estado !== 'en_juego' && partido.estado !== 'en_revision') return { error: 'partido_no_en_juego' }

  const { jugadores } = plantelesDe(estado, partido)
  const jugador = jugadores.get(jugadorId)
  if (!jugador) return { error: 'jugador_ajeno' }

  const lado = ladoDe(partido, jugador.equipoId)
  if (partido.estado === 'en_juego' && !partido.vivo.enCancha[lado].includes(jugadorId)) {
    return { error: 'jugador_no_en_cancha' }
  }
  const periodoFinal = periodoDelEvento(partido, periodo)
  if (periodoFinal === null) return { error: 'periodo_invalido' }

  return { partido, jugador, periodo: periodoFinal }
}

const conEvento = (partido, evento) => ({ ...partido, vivo: { ...partido.vivo, eventos: [...partido.vivo.eventos, evento] } })

/** Punto de 1, 2 o 3. En revisión, `periodo` indica a qué cuarto corresponde. */
export function registrarPunto(estado, partidoId, { jugadorId, valor, periodo }, ahora = Date.now()) {
  const v = Number(valor)
  if (!PARTIDO.puntosValidos.includes(v)) return falla('valor_invalido')
  const prep = prepararEvento(estado, partidoId, jugadorId, periodo)
  if (prep.error) return falla(prep.error)
  const { partido } = prep

  if (partido.estado === 'en_juego' && estadisticasDeEventos(partido.vivo.eventos).get(jugadorId)?.eliminado) {
    return falla('jugador_eliminado')
  }
  const evento = {
    id: crearId('ev'), tipo: 'punto', jugadorId, valor: v, periodo: prep.periodo, reloj: relojDelEvento(partido, ahora),
  }
  return salida(estado, conEvento(partido, evento), { evento })
}

export function registrarFalta(estado, partidoId, { jugadorId, clase = 'personal', periodo }, ahora = Date.now()) {
  if (!FALTAS.tipos[clase]) return falla('falta_invalida')
  const prep = prepararEvento(estado, partidoId, jugadorId, periodo)
  if (prep.error) return falla(prep.error)
  const { partido } = prep

  if (estadisticasDeEventos(partido.vivo.eventos).get(jugadorId)?.eliminado) return falla('jugador_eliminado')

  const evento = {
    id: crearId('ev'), tipo: 'falta', jugadorId, clase, periodo: prep.periodo, reloj: relojDelEvento(partido, ahora),
  }
  return salida(estado, conEvento(partido, evento), { evento })
}

/**
 * Técnica al banco (técnico o banco del equipo). No cuenta como falta de equipo ni de jugador.
 * Se permiten más de dos: la pantalla avisa cuando se llega al límite, pero sigue contando.
 */
export function registrarTecnicaBanco(estado, partidoId, { equipoId, periodo }, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego' && partido.estado !== 'en_revision') return falla('partido_no_en_juego')
  if (equipoId !== partido.localId && equipoId !== partido.visitaId) return falla('equipo_inexistente')
  const periodoFinal = periodoDelEvento(partido, periodo)
  if (periodoFinal === null) return falla('periodo_invalido')

  const capitanId = estado.jugadores.find((j) => j.equipoId === equipoId && j.capitan)?.id ?? null
  const evento = {
    id: crearId('ev'), tipo: 'tecnica_banco', equipoId, capitanId, periodo: periodoFinal, reloj: relojDelEvento(partido, ahora),
  }
  return salida(estado, conEvento(partido, evento), { evento })
}

/** Cambio de jugador: sale uno de los que están en cancha y entra uno del banco. */
export function registrarCambio(estado, partidoId, { saleId, entraId }, ahora = Date.now()) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')

  const { jugadores } = plantelesDe(estado, partido)
  const sale = jugadores.get(saleId)
  const entra = jugadores.get(entraId)
  if (!sale || !entra || sale.equipoId !== entra.equipoId) return falla('jugador_ajeno')

  const lado = ladoDe(partido, sale.equipoId)
  const enCancha = partido.vivo.enCancha[lado]
  if (!enCancha.includes(saleId)) return falla('jugador_no_en_cancha')
  if (enCancha.includes(entraId)) return falla('jugador_en_cancha')
  if (eliminadosDe(partido.vivo).has(entraId)) return falla('jugador_eliminado')

  const nuevos = enCancha.map((id) => (id === saleId ? entraId : id))
  const control = validarQuinteto(estado, sale.equipoId, nuevos)
  if (control.error) return falla(control.error, { equipo: control.equipo })

  const evento = {
    id: crearId('ev'), tipo: 'cambio', equipoId: sale.equipoId, saleId, entraId,
    periodo: partido.vivo.cuarto, reloj: segundosRestantes(partido.vivo.reloj, ahora),
  }
  const vivo = { ...partido.vivo, enCancha: { ...partido.vivo.enCancha, [lado]: nuevos }, eventos: [...partido.vivo.eventos, evento] }
  return salida(estado, { ...partido, vivo }, { evento })
}

/** Corrige el quinteto en cancha de un equipo (por si se olvidó cargar un cambio). */
export function definirQuinteto(estado, partidoId, equipoId, ids) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  if (equipoId !== partido.localId && equipoId !== partido.visitaId) return falla('equipo_inexistente')

  const control = validarQuinteto(estado, equipoId, ids, eliminadosDe(partido.vivo))
  if (control.error) return falla(control.error, { equipo: control.equipo })

  const lado = ladoDe(partido, equipoId)
  const vivo = { ...partido.vivo, enCancha: { ...partido.vivo.enCancha, [lado]: control.ids } }
  return salida(estado, { ...partido, vivo })
}

/** Confirma los 5 de cada equipo (al empezar un cuarto o en un tiempo muerto): { local: [ids], visita: [ids] }. */
export function confirmarQuintetos(estado, partidoId, quintetos) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego') return falla('partido_no_en_juego')
  if (!partido.vivo.quintetoPendiente) return falla('quinteto_no_pendiente')

  const eliminados = eliminadosDe(partido.vivo)
  const local = validarQuinteto(estado, partido.localId, quintetos?.local, eliminados)
  if (local.error) return falla(local.error, { equipo: local.equipo })
  const visita = validarQuinteto(estado, partido.visitaId, quintetos?.visita, eliminados)
  if (visita.error) return falla(visita.error, { equipo: visita.equipo })

  const vivo = { ...partido.vivo, enCancha: { local: local.ids, visita: visita.ids }, quintetoPendiente: false }
  return salida(estado, { ...partido, vivo })
}

/** Borra un punto o una falta cargados por error. */
export function eliminarEvento(estado, partidoId, eventoId) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_juego' && partido.estado !== 'en_revision') return falla('partido_no_en_juego')
  const evento = partido.vivo.eventos.find((e) => e.id === eventoId)
  if (!evento) return falla('evento_inexistente')
  if (evento.tipo === 'cambio') return falla('evento_no_borrable')
  const vivo = { ...partido.vivo, eventos: partido.vivo.eventos.filter((e) => e.id !== eventoId) }
  return salida(estado, { ...partido, vivo })
}

// ---------- Cierre ----------

/**
 * Cierra el partido: el marcador y los puntos por jugador salen de los eventos,
 * y quedan cargados como resultado oficial (tabla de posiciones y estadísticas).
 */
export function finalizarPartido(estado, partidoId) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'en_revision') return falla('partido_no_en_juego')

  const marcador = marcadorEnVivo(estado, partido)
  if (marcador.local + marcador.visita === 0) return falla('sin_puntos')
  if (marcador.local === marcador.visita) return falla('empate_en_revision')

  return salida(estado, {
    ...partido,
    estado: 'finalizado',
    marcador,
    noPresentado: null,
    planilla: lineasDePlanilla(partido.vivo.eventos),
  })
}

/** Reabre en revisión un partido finalizado desde el partido en vivo, para corregir eventos. */
export function reabrirEnRevision(estado, partidoId) {
  const partido = buscar(estado, partidoId)
  if (!partido) return falla('partido_inexistente')
  if (partido.estado !== 'finalizado' || !partido.vivo) return falla('no_se_puede_reabrir')
  return salida(estado, { ...partido, estado: 'en_revision', marcador: null, planilla: null })
}
