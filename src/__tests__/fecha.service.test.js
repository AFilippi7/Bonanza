import { describe, it, expect } from 'vitest'
import { fechasDelTorneo, resultadosPorEquipo } from '../services/partidos.js'

const LETRAS = 'abcdefgh'.split('')
const equipos = () => LETRAS.map((id) => ({ id, nombre: id.toUpperCase(), color: '#f2661c', logo: null }))

/** Rueda de 8 equipos por método del círculo: 7 jornadas de 4 partidos, cada equipo juega con todos. */
function rueda() {
  const rot = LETRAS.slice(1)
  const partidos = []
  for (let r = 0; r < 7; r++) {
    const lista = [LETRAS[0], ...rot]
    for (let i = 0; i < 4; i++) {
      partidos.push({ id: `j${r + 1}-${i}`, jornada: r + 1, localId: lista[i], visitaId: lista[7 - i], estado: 'programado' })
    }
    rot.unshift(rot.pop())
  }
  return partidos
}

const RUEDA = rueda()

// Mismo orden de cruces que el fixture del torneo: 3 por jornada y descansan 2 equipos.
const CALENDARIO = ['ab', 'cd', 'ef', 'gh', 'ad', 'bf', 'de', 'gc', 'ah', 'fc', 'gb', 'he']
  .map((par, i) => ({
    id: `m${i + 1}`, jornada: Math.floor(i / 3) + 1, localId: par[0], visitaId: par[1],
    fecha: '2026-12-17', hora: `10:${String(i).padStart(2, '0')}`, estado: 'programado',
  }))

const ids = (fechas) => fechas.map((f) => f.partidos.map((p) => p.id))

describe('fechas del torneo', () => {
  it('la fecha 1 son los 3 cruces de la jornada 1 y el primero de la jornada 2', () => {
    const [primera] = fechasDelTorneo({ equipos: equipos(), partidos: CALENDARIO })
    expect(primera.completa).toBe(true)
    expect(primera.partidos.map((p) => [p.id, p.jornada])).toEqual([['m1', 1], ['m2', 1], ['m3', 1], ['m4', 2]])
  })

  it('cada fecha tiene 4 cruces y en cada una juegan los 8 equipos una vez', () => {
    const fechas = fechasDelTorneo({ equipos: equipos(), partidos: CALENDARIO })
    expect(ids(fechas)).toEqual([['m1', 'm2', 'm3', 'm4'], ['m5', 'm6', 'm8', 'm12'], ['m7', 'm9', 'm10', 'm11']])
    for (const f of fechas) expect(new Set(f.partidos.flatMap((p) => [p.localId, p.visitaId])).size).toBe(8)
  })

  it('con el fixture a medias, la fecha que no cierra queda incompleta', () => {
    const fechas = fechasDelTorneo({ equipos: equipos(), partidos: CALENDARIO.slice(0, 7) })
    expect(ids(fechas)).toEqual([['m1', 'm2', 'm3', 'm4'], ['m5', 'm6'], ['m7']])
    expect(fechas.map((f) => f.completa)).toEqual([true, false, false])
  })

  it('una rueda entera de 8 equipos son 7 fechas completas', () => {
    const fechas = fechasDelTorneo({ equipos: equipos(), partidos: RUEDA })
    expect(fechas).toHaveLength(7)
    expect(fechas.every((f) => f.completa)).toBe(true)
  })

  it('sin partidos no hay fechas', () => {
    expect(fechasDelTorneo({ equipos: equipos(), partidos: [] })).toEqual([])
  })
})

describe('resultados por equipo', () => {
  it('lista cada partido del equipo con su fecha, jornada y resultado', () => {
    const partidos = RUEDA.map((p) => (p.id === 'j1-0' ? { ...p, estado: 'finalizado', marcador: { local: 60, visita: 50 } } : p))
    const filas = resultadosPorEquipo({ equipos: equipos(), partidos: partidos.filter((p) => p.jornada <= 5) }).find((r) => r.equipo.id === 'a').filas
    expect(filas.map((f) => [f.fecha, f.jornada])).toEqual([[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]])
    expect(filas[0]).toMatchObject({ tipo: 'gano', propio: 60, otro: 50, esLocal: true })
    expect(filas[0].rival.id).toBe('h')
    expect(filas[1].tipo).toBe('pendiente')
  })

  it('cuenta solo los partidos terminados como jugados', () => {
    const partidos = RUEDA.map((p) => (p.id === 'j1-0' ? { ...p, estado: 'finalizado', marcador: { local: 60, visita: 50 } } : p))
    const r = resultadosPorEquipo({ equipos: equipos(), partidos })
    expect(r.find((x) => x.equipo.id === 'a').jugados).toBe(1)
    expect(r.find((x) => x.equipo.id === 'b').jugados).toBe(0)
  })

  it('no rompe sin equipos', () => {
    expect(resultadosPorEquipo({ equipos: [], partidos: [] })).toEqual([])
  })
})
