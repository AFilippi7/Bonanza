// Lógica del fixture y de los resultados: funciones puras, sin React ni localStorage.
// Los cruces los carga el usuario a mano (los define la organización del torneo).
// Mismo contrato que equipos.js: { ok: true, estado, ... } o { ok: false, error }.
import { TORNEO, TABLA, FALTAS } from '../config/reglas.js'
import { crearId } from '../utils/ids.js'
import { esFechaValida } from '../utils/formato.js'
import { textoError } from './equipos.js'

export const ERRORES_PARTIDO = {
  mismo_equipo: 'El local y la visita deben ser equipos distintos.',
  jornada_invalida: 'La jornada debe ser un número entero desde 1.',
  cruce_repetido: TORNEO.idaYVuelta
    ? 'Esos dos equipos ya se enfrentaron las dos veces.'
    : 'Ese cruce ya está cargado: cada equipo juega una sola vez contra cada rival.',
  equipo_ocupado: 'Uno de los dos equipos ya juega en esa jornada.',
  fecha_invalida: 'La fecha no es válida.',
  hora_invalida: 'La hora no es válida.',
  partido_inexistente: 'El partido no existe.',
  partido_finalizado: 'El partido ya tiene resultado. Anulá el resultado para cambiar el cruce.',
  partido_en_curso: 'El partido está en juego o en revisión. Terminalo o descartalo desde "Partido en vivo".',
  marcador_invalido: 'Cargá los puntos de los dos equipos (números enteros, 0 o más).',
  marcador_empatado: 'En básquet no hay empates: si hubo tiempo extra, cargá el resultado final.',
  tiene_planilla: 'Este partido tiene los puntos por jugador cargados: corregí desde "Puntos por jugador" o anulá el resultado primero.',
  planilla_vacia: 'Cargá los puntos de al menos un jugador.',
  planilla_invalida: 'Puntos, triples y faltas deben ser números enteros, 0 o más.',
  triples_de_mas: 'Un jugador no puede tener más triples que los que permiten sus puntos (cada triple vale 3).',
  faltas_de_mas: `Un jugador no puede tener más de ${FALTAS.maxPorJugador} faltas.`,
  jugador_ajeno: 'Hay un jugador que no pertenece a ninguno de los dos equipos.',
  jugador_repetido: 'Hay un jugador repetido en la planilla.',
}

export const textoErrorPartido = (codigo) => ERRORES_PARTIDO[codigo] ?? textoError(codigo)

const falla = (error, extra = {}) => ({ ok: false, error, ...extra })
const partidosDe = (estado) => estado.partidos ?? []

const fechaValida = (fecha) => !fecha || esFechaValida(fecha)
const horaValida = (hora) => !hora || /^([01]\d|2[0-3]):[0-5]\d$/.test(hora)

function validarPartido(estado, datos, idActual = null) {
  const { localId, visitaId } = datos
  const existe = (id) => estado.equipos.some((e) => e.id === id)
  if (!existe(localId) || !existe(visitaId)) return { error: 'equipo_inexistente' }
  if (localId === visitaId) return { error: 'mismo_equipo' }

  const jornada = Number(datos.jornada)
  if (datos.jornada === '' || datos.jornada === null || !Number.isInteger(jornada) || jornada < 1) {
    return { error: 'jornada_invalida' }
  }

  const otros = partidosDe(estado).filter((p) => p.id !== idActual)
  const mismoPar = otros.filter(
    (p) => (p.localId === localId && p.visitaId === visitaId) || (p.localId === visitaId && p.visitaId === localId),
  )
  if (mismoPar.length >= (TORNEO.idaYVuelta ? 2 : 1)) return { error: 'cruce_repetido' }

  const ocupado = otros.some(
    (p) => p.jornada === jornada && [p.localId, p.visitaId].some((id) => id === localId || id === visitaId),
  )
  if (ocupado) return { error: 'equipo_ocupado' }

  const fecha = datos.fecha ?? ''
  const hora = datos.hora ?? ''
  if (!fechaValida(fecha)) return { error: 'fecha_invalida' }
  if (!horaValida(hora)) return { error: 'hora_invalida' }

  return { valores: { jornada, localId, visitaId, fecha, hora } }
}

