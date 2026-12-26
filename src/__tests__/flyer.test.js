import { describe, it, expect } from 'vitest'
import { datosDelFlyer, nombreDeArchivo } from '../utils/flyer.js'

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
  it('lleva el marcador y el máximo anotador de cada equipo', () => {
    const datos = datosDelFlyer(estado, partido('p1', '20:00', {
      planilla: [{ jugadorId: 'j1', puntos: 8 }, { jugadorId: 'j2', puntos: 12 }],
    }))
    expect(datos.local).toMatchObject({ nombre: 'HALCONES', puntos: 41, goleador: { nombre: 'Pedro', puntos: 12 } })
    expect(datos.visita).toMatchObject({ nombre: 'UNIÓN Y BIRRA', puntos: 30, goleador: null })
    expect(datos.encabezado).toBe('JORNADA 1 · JUE, 17 DIC')
    expect(nombreDeArchivo(datos, 1)).toBe('bonanza-j1-halcones-vs-union-y-birra.png')
  })

  it('no hay flyer si el partido no terminó', () => {
    expect(datosDelFlyer(estado, partido('p1', '20:00', { estado: 'en_juego' }))).toBeNull()
  })
})
