import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import Fixture from '../pages/Fixture.jsx'
import Posiciones from '../pages/Posiciones.jsx'
import { guardar, leer } from '../storage/almacenamiento.js'

const EQUIPOS = [
  { id: 'eq_a', nombre: 'Halcones', color: '#f2661c', logo: null },
  { id: 'eq_b', nombre: 'Titanes', color: '#ffffff', logo: null },
  { id: 'eq_c', nombre: 'Lobos', color: '#888888', logo: null },
]

beforeEach(() => localStorage.clear())
afterEach(cleanup)

function abrir(equipos = EQUIPOS) {
  guardar('equipos', equipos)
  return render(<MemoryRouter><TorneoProvider><Fixture /><Posiciones /></TorneoProvider></MemoryRouter>)
}

async function agregarCruce(u, local, visita, jornada) {
  if (jornada !== undefined) {
    const campo = screen.getByLabelText('Jornada')
    await u.clear(campo)
    await u.type(campo, String(jornada))
  }
  await u.selectOptions(screen.getByLabelText('Local'), local)
  await u.selectOptions(screen.getByLabelText('Visita'), visita)
  await u.click(screen.getByRole('button', { name: 'Agregar partido' }))
}

describe('pantalla de fixture', () => {
  it('pide cargar equipos si hay menos de dos', () => {
    abrir([EQUIPOS[0]])
    expect(screen.getByText(/al menos dos equipos/)).toBeTruthy()
  })

  it('agrega un cruce, lo guarda y muestra el avance y quién descansa', async () => {
    const u = userEvent.setup()
    abrir()
    expect(screen.getByText(/Cruces cargados: 0 de 3/)).toBeTruthy()
    await agregarCruce(u, 'Halcones', 'Titanes')

    expect(screen.getByRole('heading', { name: 'Jornada 1' })).toBeTruthy()
    expect(screen.getByText(/Cruces cargados: 1 de 3/)).toBeTruthy()
    expect(screen.getByText('Descansa: Lobos')).toBeTruthy()
    expect(leer('partidos')).toHaveLength(1)
    // el formulario queda listo para el siguiente cruce, conservando la jornada
    expect(screen.getByLabelText('Jornada').value).toBe('1')
    expect(screen.getByLabelText('Local').value).toBe('')
  })

  it('rechaza un cruce repetido y un equipo que ya juega en la jornada', async () => {
    const u = userEvent.setup()
    abrir()
    await agregarCruce(u, 'Halcones', 'Titanes')
    await agregarCruce(u, 'Titanes', 'Halcones', 2)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Ese cruce ya está cargado/)

    await u.selectOptions(screen.getByLabelText('Local'), 'Halcones')
    await u.selectOptions(screen.getByLabelText('Visita'), 'Lobos')
    await u.clear(screen.getByLabelText('Jornada'))
    await u.type(screen.getByLabelText('Jornada'), '1')
    await u.click(screen.getByRole('button', { name: 'Agregar partido' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/ya juega en esa jornada/)
  })

  it('carga un resultado y la tabla de posiciones se actualiza', async () => {
    const u = userEvent.setup()
    abrir()
    await agregarCruce(u, 'Halcones', 'Titanes')
    await u.click(screen.getByRole('button', { name: /Cargar resultado/ }))
    await u.type(screen.getByLabelText('Puntos de Halcones'), '48')
    await u.type(screen.getByLabelText('Puntos de Titanes'), '52')
    await u.click(screen.getByRole('button', { name: 'Guardar resultado' }))

    expect(screen.getByText('48 – 52')).toBeTruthy()
    expect(screen.getByText('Finalizado')).toBeTruthy()

    const tabla = screen.getByRole('table', { name: 'Tabla de posiciones' })
    const filas = within(tabla).getAllByRole('row')
    expect(within(filas[1]).getByText('Titanes')).toBeTruthy() // líder
    expect(within(filas[1]).getAllByRole('cell').at(-1).textContent).toBe('2')
    expect(within(filas[2]).getByText('Halcones')).toBeTruthy()
    expect(within(filas[2]).getAllByRole('cell').at(-1).textContent).toBe('1')
  })

  it('no acepta un empate', async () => {
    const u = userEvent.setup()
    abrir()
    await agregarCruce(u, 'Halcones', 'Titanes')
    await u.click(screen.getByRole('button', { name: /Cargar resultado/ }))
    await u.type(screen.getByLabelText('Puntos de Halcones'), '50')
    await u.type(screen.getByLabelText('Puntos de Titanes'), '50')
    await u.click(screen.getByRole('button', { name: 'Guardar resultado' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/no hay empates/)
  })

  it('anular el resultado devuelve el partido a programado', async () => {
    const u = userEvent.setup()
    window.confirm = () => true
    abrir()
    await agregarCruce(u, 'Halcones', 'Titanes')
    await u.click(screen.getByRole('button', { name: /Cargar resultado/ }))
    await u.type(screen.getByLabelText('Puntos de Halcones'), '60')
    await u.type(screen.getByLabelText('Puntos de Titanes'), '40')
    await u.click(screen.getByRole('button', { name: 'Guardar resultado' }))
    await u.click(screen.getByRole('button', { name: 'Anular resultado' }))
    expect(screen.getByText('Programado')).toBeTruthy()
    expect(leer('partidos')[0].marcador).toBeNull()
  })
})

describe('misma pantalla: avisos', () => {
  it('avisa si local y visita son el mismo equipo', async () => {
    const u = userEvent.setup()
    abrir()
    await agregarCruce(u, 'Lobos', 'Lobos')
    expect((await screen.findByRole('alert')).textContent).toMatch(/deben ser equipos distintos/)
  })
})
