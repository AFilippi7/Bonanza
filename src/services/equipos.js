// Lógica de equipos y jugadores: funciones puras, sin React ni localStorage.
// Todas reciben el estado { equipos, jugadores } y devuelven
//   { ok: true, estado, ... }  o  { ok: false, error: 'codigo' }
// sin modificar el estado original.
import { TORNEO, PLANTEL } from '../config/reglas.js'
import { crearId } from '../utils/ids.js'

export const ERRORES = {
  nombre_vacio: 'Escribí el nombre del equipo.',
  nombre_repetido: 'Ya existe un equipo con ese nombre.',
  maximo_equipos: `Ya hay ${TORNEO.maxEquipos} equipos, que es el máximo del torneo.`,
  equipo_inexistente: 'El equipo no existe.',
  jugador_inexistente: 'El jugador no existe.',
  jugador_nombre_vacio: 'Escribí el nombre del jugador.',
  camiseta_invalida: `La camiseta debe ser un número entero de ${PLANTEL.camiseta.min} a ${PLANTEL.camiseta.max}.`,
  camiseta_repetida: 'Otro jugador del equipo ya usa esa camiseta.',
  maximo_jugadores: `El plantel ya tiene ${PLANTEL.maxJugadores} jugadores, que es el máximo.`,
  maximo_federados: `Un equipo puede tener como máximo ${PLANTEL.maxFederadosPorEquipo} jugadores federados.`,
  jugador_con_estadisticas: 'El jugador tiene puntos cargados en partidos, así que no se puede quitar.',
  equipo_con_partidos: 'El equipo tiene partidos cargados en la sección Jornada. Quitá primero esos partidos.',
  sin_espacio: 'No hay espacio en el navegador. Probá con un logo más liviano o descargá un respaldo.',
  solo_lectura: 'Solo la Mesa puede hacer cambios.',
}

export const textoError = (codigo) => ERRORES[codigo] ?? 'No se pudo completar la acción.'

export const estadoVacio = () => ({ equipos: [], jugadores: [], partidos: [] })

const falla = (error) => ({ ok: false, error })
const limpiar = (texto) => String(texto ?? '').trim()
const mismoNombre = (a, b) => a.toLocaleLowerCase('es') === b.toLocaleLowerCase('es')

export const jugadoresDe = (estado, equipoId) =>
  estado.jugadores.filter((j) => j.equipoId === equipoId)

// ---------- Equipos ----------

function validarNombreEquipo(estado, nombre, idActual = null) {
  if (!nombre) return 'nombre_vacio'
  const repetido = estado.equipos.some((e) => e.id !== idActual && mismoNombre(e.nombre, nombre))
  return repetido ? 'nombre_repetido' : null
}

export function crearEquipo(estado, datos) {
  const nombre = limpiar(datos?.nombre)
  if (estado.equipos.length >= TORNEO.maxEquipos) return falla('maximo_equipos')
  const error = validarNombreEquipo(estado, nombre)
  if (error) return falla(error)

  const equipo = {
    id: crearId('eq'),
    nombre,
    color: datos?.color || '#f2661c',
    logo: datos?.logo || null,
  }
  return { ok: true, equipo, estado: { ...estado, equipos: [...estado.equipos, equipo] } }
}

export function editarEquipo(estado, equipoId, cambios) {
  const actual = estado.equipos.find((e) => e.id === equipoId)
  if (!actual) return falla('equipo_inexistente')

  const nombre = 'nombre' in cambios ? limpiar(cambios.nombre) : actual.nombre
  const error = validarNombreEquipo(estado, nombre, equipoId)
  if (error) return falla(error)

  const equipo = {
    ...actual,
    nombre,
    color: 'color' in cambios ? cambios.color || actual.color : actual.color,
    logo: 'logo' in cambios ? cambios.logo || null : actual.logo,
  }
  return {
    ok: true,
    equipo,
    estado: { ...estado, equipos: estado.equipos.map((e) => (e.id === equipoId ? equipo : e)) },
  }
}

/** Elimina el equipo y todos sus jugadores. No se puede si ya tiene partidos en el fixture. */
export function eliminarEquipo(estado, equipoId) {
  if (!estado.equipos.some((e) => e.id === equipoId)) return falla('equipo_inexistente')
  if ((estado.partidos ?? []).some((p) => p.localId === equipoId || p.visitaId === equipoId)) {
    return falla('equipo_con_partidos')
  }
  return {
    ok: true,
    estado: {
      ...estado,
      equipos: estado.equipos.filter((e) => e.id !== equipoId),
      jugadores: estado.jugadores.filter((j) => j.equipoId !== equipoId),
    },
  }
}