export function crearPartido(estado, datos) {
  const { error, valores } = validarPartido(estado, datos ?? {})
  if (error) return falla(error)
  const partido = {
    id: crearId('pa'),
    fase: 'liga',
    ...valores,
    estado: 'programado',
    marcador: null,
    noPresentado: null,
    planilla: null, // puntos por jugador: [{ jugadorId, puntos, triples, faltas }]
    vivo: null, // detalle del partido en vivo (reloj, quinteto, eventos), si se jugó con la consola
  }
  return { ok: true, partido, estado: { ...estado, partidos: [...partidosDe(estado), partido] } }
}

export function editarPartido(estado, partidoId, cambios) {
  const actual = partidosDe(estado).find((p) => p.id === partidoId)
  if (!actual) return falla('partido_inexistente')

  const nuevo = { ...actual, ...cambios }
  const cambiaCruce =
    nuevo.localId !== actual.localId || nuevo.visitaId !== actual.visitaId || Number(nuevo.jornada) !== actual.jornada
  if (actual.estado !== 'programado' && cambiaCruce) {
    return falla(actual.estado === 'finalizado' ? 'partido_finalizado' : 'partido_en_curso')
  }

  const { error, valores } = validarPartido(estado, nuevo, partidoId)
  if (error) return falla(error)

  const partido = { ...actual, ...valores }
  return {
    ok: true,
    partido,
    estado: { ...estado, partidos: partidosDe(estado).map((p) => (p.id === partidoId ? partido : p)) },
  }
}

export function eliminarPartido(estado, partidoId) {
  const actual = partidosDe(estado).find((p) => p.id === partidoId)
  if (!actual) return falla('partido_inexistente')
  if (actual.estado === 'finalizado') return falla('partido_finalizado')
  if (actual.estado !== 'programado') return falla('partido_en_curso')
  return { ok: true, estado: { ...estado, partidos: partidosDe(estado).filter((p) => p.id !== partidoId) } }
}

/**
 * Carga (o corrige) el resultado final de un partido.
 * datos.tipo: 'jugado' (con puntos) | 'no_presentado_local' | 'no_presentado_visita'
 */
export function cargarResultado(estado, partidoId, datos) {
  const actual = partidosDe(estado).find((p) => p.id === partidoId)
  if (!actual) return falla('partido_inexistente')
  if (actual.estado === 'en_juego' || actual.estado === 'en_revision') return falla('partido_en_curso')
  if (actual.planilla) return falla('tiene_planilla')

  let marcador
  let noPresentado = null

  if (datos.tipo === 'no_presentado_local' || datos.tipo === 'no_presentado_visita') {
    const { ganador, perdedor } = TABLA.resultadoNoPresentacion
    noPresentado = datos.tipo === 'no_presentado_local' ? 'local' : 'visita'
    marcador = noPresentado === 'local' ? { local: perdedor, visita: ganador } : { local: ganador, visita: perdedor }
  } else {
    const entero = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v))
    const local = entero(datos.local)
    const visita = entero(datos.visita)
    const valido = (n) => Number.isInteger(n) && n >= 0
    if (!valido(local) || !valido(visita)) return falla('marcador_invalido')
    if (local === visita) return falla('marcador_empatado')
    marcador = { local, visita }
  }

  const partido = { ...actual, estado: 'finalizado', marcador, noPresentado, planilla: null, vivo: null }
  return {
    ok: true,
    partido,
    estado: { ...estado, partidos: partidosDe(estado).map((p) => (p.id === partidoId ? partido : p)) },
  }
}

/**
 * Carga (o corrige) los puntos por jugador de un partido ya terminado.
 * El marcador final sale de la suma de los puntos de cada equipo.
 * `lineas`: [{ jugadorId, puntos, triples, faltas }]; los campos vacíos cuentan como 0.
 */
