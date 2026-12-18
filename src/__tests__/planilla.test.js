import { describe, it, expect } from 'vitest'
import { estadoVacio, crearEquipo, agregarJugador, eliminarJugador } from '../services/equipos.js'
import { crearPartido, cargarPlanilla, cargarResultado, anularResultado } from '../services/partidos.js'
import { acumularJugadores, rankingGoleadores, rankingTriples, coberturaPlanillas } from '../games/estadisticas.js'

// Dos equipos con 3 jugadores cada uno y un partido entre ellos.
function escenario() {
  let estado = estadoVacio()
  const equipos = ['Halcones', 'Titanes'].map((nombre) => {
    const r = crearEquipo(estado, { nombre })
    estado = r.estado
    return r.equipo
  })
  const jugadores = equipos.map((e) =>
    [1, 2, 3].map((n) => {
      const r = agregarJugador(estado, e.id, { camiseta: n, nombre: `${e.nombre} ${n}` })
      estado = r.estado
      return r.jugador
    }),
  )
  const p = crearPartido(estado, { jornada: 1, localId: equipos[0].id, visitaId: equipos[1].id })
  return { estado: p.estado, partidoId: p.partido.id, equipos, jugadores }
}

const linea = (j, puntos, triples = 0, faltas = 0) => ({ jugadorId: j.id, puntos, triples, faltas })

describe('planilla de puntos por jugador', () => {
  it('guarda las líneas y calcula el marcador con la suma de cada equipo', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const r = cargarPlanilla(estado, partidoId, [
      linea(h[0], 20, 2), linea(h[1], 15), linea(h[2], 0),
      linea(t[0], 30, 3, 2), linea(t[1], 10, 0, 1),
    ])
    expect(r.ok).toBe(true)
    expect(r.partido).toMatchObject({ estado: 'finalizado', marcador: { local: 35, visita: 40 }, noPresentado: null })
    expect(r.partido.planilla).toHaveLength(4) // la línea en cero no se guarda
  })

  it('los campos vacíos cuentan como 0 y los números pueden venir como texto', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const r = cargarPlanilla(estado, partidoId, [
      { jugadorId: h[0].id, puntos: '12', triples: '', faltas: '' },
      { jugadorId: t[0].id, puntos: '', triples: '', faltas: '3' },
    ])
    expect(r.ok).toBe(true)
    expect(r.partido.marcador).toEqual({ local: 12, visita: 0 })
  })

  it('rechaza planilla vacía y empates', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    expect(cargarPlanilla(estado, partidoId, []).error).toBe('planilla_vacia')
    expect(cargarPlanilla(estado, partidoId, [linea(h[0], 0), linea(t[0], 0)]).error).toBe('planilla_vacia')
    expect(cargarPlanilla(estado, partidoId, [linea(h[0], 20), linea(t[0], 20)]).error).toBe('marcador_empatado')
  })

  it('valida números, triples y faltas, e indica de qué jugador se trata', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const prueba = (l) => cargarPlanilla(estado, partidoId, [l, linea(t[0], 10)])
    expect(prueba(linea(h[0], -1))).toMatchObject({ ok: false, error: 'planilla_invalida', jugador: 'Halcones 1' })
    expect(prueba(linea(h[0], 1.5)).error).toBe('planilla_invalida')
    expect(prueba(linea(h[0], 8, 3)).error).toBe('triples_de_mas') // 3 triples = 9 puntos
    expect(prueba(linea(h[0], 9, 3)).ok).toBe(true)
    expect(prueba(linea(h[0], 10, 0, 6)).error).toBe('faltas_de_mas')
    expect(prueba(linea(h[0], 11, 0, 5)).ok).toBe(true)
  })

  it('rechaza jugadores de otros equipos y jugadores repetidos', () => {
    const { estado, partidoId, jugadores: [h] } = escenario()
    expect(cargarPlanilla(estado, partidoId, [{ jugadorId: 'otro', puntos: 5 }]).error).toBe('jugador_ajeno')
    expect(cargarPlanilla(estado, partidoId, [linea(h[0], 5), linea(h[0], 6)]).error).toBe('jugador_repetido')
    expect(cargarPlanilla(estado, 'nada', []).error).toBe('partido_inexistente')
  })

  it('se puede corregir la planilla', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const uno = cargarPlanilla(estado, partidoId, [linea(h[0], 20), linea(t[0], 10)]).estado
    const dos = cargarPlanilla(uno, partidoId, [linea(h[0], 20), linea(t[0], 25)])
    expect(dos.partido.marcador).toEqual({ local: 20, visita: 25 })
  })

  it('con planilla cargada no se puede cambiar el resultado a mano', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const con = cargarPlanilla(estado, partidoId, [linea(h[0], 20), linea(t[0], 10)]).estado
    expect(cargarResultado(con, partidoId, { tipo: 'jugado', local: 1, visita: 0 }).error).toBe('tiene_planilla')
  })

  it('cargar el resultado a mano y después la planilla reemplaza el marcador por la suma', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const manual = cargarResultado(estado, partidoId, { tipo: 'jugado', local: 50, visita: 45 }).estado
    const r = cargarPlanilla(manual, partidoId, [linea(h[0], 48), linea(t[0], 45)])
    expect(r.partido.marcador).toEqual({ local: 48, visita: 45 })
  })

  it('anular el resultado borra también la planilla', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const con = cargarPlanilla(estado, partidoId, [linea(h[0], 20), linea(t[0], 10)]).estado
    expect(anularResultado(con, partidoId).partido).toMatchObject({ estado: 'programado', planilla: null, marcador: null })
  })

  it('no se puede quitar un jugador que tiene puntos cargados', () => {
    const { estado, partidoId, jugadores: [h, t] } = escenario()
    const con = cargarPlanilla(estado, partidoId, [linea(h[0], 20), linea(t[0], 10)]).estado
    expect(eliminarJugador(con, h[0].id).error).toBe('jugador_con_estadisticas')
    expect(eliminarJugador(con, h[2].id).ok).toBe(true) // este no anotó
  })
})

