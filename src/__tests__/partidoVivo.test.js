import { describe, it, expect } from 'vitest'
import {
  estadisticasDeEventos, marcadorDeEventos, faltasDeEquipo, enBonus, lineasDePlanilla, etiquetaPeriodo,
} from '../games/partidoVivo.js'

const punto = (jugadorId, valor, periodo = 1) => ({ id: `p${Math.random()}`, tipo: 'punto', jugadorId, valor, periodo, reloj: 0 })
const falta = (jugadorId, clase = 'personal', periodo = 1) => ({ id: `f${Math.random()}`, tipo: 'falta', jugadorId, clase, periodo, reloj: 0 })
const equipoDe = new Map([['a1', 'A'], ['a2', 'A'], ['b1', 'B']])

describe('cálculos del partido en vivo', () => {
  it('etiqueta de períodos', () => {
    expect(etiquetaPeriodo(1)).toBe('Cuarto 1')
    expect(etiquetaPeriodo(4)).toBe('Cuarto 4')
    expect(etiquetaPeriodo(5)).toBe('Tiempo extra 1')
    expect(etiquetaPeriodo(6)).toBe('Tiempo extra 2')
  })

  it('suma puntos, triples y tiros libres por jugador', () => {
    const s = estadisticasDeEventos([punto('a1', 3), punto('a1', 3), punto('a1', 2), punto('a1', 1), punto('b1', 2)])
    expect(s.get('a1')).toMatchObject({ puntos: 9, triples: 2, libres: 1 })
    expect(s.get('b1')).toMatchObject({ puntos: 2, triples: 0 })
  })

  it('el marcador es la suma de cada equipo', () => {
    const eventos = [punto('a1', 3), punto('a2', 2), punto('b1', 1), falta('a1')]
    expect(marcadorDeEventos(eventos, equipoDe, 'A')).toEqual({ local: 5, visita: 1 })
  })

  it('con 5 faltas el jugador queda eliminado; con 4 todavía no', () => {
    const cuatro = Array.from({ length: 4 }, () => falta('a1'))
    expect(estadisticasDeEventos(cuatro).get('a1')).toMatchObject({ faltas: 4, eliminado: false })
    expect(estadisticasDeEventos([...cuatro, falta('a1', 'tecnica')]).get('a1').eliminado).toBe(true)
  })

  it('la descalificante elimina de inmediato', () => {
    expect(estadisticasDeEventos([falta('a1', 'descalificante')]).get('a1').eliminado).toBe(true)
  })

  it('faltas de equipo por cuarto, con bonus desde la 5ª', () => {
    const eventos = [
      ...Array.from({ length: 4 }, (_, i) => falta(i % 2 ? 'a1' : 'a2', 'personal', 1)),
      falta('a1', 'personal', 2),
      falta('b1', 'personal', 1),
    ]
    expect(faltasDeEquipo(eventos, equipoDe, 'A', 1)).toBe(4)
    expect(faltasDeEquipo(eventos, equipoDe, 'A', 2)).toBe(1)
    expect(faltasDeEquipo(eventos, equipoDe, 'B', 1)).toBe(1)
    expect(enBonus(4)).toBe(false)
    expect(enBonus(5)).toBe(true)
  })

  it('en tiempo extra siguen sumando las faltas del 4° cuarto (criterio FIBA)', () => {
    const eventos = [falta('a1', 'personal', 4), falta('a2', 'personal', 4), falta('a1', 'personal', 5)]
    expect(faltasDeEquipo(eventos, equipoDe, 'A', 5)).toBe(3)
    expect(faltasDeEquipo(eventos, equipoDe, 'A', 4)).toBe(3)
    expect(faltasDeEquipo(eventos, equipoDe, 'A', 3)).toBe(0)
  })

  it('arma las líneas de planilla solo con quienes tuvieron actividad', () => {
    const lineas = lineasDePlanilla([punto('a1', 3), punto('a1', 2), falta('a2'), punto('b1', 1)])
    expect(lineas).toHaveLength(3)
    expect(lineas.find((l) => l.jugadorId === 'a1')).toEqual({ jugadorId: 'a1', puntos: 5, triples: 1, faltas: 0 })
    expect(lineas.find((l) => l.jugadorId === 'a2')).toEqual({ jugadorId: 'a2', puntos: 0, triples: 0, faltas: 1 })
  })
})
