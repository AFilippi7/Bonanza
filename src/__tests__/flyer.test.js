import { describe, it, expect } from 'vitest'
import { datosDelFlyer, nombreDeArchivo, disenoDe } from '../utils/flyer.js'

const equipo = (id, nombre) => ({ id, nombre, color: '#fff', logo: null })
const partido = (id, hora, extra = {}) => ({ id, jornada: 1, localId: 'a', visitaId: 'b', fecha: '2026-12-17', hora,
  estado: 'finalizado', marcador: { local: 41, visita: 30 }, planilla: null, ...extra })
const estado = {
  equipos: [equipo('a', 'Halcones'), equipo('b', 'Unión y Birra')],
  jugadores: [
    { id: 'j1', equipoId: 'a', nombre: 'Juan' },
    { id: 'j2', equipoId: 'a', nombre: 'Pedro' },
  ],
  partidos: [partido('p3', '22:00'), partido('p1', '20:00'), partido('p2', '21:00')],
}

describe('flyer de resultado', () => {
  it('ningún partido del torneo repite diseño, y cada uno conserva el suyo', () => {
    const partidos = Array.from({ length: 31 }, (_, i) => partido(`p${i}`, '20:00', { jornada: i + 1 }))
    const torneo = { ...estado, partidos }
    const disenos = partidos.map((p) => JSON.stringify(disenoDe(torneo, p)))
    expect(new Set(disenos).size).toBe(31)
    expect(partidos.map((p) => JSON.stringify(disenoDe(torneo, p)))).toEqual(disenos)
  })

  it('dos partidos seguidos cambian composición, colores y fondo', () => {
    const [a, b] = ['p1', 'p2'].map((id) => disenoDe(estado, estado.partidos.find((p) => p.id === id)))
    for (const parte of ['plantilla', 'paleta', 'fondo']) expect(a[parte]).not.toBe(b[parte])
  })

  it('lleva el marcador y el máximo anotador de cada equipo', () => {
    const datos = datosDelFlyer(estado, partido('p1', '20:00', {
      planilla: [{ jugadorId: 'j1', puntos: 8 }, { jugadorId: 'j2', puntos: 12 }],
    }))
    expect(datos.local).toMatchObject({ nombre: 'HALCONES', puntos: 41, goleador: { nombre: 'Pedro', puntos: 12 } })
    expect(datos.visita).toMatchObject({ nombre: 'UNIÓN Y BIRRA', puntos: 30, goleador: null })
    expect(nombreDeArchivo(datos, 1)).toBe('bonanza-j1-halcones-vs-union-y-birra.png')
  })

  it('no hay flyer si el partido no terminó', () => {
    expect(datosDelFlyer(estado, partido('p1', '20:00', { estado: 'en_juego' }))).toBeNull()
  })
})