describe('rankings de jugadores', () => {
  // Dos partidos: el mismo jugador de Halcones anota en ambos.
  function torneo() {
    let { estado, partidoId, equipos, jugadores } = escenario()
    const [h, t] = jugadores
    estado = cargarPlanilla(estado, partidoId, [linea(h[0], 20, 2, 1), linea(h[1], 15, 1), linea(t[0], 30, 3), linea(t[1], 10)]).estado
    const otroEquipo = crearEquipo(estado, { nombre: 'Lobos' })
    estado = otroEquipo.estado
    const lobo = agregarJugador(estado, otroEquipo.equipo.id, { camiseta: 9, nombre: 'Lobo Nueve' })
    estado = lobo.estado
    const p2 = crearPartido(estado, { jornada: 2, localId: equipos[0].id, visitaId: otroEquipo.equipo.id })
    estado = cargarPlanilla(p2.estado, p2.partido.id, [linea(h[0], 18, 4), linea(lobo.jugador, 5)]).estado
    return { estado, h, t, lobo: lobo.jugador }
  }

  it('acumula puntos, triples, faltas y partidos por jugador', () => {
    const { estado, h } = torneo()
    const fila = acumularJugadores(estado).find((f) => f.jugadorId === h[0].id)
    expect(fila).toMatchObject({ puntos: 38, triples: 6, faltas: 1, partidos: 2, equipoNombre: 'Halcones' })
  })

  it('goleadores: ordena por puntos (desempata por triples) y excluye a quienes no anotaron', () => {
    const { estado, h, t } = torneo()
    const ranking = rankingGoleadores(estado)
    expect(ranking.map((f) => f.jugadorId).slice(0, 2)).toEqual([h[0].id, t[0].id]) // 38 y 30
    expect(ranking[0]).toMatchObject({ posicion: 1, puntos: 38 })
    expect(ranking.every((f) => f.puntos > 0)).toBe(true)
  })

  it('triples: ordena por triples y comparte posición si hay igualdad', () => {
    const { estado, h } = torneo()
    const ranking = rankingTriples(estado)
    expect(ranking[0]).toMatchObject({ jugadorId: h[0].id, triples: 6, posicion: 1 })
    expect(ranking.find((f) => f.triples === 1).posicion).toBeGreaterThan(1)
    expect(ranking.every((f) => f.triples > 0)).toBe(true)
  })

  it('empate en el primer puesto comparte posición', () => {
    let { estado, partidoId, jugadores: [h, t] } = escenario()
    estado = cargarPlanilla(estado, partidoId, [linea(h[0], 20), linea(t[0], 20), linea(t[1], 1)]).estado
    const ranking = rankingGoleadores(estado)
    expect(ranking.map((f) => f.posicion)).toEqual([1, 1, 3])
  })

  it('cobertura: cuántos partidos jugados tienen planilla', () => {
    const { estado } = torneo()
    expect(coberturaPlanillas(estado)).toEqual({ conPlanilla: 2, jugados: 2 })
    // un partido con resultado manual cuenta como jugado sin planilla
    const nuevo = crearEquipo(estado, { nombre: 'Zorros' })
    const p = crearPartido(nuevo.estado, { jornada: 3, localId: estado.equipos[0].id, visitaId: nuevo.equipo.id })
    const manual = cargarResultado(p.estado, p.partido.id, { tipo: 'jugado', local: 10, visita: 5 }).estado
    expect(coberturaPlanillas(manual)).toEqual({ conPlanilla: 2, jugados: 3 })
  })

  it('sin planillas, los rankings están vacíos', () => {
    expect(rankingGoleadores(estadoVacio())).toEqual([])
    expect(rankingTriples(escenario().estado)).toEqual([])
  })
})

