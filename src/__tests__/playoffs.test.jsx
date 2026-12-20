import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import { SesionProvider, useSesion } from '../context/SesionContext.jsx'
import { armarLlaves, partidosQueFaltan } from '../games/playoffs.js'
import { guardar, leer } from '../storage/almacenamiento.js'
import App from '../App.jsx'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const EQUIPOS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: `e${n}`, nombre: `Equipo ${n}`, color: '#fff', logo: null }))
const jugado = (id, localId, visitaId, local, visita) => ({
  id, jornada: 1, localId, visitaId, estado: 'finalizado', marcador: { local, visita }, noPresentado: null,
})

function Torneo({ children }) {
  return <TorneoProvider puedeEditar={useSesion().puedeEditar}>{children}</TorneoProvider>
}
const abrir = (esMesa, ruta = '/playoffs') => render(
  <MemoryRouter initialEntries={[ruta]}>
    <SesionProvider nube={{ escucharSesion: (cb) => { cb(esMesa); return () => {} } }}><Torneo><App /></Torneo></SesionProvider>
  </MemoryRouter>,
)

describe('llaves de los playoffs', () => {
  it('1.º-8.º, 4.º-5.º, 2.º-7.º y 3.º-6.º; el 1.º y el 2.º solo se cruzan en la final', () => {
    const { cuartos, semifinales, final } = armarLlaves(EQUIPOS.map((e) => ({ equipoId: e.id })))
    expect(cuartos.map((c) => c.lados.map((l) => l.puesto))).toEqual([[1, 8], [4, 5], [2, 7], [3, 6]])
    expect(cuartos[0].lados.map((l) => l.fila.equipoId)).toEqual(['e1', 'e8'])
    expect(semifinales.map((s) => s.lados.map((l) => l.ganadorDe))).toEqual([['1.º / 8.º', '4.º / 5.º'], ['2.º / 7.º', '3.º / 6.º']])
    expect(final.lados.map((l) => l.ganadorDe)).toEqual(['Semifinal 1', 'Semifinal 2'])
  })

  it('cuenta solo los partidos finalizados para saber cuántos faltan', () => {
    const partidos = [jugado('p1', 'e1', 'e2', 50, 40), { ...jugado('p2', 'e3', 'e4', 5, 4), estado: 'en_juego' }]
    expect(partidosQueFaltan(EQUIPOS, partidos)).toBe(27)
  })
})

describe('pantalla Playoffs', () => {
  it('la Mesa ve los cruces según la tabla, sin cambiar los datos', () => {
    const partidos = [jugado('p1', 'e8', 'e1', 60, 40)]
    guardar('equipos', EQUIPOS)
    guardar('partidos', partidos)
    abrir(true)
    expect(screen.getByRole('heading', { level: 1, name: 'Playoffs' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'Playoffs' }).length).toBeGreaterThan(0)
    expect(screen.getByText(/Faltan 27 partidos/)).toBeTruthy()
    const [primero] = within(screen.getByRole('region', { name: 'Cuartos de final' })).getAllByText(/^Equipo/)
    expect(primero.textContent).toBe('Equipo 8') // el único que ganó es el 1.º
    expect(leer('partidos')).toEqual(partidos)
    expect(leer('equipos')).toEqual(EQUIPOS)
  })

  it('con menos de 8 equipos avisa en vez de armar las llaves', () => {
    guardar('equipos', EQUIPOS.slice(0, 7))
    abrir(true)
    expect(screen.getByText(/hacen falta 8 equipos. Hay 7/)).toBeTruthy()
  })

  it('el hincha no ve la pestaña ni puede entrar con el link', () => {
    guardar('equipos', EQUIPOS)
    abrir(false)
    expect(screen.queryByRole('link', { name: 'Playoffs' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Playoffs' })).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: 'Bonanza Cup' })).toBeTruthy()
  })
})
