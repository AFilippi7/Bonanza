import { describe, it, expect } from 'vitest'
import { calcularTabla } from '../games/posiciones.js'

const eq = (id, nombre = id) => ({ id, nombre })
const jugado = (localId, visitaId, local, visita, extra = {}) => ({
  id: `${localId}-${visitaId}`, localId, visitaId, estado: 'finalizado', marcador: { local, visita }, noPresentado: null, ...extra,
})
const fila = (tabla, id) => tabla.find((f) => f.equipoId === id)

describe('tabla de posiciones', () => {
  it('sin partidos, todos en cero ordenados por nombre', () => {
    const t = calcularTabla([eq('b', 'Beta'), eq('a', 'Alfa')], [])
    expect(t.map((f) => f.equipoId)).toEqual(['a', 'b'])
    expect(t[0]).toMatchObject({ pj: 0, pts: 0, dif: 0, posicion: 1 })
  })

  it('victoria 2 puntos, derrota 1, y suma PF, PC y diferencia', () => {
    const t = calcularTabla([eq('a'), eq('b')], [jugado('a', 'b', 80, 70)])
    expect(fila(t, 'a')).toMatchObject({ pj: 1, pg: 1, pp: 0, pf: 80, pc: 70, dif: 10, pts: 2 })
    expect(fila(t, 'b')).toMatchObject({ pj: 1, pg: 0, pp: 1, pf: 70, pc: 80, dif: -10, pts: 1 })
    expect(t.map((f) => f.equipoId)).toEqual(['a', 'b'])
  })

  it('ignora partidos sin resultado', () => {
    const programado = { id: 'x', localId: 'a', visitaId: 'b', estado: 'programado', marcador: null }
    const t = calcularTabla([eq('a'), eq('b')], [programado])
    expect(fila(t, 'a').pj).toBe(0)
  })

  it('no presentación: 0 puntos para quien no se presentó y 2 para el rival', () => {
    const t = calcularTabla([eq('a'), eq('b')], [jugado('a', 'b', 0, 20, { noPresentado: 'local' })])
    expect(fila(t, 'a')).toMatchObject({ pts: 0, np: 1, pp: 1, pf: 0, pc: 20 })
    expect(fila(t, 'b')).toMatchObject({ pts: 2, pg: 1, pf: 20, pc: 0 })
  })

  it('empate a tres sin ventaja en los cruces directos: desempata la diferencia general', () => {
    // A y B terminan con 3 puntos. B gana el cruce directo aunque A tenga mejor diferencia.
    const equipos = [eq('a', 'A'), eq('b', 'B'), eq('c', 'C')]
    const partidos = [
      jugado('b', 'a', 60, 59), // B gana a A por 1
      jugado('a', 'c', 90, 50), // A gana a C por 40
      jugado('c', 'b', 70, 65), // C gana a B por 5
    ]
    const t = calcularTabla(equipos, partidos)
    expect(t.map((f) => f.pts)).toEqual([3, 3, 3])
    // Empate a tres: entre ellos también suman igual (2+1 cada uno), así que desempata la diferencia general
    // A: +39, B: -4, C: -35
    expect(t.map((f) => f.equipoId)).toEqual(['a', 'b', 'c'])
  })

  it('desempata por diferencia de puntos antes que por resultado directo', () => {
    const equipos = [eq('a', 'A'), eq('b', 'B'), eq('c', 'C'), eq('d', 'D')]
    const partidos = [
      jugado('b', 'a', 61, 60), // B le gana a A
      jugado('a', 'c', 100, 40), // A gana por mucho
      jugado('d', 'b', 70, 50), // B pierde
      jugado('c', 'd', 70, 60), // C gana
      jugado('a', 'd', 71, 70), // A gana
      jugado('b', 'c', 80, 79), // B gana
    ]
    const t = calcularTabla(equipos, partidos)
    const a = fila(t, 'a')
    const b = fila(t, 'b')
    expect(a.pts).toBe(b.pts)
    expect(a.dif).toBeGreaterThan(b.dif)
    expect(a.posicion).toBeLessThan(b.posicion) // B ganó el cruce, pero A tiene mejor diferencia
  })

  it('con los mismos puntos y diferencia, decide el cruce entre ellos', () => {
    const t = calcularTabla([eq('a'), eq('b'), eq('c'), eq('d')], [
      jugado('b', 'a', 60, 50), // B le gana a A
      jugado('d', 'b', 54, 50), // B: 3 puntos, +6
      jugado('a', 'c', 66, 50), // A: 3 puntos, +6 y más puntos a favor que B
    ])
    expect(t.map((f) => f.equipoId)).toEqual(['b', 'a', 'd', 'c'])
  })

  it('tabla real tras la jornada 2: entre los que tienen 2 puntos manda la diferencia', () => {
    const equipos = ['last', 'banda', 'gallineta', 'prodas', 'union', 'zona', 'bonanza', 'nonina'].map((id) => eq(id))
    const t = calcularTabla(equipos, [
      jugado('last', 'banda', 49, 35), jugado('gallineta', 'zona', 58, 45), jugado('prodas', 'union', 37, 33),
      jugado('bonanza', 'nonina', 50, 26), jugado('last', 'union', 33, 29), jugado('banda', 'zona', 70, 58),
    ])
    expect(t.map((f) => [f.equipoId, f.pts, f.dif])).toEqual([
      ['last', 4, 18], ['banda', 3, -2], ['bonanza', 2, 24], ['gallineta', 2, 13],
      ['prodas', 2, 4], ['union', 2, -8], ['zona', 2, -25], ['nonina', 1, -24],
    ])
  })

  it('si todo es igual, ordena alfabéticamente', () => {
    const t = calcularTabla([eq('z', 'Zorros'), eq('h', 'Halcones')], [])
    expect(t.map((f) => f.equipoId)).toEqual(['h', 'z'])
  })

  it('un equipo sin partidos no rompe la tabla', () => {
    const t = calcularTabla([eq('a'), eq('b'), eq('c')], [jugado('a', 'b', 50, 40)])
    expect(t).toHaveLength(3)
    expect(fila(t, 'c')).toMatchObject({ pj: 0, pts: 0 })
  })
})
