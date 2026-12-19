import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, act, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider, useTorneo } from '../context/TorneoContext.jsx'
import { SesionProvider, useSesion } from '../context/SesionContext.jsx'
import Equipos from '../pages/Equipos.jsx'
import Entrada from '../pages/Entrada.jsx'
import { guardar, leer } from '../storage/almacenamiento.js'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

/** Nube simulada: guarda los callbacks para disparar cambios "remotos" desde el test. */
function nubeFalsa() {
  const nube = {
    oyentes: null,
    escucharTorneo: vi.fn((oyentes) => { nube.oyentes = oyentes; return () => {} }),
    subirCambios: vi.fn(() => Promise.resolve()),
    subirTodo: vi.fn(() => Promise.resolve()),
  }
  return nube
}

let torneo
function Espia() {
  torneo = useTorneo()
  return null
}

const EQUIPO = { id: 'eq_a', nombre: 'Halcones', color: '#f2661c', logo: null }
const PARTIDO = { id: 'p1', jornada: 1, localId: 'eq_a', visitaId: 'eq_b', estado: 'programado' }

describe('permisos: Hincha solo mira', () => {
  it('toda acción responde solo_lectura y no toca los datos', () => {
    render(<TorneoProvider puedeEditar={false}><Espia /></TorneoProvider>)
    const r = torneo.acciones.crearEquipo({ nombre: 'Halcones', color: '#fff' })
    expect(r).toEqual({ ok: false, error: 'solo_lectura' })
    expect(leer('equipos', [])).toHaveLength(0)
  })

  it('en Equipos no aparecen los botones de edición', () => {
    guardar('equipos', [EQUIPO])
    guardar('jugadores', [{ id: 'j1', equipoId: 'eq_a', nombre: 'Juan', camiseta: 4, federado: true, capitan: false }])
    render(<TorneoProvider puedeEditar={false}><Equipos /></TorneoProvider>)
    expect(screen.getByRole('heading', { name: 'Halcones' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Nuevo equipo' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Editar equipo' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Agregar jugador' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Editar Juan' })).toBeNull()
    expect(screen.getByLabelText('Federado: Juan').disabled).toBe(true)
  })
})

describe('sincronización con la nube', () => {
  it('la carga inicial de la nube reemplaza a la local y se guarda como copia', () => {
    const nube = nubeFalsa()
    render(<TorneoProvider nube={nube}><Espia /></TorneoProvider>)
    act(() => nube.oyentes.alInicial({ vacia: false, equipos: [EQUIPO], jugadores: [], partidos: [PARTIDO] }))
    expect(torneo.estado.equipos).toEqual([EQUIPO])
    expect(leer('partidos')).toEqual([PARTIDO])
  })

  it('un partido que cambia en otro dispositivo se actualiza solo', () => {
    const nube = nubeFalsa()
    render(<TorneoProvider nube={nube}><Espia /></TorneoProvider>)
    act(() => nube.oyentes.alInicial({ vacia: false, equipos: [EQUIPO], jugadores: [], partidos: [PARTIDO] }))
    const enJuego = { ...PARTIDO, estado: 'en_juego' }
    act(() => nube.oyentes.alCambiar({ partidos: { cambiados: [enJuego], borrados: [] } }))
    expect(torneo.estado.partidos).toEqual([enJuego])
    act(() => nube.oyentes.alCambiar({ partidos: { cambiados: [], borrados: ['p1'] } }))
    expect(torneo.estado.partidos).toEqual([])
  })

  it('cada cambio de la Mesa se sube con el estado anterior y el nuevo', () => {
    const nube = nubeFalsa()
    render(<TorneoProvider nube={nube}><Espia /></TorneoProvider>)
    act(() => nube.oyentes.alInicial({ vacia: false, equipos: [], jugadores: [], partidos: [] }))
    act(() => { torneo.acciones.crearEquipo({ nombre: 'Halcones', color: '#fff' }) })
    expect(nube.subirCambios).toHaveBeenCalledTimes(1)
    const [antes, despues] = nube.subirCambios.mock.calls[0]
    expect(antes.equipos).toHaveLength(0)
    expect(despues.equipos[0].nombre).toBe('Halcones')
  })

  it('con la nube vacía, el Hincha ve el torneo vacío sin borrar la copia local', () => {
    guardar('equipos', [EQUIPO])
    const nube = nubeFalsa()
    render(<TorneoProvider nube={nube} puedeEditar={false}><Espia /></TorneoProvider>)
    act(() => nube.oyentes.alInicial({ vacia: true, equipos: [], jugadores: [], partidos: [] }))
    expect(torneo.estado.equipos).toEqual([])
    expect(leer('equipos')).toEqual([EQUIPO])
    expect(torneo.sincro.vacia).toBe(true)
  })

  it('con la nube vacía, la Mesa conserva lo de su navegador y lo puede subir', async () => {
    guardar('equipos', [EQUIPO])
    const nube = nubeFalsa()
    render(<TorneoProvider nube={nube}><Espia /></TorneoProvider>)
    act(() => nube.oyentes.alInicial({ vacia: true, equipos: [], jugadores: [], partidos: [] }))
    expect(torneo.estado.equipos).toEqual([EQUIPO])
    let r
    await act(async () => { r = await torneo.acciones.subirTodoALaNube() })
    expect(r.ok).toBe(true)
    expect(nube.subirTodo).toHaveBeenCalledWith(expect.objectContaining({ equipos: [EQUIPO] }))
    expect(torneo.sincro.vacia).toBe(false)
  })
})

