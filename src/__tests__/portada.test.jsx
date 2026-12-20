import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import { partidosDePortada } from '../services/partidos.js'
import { guardar } from '../storage/almacenamiento.js'
import Inicio from '../pages/Inicio.jsx'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const EQUIPOS = ['Halcones', 'Titanes', 'Pumas', 'Zorros'].map((nombre, i) => ({ id: `e${i + 1}`, nombre, color: '#fff', logo: null }))
const partido = (id, jornada, localId, visitaId, extra = {}) => ({
  id, jornada, localId, visitaId, fecha: '2030-01-05', hora: '20:00', estado: 'programado', marcador: null, ...extra,
})
const final = (local, visita) => ({ estado: 'finalizado', marcador: { local, visita } })
const abrir = (partidos, puedeEditar = false) => {
  guardar('equipos', EQUIPOS)
  guardar('partidos', partidos)
  render(<MemoryRouter><TorneoProvider puedeEditar={puedeEditar}><Inicio /></TorneoProvider></MemoryRouter>)
}

describe('partidos de la portada', () => {
  it('elige la próxima jornada por jugar (en orden de hora) y la última con resultados', () => {
    const r = partidosDePortada({ partidos: [
      partido('a', 1, 'e1', 'e2', final(50, 40)), partido('b', 2, 'e1', 'e3', final(30, 20)),
      partido('c', 3, 'e1', 'e4', { hora: '22:00' }), partido('d', 3, 'e2', 'e3'), partido('f', 4, 'e3', 'e4'),
    ] })
    expect(r.enCurso).toEqual([])
    expect(r.proxima).toMatchObject({ jornada: 3, fecha: '2030-01-05' })
    expect(r.proxima.partidos.map((p) => p.id)).toEqual(['d', 'c'])
    expect(r.ultima.partidos.map((p) => p.id)).toEqual(['b'])
  })

  it('con la fecha a medio jugar, separa lo que falta de lo que ya terminó', () => {
    const r = partidosDePortada({ partidos: [partido('a', 2, 'e1', 'e2', final(50, 40)), partido('b', 2, 'e3', 'e4')] })
    expect(r.proxima.partidos.map((p) => p.id)).toEqual(['b'])
    expect(r.ultima.partidos.map((p) => p.id)).toEqual(['a'])
  })

  it('el hincha ve los próximos, los resultados y el partido en vivo con su link', () => {
    abrir([
      partido('a', 1, 'e1', 'e2', final(50, 40)),
      partido('b', 2, 'e1', 'e3', { estado: 'en_juego', vivo: { eventos: [] } }),
      partido('c', 2, 'e2', 'e4', { hora: '21:00' }),
    ])
    const vivo = screen.getByRole('region', { name: 'Partido en vivo' })
    expect(vivo.textContent).toMatch(/Halcones.*0 - 0.*Pumas/)
    expect(within(vivo).getByRole('link', { name: 'Ver en vivo' }).getAttribute('href')).toBe('/partido/b')
    expect(screen.getByRole('region', { name: 'Próxima fecha' }).textContent).toMatch(/Jornada 2.*Titanes.*21:00.*Zorros/)
    expect(screen.getByRole('region', { name: 'Resultados' }).textContent).toMatch(/Jornada 1.*Halcones.*50 - 40.*Titanes/)
  })

  it('sin partidos, la portada queda como antes', () => {
    abrir([])
    expect(screen.queryByRole('region', { name: 'Próxima fecha' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Resultados' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Todo el torneo' })).toBeTruthy()
  })
})
