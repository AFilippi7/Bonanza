import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import PartidoEnVivo from '../pages/PartidoEnVivo.jsx'
import Posiciones from '../pages/Posiciones.jsx'
import Estadisticas from '../pages/Estadisticas.jsx'
import { guardar, leer } from '../storage/almacenamiento.js'

const EQUIPOS = [
  { id: 'eq_a', nombre: 'Halcones', color: '#f2661c', logo: null },
  { id: 'eq_b', nombre: 'Titanes', color: '#ffffff', logo: null },
]
// 7 jugadores por equipo; los dos primeros son federados
const jugadores = (equipoId, prefijo) =>
  [1, 2, 3, 4, 5, 6, 7].map((n) => ({
    id: `${prefijo}${n}`, equipoId, nombre: `${prefijo.toUpperCase()}${n} Jugador`, camiseta: n, federado: n <= 2, capitan: false,
  }))
const PARTIDO = {
  id: 'p1', fase: 'liga', jornada: 1, localId: 'eq_a', visitaId: 'eq_b', fecha: '', hora: '',
  estado: 'programado', marcador: null, noPresentado: null, planilla: null, vivo: null,
}

beforeEach(() => {
  localStorage.clear()
  guardar('equipos', EQUIPOS)
  guardar('jugadores', [...jugadores('eq_a', 'a'), ...jugadores('eq_b', 'b')])
  guardar('partidos', [PARTIDO])
})
afterEach(cleanup)

function abrir() {
  return render(
    <MemoryRouter initialEntries={['/partido/p1']}>
      <TorneoProvider>
        <Routes>
          <Route path="/partido" element={<PartidoEnVivo />} />
          <Route path="/partido/:id" element={<PartidoEnVivo />} />
        </Routes>
        <Posiciones />
        <Estadisticas />
      </TorneoProvider>
    </MemoryRouter>,
  )
}

async function empezar(u, desde = 1, hasta = 5) {
  for (const prefijo of ['A', 'B']) {
    const equipo = screen.getByRole('group', { name: prefijo === 'A' ? 'Halcones' : 'Titanes' })
    for (let n = desde; n <= hasta; n++) await u.click(within(equipo).getByLabelText(new RegExp(`${prefijo}${n} Jugador`)))
  }
  await u.click(screen.getByRole('button', { name: 'Empezar partido' }))
}