export function cargarPlanilla(estado, partidoId, lineas) {
  const actual = partidosDe(estado).find((p) => p.id === partidoId)
  if (!actual) return falla('partido_inexistente')
  if (actual.estado === 'en_juego' || actual.estado === 'en_revision') return falla('partido_en_curso')

  const jugadores = new Map(
    estado.jugadores
      .filter((j) => j.equipoId === actual.localId || j.equipoId === actual.visitaId)
      .map((j) => [j.id, j]),
  )
  const numero = (v) => (v === '' || v === null || v === undefined ? 0 : Number(v))

  const vistos = new Set()
  const limpias = []
  let local = 0
  let visita = 0

  for (const l of lineas ?? []) {
    const jugador = jugadores.get(l.jugadorId)
    if (!jugador) return falla('jugador_ajeno')
    if (vistos.has(l.jugadorId)) return falla('jugador_repetido', { jugador: jugador.nombre })
    vistos.add(l.jugadorId)

    const puntos = numero(l.puntos)
    const triples = numero(l.triples)
    const faltas = numero(l.faltas)
    if ([puntos, triples, faltas].some((n) => !Number.isInteger(n) || n < 0)) {
      return falla('planilla_invalida', { jugador: jugador.nombre })
    }
    if (triples * 3 > puntos) return falla('triples_de_mas', { jugador: jugador.nombre })
    if (faltas > FALTAS.maxPorJugador) return falla('faltas_de_mas', { jugador: jugador.nombre })

    if (puntos || triples || faltas) {
      limpias.push({ jugadorId: l.jugadorId, puntos, triples, faltas })
      if (jugador.equipoId === actual.localId) local += puntos
      else visita += puntos
    }
  }

  if (limpias.length === 0 || local + visita === 0) return falla('planilla_vacia')
  if (local === visita) return falla('marcador_empatado')

  const partido = {
    ...actual,
    estado: 'finalizado',
    marcador: { local, visita },
    noPresentado: null,
    planilla: limpias,
    vivo: null, // al corregir a mano, el detalle del partido en vivo deja de ser válido
  }
  return {
    ok: true,
    partido,
    estado: { ...estado, partidos: partidosDe(estado).map((p) => (p.id === partidoId ? partido : p)) },
  }
}

/** Anula el resultado (y los puntos por jugador): el partido vuelve a quedar programado. */
export function anularResultado(estado, partidoId) {
  const actual = partidosDe(estado).find((p) => p.id === partidoId)
  if (!actual) return falla('partido_inexistente')
  const partido = { ...actual, estado: 'programado', marcador: null, noPresentado: null, planilla: null, vivo: null }
  return {
    ok: true,
    partido,
    estado: { ...estado, partidos: partidosDe(estado).map((p) => (p.id === partidoId ? partido : p)) },
  }
}

// ---------- Consultas ----------

/** Cuántos cruces hay que cargar en total y cuántos faltan. */
export function resumenFixture(estado) {
  const n = estado.equipos.length
  const esperados = (n * (n - 1) / 2) * (TORNEO.idaYVuelta ? 2 : 1)
  const partidos = partidosDe(estado)
  return {
    esperados,
    cargados: partidos.length,
    faltan: Math.max(0, esperados - partidos.length),
    conResultado: partidos.filter((p) => p.estado === 'finalizado').length,
  }
}

const claveOrden = (p) => `${p.fecha || '9999-99-99'} ${p.hora || '99:99'}`

/** Partidos agrupados por jornada, con los equipos que descansan en cada una. */
export function jornadasAgrupadas(estado) {
  const porJornada = new Map()
  partidosDe(estado).forEach((p) => {
    if (!porJornada.has(p.jornada)) porJornada.set(p.jornada, [])
    porJornada.get(p.jornada).push(p)
  })
  return [...porJornada.entries()]
    .sort(([a], [b]) => a - b)
    .map(([numero, partidos]) => {
      const juegan = new Set(partidos.flatMap((p) => [p.localId, p.visitaId]))
      return {
        numero,
        partidos: [...partidos].sort((a, b) => claveOrden(a).localeCompare(claveOrden(b))),
        descansan: estado.equipos.filter((e) => !juegan.has(e.id)),
      }
    })
}

const libre = (usados, p) => !usados.has(p.localId) && !usados.has(p.visitaId)

/** Todos los grupos de `tam` cruces sin equipos repetidos que incluyen al primero; antes, los que se completan antes. */
function gruposPosibles(resto, tam) {
  const grupos = []
  const llenar = (indices, usados) => {
    if (indices.length === tam) {
      grupos.push(indices)
      return
    }
    for (let i = indices.at(-1) + 1; i < resto.length; i++) {
      const p = resto[i]
      if (libre(usados, p)) llenar([...indices, i], new Set([...usados, p.localId, p.visitaId]))
    }
  }
  llenar([0], new Set([resto[0].localId, resto[0].visitaId]))
  return grupos.sort((a, b) => a.at(-1) - b.at(-1)).map((indices) => indices.map((i) => resto[i]))
}