// ---------- Jugadores ----------

function validarJugador(estado, equipoId, datos, idActual = null) {
  const otros = jugadoresDe(estado, equipoId).filter((j) => j.id !== idActual)

  const nombre = limpiar(datos.nombre)
  if (!nombre) return { error: 'jugador_nombre_vacio' }

  const { min, max } = PLANTEL.camiseta
  const crudo = datos.camiseta
  const camiseta = crudo === '' || crudo === null || crudo === undefined ? NaN : Number(crudo)
  if (!Number.isInteger(camiseta) || camiseta < min || camiseta > max) return { error: 'camiseta_invalida' }
  if (PLANTEL.camiseta.unicaPorEquipo && otros.some((j) => j.camiseta === camiseta)) {
    return { error: 'camiseta_repetida' }
  }

  if (idActual === null && otros.length >= PLANTEL.maxJugadores) return { error: 'maximo_jugadores' }

  const federado = Boolean(datos.federado)
  const federadosOtros = otros.filter((j) => j.federado).length
  if (federado && federadosOtros + 1 > PLANTEL.maxFederadosPorEquipo) return { error: 'maximo_federados' }

  return { valores: { nombre, camiseta, federado, capitan: Boolean(datos.capitan) } }
}

/** Si un jugador queda como capitán, los demás de su equipo dejan de serlo. */
const conUnSoloCapitan = (jugadores, equipoId, capitanId) =>
  jugadores.map((j) => (j.equipoId === equipoId && j.id !== capitanId ? { ...j, capitan: false } : j))

export function agregarJugador(estado, equipoId, datos) {
  if (!estado.equipos.some((e) => e.id === equipoId)) return falla('equipo_inexistente')
  const { error, valores } = validarJugador(estado, equipoId, datos ?? {})
  if (error) return falla(error)

  const jugador = { id: crearId('ju'), equipoId, ...valores }
  let jugadores = [...estado.jugadores, jugador]
  if (jugador.capitan) jugadores = conUnSoloCapitan(jugadores, equipoId, jugador.id)
  return { ok: true, jugador, estado: { ...estado, jugadores } }
}

export function editarJugador(estado, jugadorId, cambios) {
  const actual = estado.jugadores.find((j) => j.id === jugadorId)
  if (!actual) return falla('jugador_inexistente')

  const { error, valores } = validarJugador(estado, actual.equipoId, { ...actual, ...cambios }, jugadorId)
  if (error) return falla(error)

  const jugador = { ...actual, ...valores }
  let jugadores = estado.jugadores.map((j) => (j.id === jugadorId ? jugador : j))
  if (jugador.capitan) jugadores = conUnSoloCapitan(jugadores, jugador.equipoId, jugador.id)
  return { ok: true, jugador, estado: { ...estado, jugadores } }
}

export function definirCapitan(estado, jugadorId) {
  return editarJugador(estado, jugadorId, { capitan: true })
}

export function eliminarJugador(estado, jugadorId) {
  if (!estado.jugadores.some((j) => j.id === jugadorId)) return falla('jugador_inexistente')
  const participo = (p) =>
    p.planilla?.some((l) => l.jugadorId === jugadorId) ||
    p.vivo?.enCancha?.local?.includes(jugadorId) ||
    p.vivo?.enCancha?.visita?.includes(jugadorId) ||
    p.vivo?.eventos?.some((e) => e.jugadorId === jugadorId || e.saleId === jugadorId || e.entraId === jugadorId)
  if ((estado.partidos ?? []).some(participo)) return falla('jugador_con_estadisticas')
  return { ok: true, estado: { ...estado, jugadores: estado.jugadores.filter((j) => j.id !== jugadorId) } }
}

// ---------- Resumen ----------

export function resumenPlantel(estado, equipoId) {
  const jugadores = jugadoresDe(estado, equipoId)
  return {
    total: jugadores.length,
    federados: jugadores.filter((j) => j.federado).length,
    capitan: jugadores.find((j) => j.capitan) ?? null,
    faltanParaJugar: Math.max(0, PLANTEL.minJugadores - jugadores.length),
    puedeJugar: jugadores.length >= PLANTEL.minJugadores,
    lugaresLibres: Math.max(0, PLANTEL.maxJugadores - jugadores.length),
  }
}