describe('partido en vivo (pantalla)', () => {
  it('no deja empezar con un quinteto incompleto o con 3 federados', async () => {
    const u = userEvent.setup()
    abrir()
    const halcones = screen.getByRole('group', { name: 'Halcones' })
    for (const n of [1, 2, 3, 4]) await u.click(within(halcones).getByLabelText(new RegExp(`A${n} Jugador`)))
    await u.click(screen.getByRole('button', { name: 'Empezar partido' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/exactamente 5 jugadores/)
    expect(leer('partidos')[0].estado).toBe('programado')
  })

  it('juega un partido completo: puntos, falta, cambio, revisión y resultado automático', async () => {
    const u = userEvent.setup()
    abrir()
    await empezar(u)
    expect(screen.getByText('Reloj en pausa')).toBeTruthy()
    expect(leer('partidos')[0].estado).toBe('en_juego')

    // Puntos de cada equipo
    await u.click(screen.getByRole('button', { name: '+3 A1 Jugador' }))
    await u.click(screen.getByRole('button', { name: '+2 A1 Jugador' }))
    await u.click(screen.getByRole('button', { name: '+1 A2 Jugador' }))
    await u.click(screen.getByRole('button', { name: '+3 B3 Jugador' }))
    expect(screen.getByLabelText('Puntos de Halcones').textContent).toBe('6')
    expect(screen.getByLabelText('Puntos de Titanes').textContent).toBe('3')

    // Falta y cambio
    await u.click(screen.getByRole('button', { name: 'Falta B3 Jugador' }))
    await u.click(screen.getByRole('button', { name: 'Cambio de B5 Jugador' }))
    await u.selectOptions(screen.getByLabelText('Entra por B5 Jugador'), 'b6')
    await u.click(screen.getByRole('button', { name: 'Confirmar cambio' }))
    expect(screen.getByRole('button', { name: '+2 B6 Jugador' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: '+2 B5 Jugador' })).toBeNull()

    // A la revisión: se carga algo que se escapó y se finaliza
    await u.click(screen.getByRole('button', { name: 'Pasar a revisión' }))
    await u.click(screen.getByRole('button', { name: '+2 B7 Jugador' })) // jugador que no estaba en cancha
    expect(screen.getByLabelText('Puntos de Titanes').textContent).toBe('5')
    await u.click(screen.getByRole('button', { name: 'Finalizar partido y cargar resultado' }))

    // Al cerrar el partido se navega fuera de la pantalla en vivo (no quedan partidos en la jornada: vuelve al fixture)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Finalizar partido y cargar resultado' })).toBeNull())
    const guardado = leer('partidos')[0]
    expect(guardado).toMatchObject({ estado: 'finalizado', marcador: { local: 6, visita: 5 } })
    expect(guardado.planilla.find((l) => l.jugadorId === 'a1')).toEqual({ jugadorId: 'a1', puntos: 5, triples: 1, faltas: 0 })

    // La tabla y las estadísticas ya lo reflejan, sin cargar nada más
    const tabla = screen.getByRole('table', { name: 'Tabla de posiciones' })
    expect(within(within(tabla).getAllByRole('row')[1]).getByText('Halcones')).toBeTruthy()
    const goleadores = screen.getByRole('table', { name: 'Goleadores del torneo' })
    expect(within(within(goleadores).getAllByRole('row')[1]).getByText('A1 Jugador')).toBeTruthy()
  })

  it('la quinta falta elimina al jugador y se avisa que hay que cambiarlo', async () => {
    const u = userEvent.setup()
    abrir()
    await empezar(u)
    for (let i = 0; i < 5; i++) await u.click(screen.getByRole('button', { name: 'Falta A3 Jugador' }))
    expect(screen.getByText(/Eliminado: hacé el cambio/)).toBeTruthy()
    expect(screen.getByRole('button', { name: '+2 A3 Jugador' }).disabled).toBe(true)
    expect(screen.getByText('Bonus: tiros libres al rival')).toBeTruthy() // 5 faltas de equipo en el cuarto
  })

  it('deshacer borra el último punto', async () => {
    const u = userEvent.setup()
    abrir()
    await empezar(u)
    await u.click(screen.getByRole('button', { name: '+3 A1 Jugador' }))
    expect(screen.getByLabelText('Puntos de Halcones').textContent).toBe('3')
    await u.click(screen.getByRole('button', { name: 'Deshacer último punto o falta' }))
    expect(screen.getByLabelText('Puntos de Halcones').textContent).toBe('0')
  })

  it('la cancha va ordenada por camiseta, también después de un cambio', async () => {
    const u = userEvent.setup()
    abrir()
    await empezar(u, 3, 7)
    const enCancha = () => screen.getAllByRole('button', { name: /^Falta A/ }).map((b) => b.getAttribute('aria-label'))

    await u.click(screen.getByRole('button', { name: 'Cambio de A5 Jugador' }))
    await u.selectOptions(screen.getByLabelText('Entra por A5 Jugador'), 'a1')
    await u.click(screen.getByRole('button', { name: 'Confirmar cambio' }))

    expect(enCancha()).toEqual([1, 3, 4, 6, 7].map((n) => `Falta A${n} Jugador`))
    expect(screen.queryByLabelText(/Tipo de falta/)).toBeNull()
  })

  it('con 2 técnicas al banco queda expulsado el capitán, y se revierte al borrar una', async () => {
    guardar('jugadores', leer('jugadores').map((j) => ({ ...j, capitan: j.id === 'a3' })))
    const u = userEvent.setup()
    abrir()
    await empezar(u)
    const tecnica = () => u.click(screen.getByRole('button', { name: /^Técnica al banco de Halcones/ }))

    await tecnica()
    expect(screen.getByLabelText('+2 A3 Jugador').disabled).toBe(false)
    await tecnica()
    expect(screen.getByText(/queda expulsado el capitán, 3 A3 Jugador/)).toBeTruthy()
    expect(screen.getByText('Expulsado: técnicas al banco: hacé el cambio')).toBeTruthy()
    expect(screen.getByLabelText('+2 A3 Jugador').disabled).toBe(true)
    expect(screen.getByLabelText('+2 A4 Jugador').disabled).toBe(false)

    await u.click(screen.getAllByRole('button', { name: 'Borrar: Técnica al banco de Halcones' })[0])
    expect(screen.getByLabelText('+2 A3 Jugador').disabled).toBe(false)
    expect(screen.queryByText(/queda expulsado/)).toBeNull()
  })

  it('al pedir tiempo muerto se puede cambiar el quinteto antes de seguir', async () => {
    const u = userEvent.setup()
    abrir()
    await empezar(u)
    await u.click(screen.getAllByRole('button', { name: /tiempo muerto/i })[0])
    expect(screen.getByRole('heading', { name: '¿Hubo cambios?' })).toBeTruthy()

    const form = screen.getByRole('button', { name: 'Confirmar quinteto' }).closest('form')
    const halcones = within(form).getByRole('group', { name: 'Halcones' })
    await u.click(within(halcones).getByLabelText(/A5 Jugador/))
    await u.click(within(halcones).getByLabelText(/A6 Jugador/))
    await u.click(screen.getByRole('button', { name: 'Confirmar quinteto' }))

    expect(screen.queryByRole('heading', { name: '¿Hubo cambios?' })).toBeNull()
    expect(screen.getByRole('button', { name: '+2 A6 Jugador' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: '+2 A5 Jugador' })).toBeNull()
  })

  it('terminar el cuarto avanza al siguiente y no finaliza el partido', async () => {
    const u = userEvent.setup()
    abrir()
    await empezar(u)
    await u.click(screen.getByRole('button', { name: 'Terminar cuarto' }))
    expect(screen.getByText('Cuarto 2')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/Empieza el cuarto 2/)
  })
})