/** Reparte todos los partidos en fechas completas, o devuelve null si no se puede. */
function repartirExacto(partidos, tam) {
  let intentos = 2000 // corta la búsqueda para no trabar el celular con un fixture raro
  const repartir = (resto) => {
    if (resto.length === 0) return []
    if (intentos-- <= 0) return null
    for (const grupo of gruposPosibles(resto, tam)) {
      const despues = repartir(resto.filter((p) => !grupo.includes(p)))
      if (despues) return [grupo, ...despues]
    }
    return null
  }
  return partidos.length % tam === 0 ? repartir(partidos) : null
}

/** Con el fixture cargado a medias: cada fecha se completa si se puede y, si no, queda con los cruces que entren. */
function repartirParcial(partidos, tam) {
  const fechas = []
  let resto = partidos
  while (resto.length > 0) {
    let grupo = gruposPosibles(resto, tam)[0]
    if (!grupo) {
      const usados = new Set()
      grupo = resto.filter((p) => {
        if (!libre(usados, p)) return false
        usados.add(p.localId).add(p.visitaId)
        return true
      })
    }
    fechas.push(grupo)
    resto = resto.filter((p) => !grupo.includes(p))
  }
  return fechas
}

/**
 * Fechas del torneo: una fecha son los cruces en los que cada equipo juega una sola vez (4 con 8 equipos),
 * tomados en orden de calendario aunque sean de jornadas distintas. Así todos quedan con los mismos partidos.
 * Incluye los partidos cargados aunque todavía no tengan resultado.
 */
export function fechasDelTorneo(estado) {
  const tam = Math.floor(estado.equipos.length / 2)
  if (tam === 0) return []
  const enOrden = jornadasAgrupadas(estado).flatMap((j) => j.partidos)
    .sort((a, b) => claveOrden(a).localeCompare(claveOrden(b)))
  const grupos = repartirExacto(enOrden, tam) ?? repartirParcial(enOrden, tam)
  return grupos.map((partidos, i) => ({ numero: i + 1, partidos, completa: partidos.length === tam }))
}

/**
 * Para cada equipo, todos sus partidos en orden: en qué fecha y jornada jugó, contra quién,
 * y si ganó, perdió o está pendiente. `jugados` cuenta los partidos terminados.
 */
export function resultadosPorEquipo(estado) {
  const todos = fechasDelTorneo(estado).flatMap((f) => f.partidos.map((partido) => ({ partido, fecha: f.numero })))
  return estado.equipos.map((equipo) => {
    const filas = todos
      .filter(({ partido: p }) => p.localId === equipo.id || p.visitaId === equipo.id)
      .map(({ partido, fecha }) => {
        const esLocal = partido.localId === equipo.id
        const rival = estado.equipos.find((e) => e.id === (esLocal ? partido.visitaId : partido.localId))
        const base = { fecha, jornada: partido.jornada, partido, rival, esLocal }
        if (partido.estado !== 'finalizado') return { ...base, tipo: 'pendiente' }
        const propio = esLocal ? partido.marcador.local : partido.marcador.visita
        const otro = esLocal ? partido.marcador.visita : partido.marcador.local
        return { ...base, tipo: propio > otro ? 'gano' : 'perdio', propio, otro }
      })
    return {
      equipo,
      jugados: filas.filter((f) => f.tipo === 'gano' || f.tipo === 'perdio').length,
      filas,
    }
  })
}

/**
 * Lo que muestra la portada: partidos en curso, lo que falta jugar de la próxima jornada
 * y los resultados de la última jornada con partidos terminados. Cada grupo es { jornada, fecha, partidos } o null.
 */
export function partidosDePortada(estado) {
  const partidos = partidosDe(estado)
  const grupo = (estadoPartido, elegir) => {
    const lista = partidos.filter((p) => p.estado === estadoPartido)
    if (lista.length === 0) return null
    const jornada = elegir(...lista.map((p) => p.jornada))
    const orden = (p) => `${p.fecha || '9999'} ${p.hora || '99'}`
    const deLaJornada = lista.filter((p) => p.jornada === jornada).sort((a, b) => orden(a).localeCompare(orden(b)))
    return { jornada, fecha: deLaJornada[0].fecha || '', partidos: deLaJornada }
  }
  return {
    enCurso: partidos.filter((p) => p.estado === 'en_juego' || p.estado === 'en_revision'),
    proxima: grupo('programado', Math.min),
    ultima: grupo('finalizado', Math.max),
  }
}