import { recortarRanking } from '../games/estadisticas.js'
import { ESTADISTICAS } from '../config/reglas.js'

describe('top 8 de los rankings', () => {
  const fila = (nombre, puntos, posicion) => ({ jugadorId: nombre, nombre, puntos, triples: 0, posicion })

  it('el ranking muestra solo a los 8 mejores', () => {
    expect(ESTADISTICAS.maxEnRanking).toBe(8)
    const ranking = Array.from({ length: 12 }, (_, i) => fila(`J${i + 1}`, 100 - i * 5, i + 1))
    const { filas, empatadosFuera } = recortarRanking(ranking, 8, 'puntos')
    expect(filas).toHaveLength(8)
    expect(filas[7].nombre).toBe('J8')
    expect(empatadosFuera).toBe(0)
  })

  it('con menos de 8 jugadores muestra a todos', () => {
    const ranking = [fila('A', 10, 1), fila('B', 5, 2)]
    expect(recortarRanking(ranking, 8, 'puntos')).toMatchObject({ filas: ranking, empatadosFuera: 0 })
    expect(recortarRanking([], 8, 'puntos')).toEqual({ filas: [], empatadosFuera: 0 })
  })

  it('avisa cuántos quedan afuera empatados con el 8°', () => {
    const ranking = [
      ...Array.from({ length: 7 }, (_, i) => fila(`J${i + 1}`, 50 - i, i + 1)),
      fila('J8', 20, 8), fila('J9', 20, 8), fila('J10', 20, 8), fila('J11', 10, 11),
    ]
    const { filas, empatadosFuera } = recortarRanking(ranking, 8, 'puntos')
    expect(filas.map((f) => f.nombre)).toContain('J8')
    expect(filas).toHaveLength(8)
    expect(empatadosFuera).toBe(2) // J9 y J10 igualan el valor del 8°
  })
})