describe('pantalla de entrada', () => {
  function sesionFalsa({ contrasenaCorrecta = 'clave' } = {}) {
    let avisar = () => {}
    return {
      escucharSesion: (cb) => { avisar = cb; cb(false); return () => {} },
      ingresarMesa: vi.fn(async (c) => {
        if (c !== contrasenaCorrecta) return { ok: false, error: 'contrasena_incorrecta' }
        avisar(true)
        return { ok: true }
      }),
      salirMesa: vi.fn(async () => avisar(false)),
    }
  }
  let sesion
  function EspiaSesion() {
    sesion = useSesion()
    return null
  }
  const abrir = (nube, ruta = '/') => render(
    <MemoryRouter initialEntries={[ruta]}><SesionProvider nube={nube}><Entrada /><EspiaSesion /></SesionProvider></MemoryRouter>,
  )

  it('el link de hinchas entra directo como Hincha y lo recuerda', () => {
    abrir(sesionFalsa(), '/hincha')
    expect(sesion.rol).toBe('hincha')
    expect(localStorage.getItem('bonanza-pref:rol')).toBe('hincha')
  })

  it('el link de hinchas no le saca la sesión a la Mesa', () => {
    abrir({ ...sesionFalsa(), escucharSesion: (cb) => { cb(true); return () => {} } }, '/hincha')
    expect(sesion.rol).toBe('mesa')
  })

  it('Hincha entra sin contraseña y se recuerda', async () => {
    const u = userEvent.setup()
    abrir(sesionFalsa())
    expect(sesion.rol).toBe(null)
    await u.click(screen.getByRole('button', { name: /Hincha/ }))
    expect(sesion.rol).toBe('hincha')
    expect(sesion.puedeEditar).toBe(false)
    expect(localStorage.getItem('bonanza-pref:rol')).toBe('hincha')
  })

  it('Mesa con contraseña incorrecta muestra el error y no entra', async () => {
    const u = userEvent.setup()
    const nube = sesionFalsa()
    abrir(nube)
    await u.click(screen.getByRole('button', { name: /Mesa/ }))
    await u.type(screen.getByLabelText('Contraseña de la Mesa'), 'mal')
    await u.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/no es correcta/)
    expect(sesion.rol).toBe(null)
  })

  it('Mesa con la contraseña correcta puede editar; al salir vuelve a la entrada', async () => {
    const u = userEvent.setup()
    const nube = sesionFalsa()
    abrir(nube)
    await u.click(screen.getByRole('button', { name: /Mesa/ }))
    await u.type(screen.getByLabelText('Contraseña de la Mesa'), 'clave')
    await u.click(screen.getByRole('button', { name: 'Ingresar' }))
    await waitFor(() => expect(sesion.rol).toBe('mesa'))
    expect(sesion.puedeEditar).toBe(true)
    await act(async () => { await sesion.salir() })
    expect(nube.salirMesa).toHaveBeenCalled()
    expect(sesion.rol).toBe(null)
  })
})
