import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import Fecha from '../pages/Fecha.jsx'
import { guardar } from '../storage/almacenamiento.js'

const EQUIPOS = [
  { id: 'eq_h', nombre: 'Halcones', color: '#f2661c', logo: null },
  { id: 'eq_t', nombre: 'Titanes', color: '#ffffff', logo: null },
  { id: 'eq_l', nombre: 'Lobos', color: '#888888', logo: null },
  { id: 'eq_o', nombre: 'Osos', color: '#444444', logo: null },
]

// 4 equipos: la fecha 1 son 2 cruces (terminados) y la fecha 2 tiene un solo cruce cargado: queda en armado.
const PARTIDOS = [
  { id: 'p1', jornada: 1, localId: 'eq_h', visitaId: 'eq_t', estado: 'finalizado', marcador: { local: 62, visita: 50 } },
  { id: 'p2', jornada: 1, localId: 'eq_l', visitaId: 'eq_o', estado: 'finalizado', marcador: { local: 40, visita: 55 } },
  { id: 'p3', jornada: 2, localId: 'eq_h', visitaId: 'eq_l', estado: 'programado' },
]

beforeEach(() => localStorage.clear())
afterEach(cleanup)

function abrir() {
  guardar('equipos', EQUIPOS)
  guardar('partidos', PARTIDOS)
  return render(<MemoryRouter><TorneoProvider><Fecha /></TorneoProvider></MemoryRouter>)
}

const tarjeta = (nombre) => within(screen.getByRole('heading', { name: 'Por equipo' }).parentElement)
  .getByRole('heading', { name: nombre }).closest('article')

describe('pantalla Fecha', () => {
  it('abre la fecha pendiente y deja ver los marcadores de la anterior', () => {
    abrir()
    expect(screen.getByRole('heading', { name: 'Fecha 2' })).toBeTruthy()
    expect(screen.getByText('Jornada 2')).toBeTruthy()
    expect(screen.getByText('1 de 2 fechas jugadas. La fecha 2 está en armado.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /F1/ }))
    expect(screen.getByRole('heading', { name: 'Fecha 1' })).toBeTruthy()
    expect(screen.getByText('62 - 50')).toBeTruthy()
  })

  it('muestra por equipo su partido de cada fecha y el resultado', () => {
    abrir()
    expect(within(tarjeta('Halcones')).getByText('62 - 50 · Ganó')).toBeTruthy()
    expect(within(tarjeta('Titanes')).getByText('50 - 62 · Perdió')).toBeTruthy()
    expect(within(tarjeta('Halcones')).getByText('Pendiente')).toBeTruthy()
    expect(within(tarjeta('Halcones')).getByText('F1 · J1')).toBeTruthy()
    expect(within(tarjeta('Halcones')).getByText('F2 · J2')).toBeTruthy()
  })
})
