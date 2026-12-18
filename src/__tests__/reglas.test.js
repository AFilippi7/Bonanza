import { describe, it, expect } from 'vitest'
import { TORNEO, PLANTEL, PARTIDO, FALTAS, TABLA } from '../config/reglas.js'

// Protege las reglas acordadas con los organizadores contra cambios por error.
describe('reglas del torneo', () => {
  it('liga de 7 equipos con lugar para un 8°, solo ida', () => {
    expect(TORNEO.equiposIniciales).toBe(7)
    expect(TORNEO.maxEquipos).toBe(8)
    expect(TORNEO.idaYVuelta).toBe(false)
  })

  it('límites de federados y de plantel', () => {
    expect(PLANTEL.maxJugadores).toBe(15)
    expect(PLANTEL.maxFederadosPorEquipo).toBe(3)
    expect(PLANTEL.maxFederadosEnCancha).toBe(2)
    expect(PLANTEL.minJugadores).toBeGreaterThanOrEqual(PARTIDO.jugadoresEnCancha)
  })

  it('partido FIBA: 4 cuartos de 10 minutos, 5 en cancha', () => {
    expect(PARTIDO.cuartos).toBe(4)
    expect(PARTIDO.minutosPorCuarto).toBe(10)
    expect(PARTIDO.jugadoresEnCancha).toBe(5)
    expect(PARTIDO.puntosValidos).toEqual([1, 2, 3])
  })

  it('eliminación con 5 faltas y aviso en la 4ª', () => {
    expect(FALTAS.maxPorJugador).toBe(5)
    expect(FALTAS.avisoEn).toBe(FALTAS.maxPorJugador - 1)
  })

  it('tabla: 2 por victoria, 1 por derrota', () => {
    expect(TABLA.puntosVictoria).toBe(2)
    expect(TABLA.puntosDerrota).toBe(1)
  })
})
