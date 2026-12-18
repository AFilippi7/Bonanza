import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import Fixture from '../pages/Fixture.jsx'
import Estadisticas from '../pages/Estadisticas.jsx'
import { guardar, leer } from '../storage/almacenamiento.js'

const EQUIPOS = [
  { id: 'eq_a', nombre: 'Halcones', color: '#f2661c', logo: null },
  { id: 'eq_b', nombre: 'Titanes', color: '#ffffff', logo: null },
]
const JUGADORES = [
  { id: 'j1', equipoId: 'eq_a', nombre: 'Martín Pérez', camiseta: 4, federado: false, capitan: false },
  { id: 'j2', equipoId: 'eq_a', nombre: 'Lucas Gómez', camiseta: 7, federado: false, capitan: false },
  { id: 'j3', equipoId: 'eq_b', nombre: 'Nicolás Ruiz', camiseta: 10, federado: false, capitan: false },
]
const PARTIDO = {
  id: 'p1', fase: 'liga', jornada: 1, localId: 'eq_a', visitaId: 'eq_b', fecha: '', hora: '',
  estado: 'programado', marcador: null, noPresentado: null, planilla: null,
}

beforeEach(() => {
  localStorage.clear()
  guardar('equipos', EQUIPOS)
  guardar('jugadores', JUGADORES)
  guardar('partidos', [PARTIDO])
})
afterEach(cleanup)

const abrir = () => render(<MemoryRouter><TorneoProvider><Fixture /><Estadisticas /></TorneoProvider></MemoryRouter>)

describe('puntos por jugador y estadísticas', () => {
  it('antes de cargar nada, avisa que los rankings están vacíos', () => {
    abrir()
    expect(screen.getByText('Todavía no hay puntos por jugador cargados.')).toBeTruthy()
  })

  it('carga la planilla, calcula el resultado y arma el ranking de goleadores', async () => {
    const u = userEvent.setup()
    abrir()
    await u.click(screen.getByRole('button', { name: /Cargar puntos por jugador/ }))
    await u.type(screen.getByLabelText('Puntos de Martín Pérez'), '25')
    await u.type(screen.getByLabelText('Triples de Martín Pérez'), '3')
    await u.type(screen.getByLabelText('Puntos de Lucas Gómez'), '12')
    await u.type(screen.getByLabelText('Puntos de Nicolás Ruiz'), '30')

    expect(screen.getByText('Total de Halcones: 37')).toBeTruthy() // vista previa en vivo
    expect(screen.getByText('Resultado: Halcones 37 – 30 Titanes')).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Guardar puntos por jugador' }))

    expect(screen.getByText('37 – 30')).toBeTruthy()
    expect(leer('partidos')[0].planilla).toHaveLength(3)

    const tabla = screen.getByRole('table', { name: 'Goleadores del torneo' })
    const filas = within(tabla).getAllByRole('row')
    expect(within(filas[1]).getByText('Nicolás Ruiz')).toBeTruthy() // 30 puntos
    expect(within(filas[2]).getByText('Martín Pérez')).toBeTruthy() // 25 puntos
    expect(within(filas[3]).getByText('Lucas Gómez')).toBeTruthy() // 12 puntos

    const triples = screen.getByRole('table', { name: 'Máximos triplistas del torneo' })
    expect(within(within(triples).getAllByRole('row')[1]).getByText('Martín Pérez')).toBeTruthy()
  })

  it('explica el error si los triples no cuadran con los puntos', async () => {
    const u = userEvent.setup()
    abrir()
    await u.click(screen.getByRole('button', { name: /Cargar puntos por jugador/ }))
    await u.type(screen.getByLabelText('Puntos de Martín Pérez'), '5')
    await u.type(screen.getByLabelText('Triples de Martín Pérez'), '2')
    await u.type(screen.getByLabelText('Puntos de Nicolás Ruiz'), '10')
    await u.click(screen.getByRole('button', { name: 'Guardar puntos por jugador' }))
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/más triples/)
    expect(alerta.textContent).toMatch(/Martín Pérez/)
  })

  it('avisa que el ranking está incompleto si hay partidos con resultado sin planilla', () => {
    guardar('partidos', [{ ...PARTIDO, estado: 'finalizado', marcador: { local: 50, visita: 40 } }])
    abrir()
    expect(screen.getByText(/0 de 1 partidos jugados/)).toBeTruthy()
    expect(screen.getByText(/rankings están incompletos/)).toBeTruthy()
  })
})

describe('top 8 en la pantalla de estadísticas', () => {
  it('con 10 goleadores muestra solo 8 y avisa del empate en el último puesto', () => {
    const jugadores = Array.from({ length: 10 }, (_, i) => ({
      id: `x${i}`, equipoId: i % 2 ? 'eq_b' : 'eq_a', nombre: `Goleador ${i + 1}`, camiseta: i, federado: false, capitan: false,
    }))
    // Puntos: 30, 28, ..., 14 para los 8 primeros; el 9° y el 10° igualan al 8° (14)
    const puntos = [30, 28, 26, 24, 22, 20, 18, 14, 14, 14]
    const planilla = jugadores.map((j, i) => ({ jugadorId: j.id, puntos: puntos[i], triples: 0, faltas: 0 }))
    guardar('jugadores', jugadores)
    guardar('partidos', [{ ...PARTIDO, estado: 'finalizado', marcador: { local: 100, visita: 90 }, planilla }])

    abrir()
    const tabla = screen.getByRole('table', { name: 'Goleadores del torneo' })
    expect(within(tabla).getAllByRole('row')).toHaveLength(1 + 8) // encabezado + 8 filas
    for (let n = 1; n <= 7; n++) expect(within(tabla).getByText(`Goleador ${n}`)).toBeTruthy()
    const empatadosVisibles = [8, 9, 10].filter((n) => within(tabla).queryByText(`Goleador ${n}`))
    expect(empatadosVisibles).toHaveLength(1) // de los 3 empatados en 14 puntos entra solo uno
    expect(screen.getByText(/Los 8 jugadores con más puntos/)).toBeTruthy()
    expect(screen.getByText(/Quedan afuera 2 jugadores con los mismos puntos/)).toBeTruthy()
    // sin triples cargados, la tabla de triples sigue vacía
    expect(screen.getByText('Todavía no hay triples cargados.')).toBeTruthy()
  })
})
