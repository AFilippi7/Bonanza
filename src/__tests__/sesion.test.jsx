import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, act, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { TorneoProvider, useTorneo } from '../context/TorneoContext.jsx'
import { SesionProvider, useSesion } from '../context/SesionContext.jsx'
import Equipos from '../pages/Equipos.jsx'
import App from '../App.jsx'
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
    expect(screen.queryByLabelText('Federado: Juan')).toBeNull()
    expect(screen.getByText('Federado')).toBeTruthy()
    expect(screen.queryByText(/para poder jugar|Listo para jugar|^Faltan/)).toBeNull() // control de la Mesa
  })

  it('en Equipos, el hincha despliega lo que hizo un jugador en cada partido', async () => {
    const u = userEvent.setup()
    guardar('equipos', [EQUIPO, { id: 'eq_b', nombre: 'Titanes', color: '#fff', logo: null }])
    guardar('jugadores', [
      { id: 'j1', equipoId: 'eq_a', nombre: 'Juan', camiseta: 4, federado: false, capitan: false },
      { id: 'j2', equipoId: 'eq_a', nombre: 'Pedro', camiseta: 5, federado: false, capitan: false },
    ])
    const jugado = (id, jornada, puntos, extra = {}) => ({ id, jornada, localId: 'eq_b', visitaId: 'eq_a', fecha: '', hora: '',
      estado: 'finalizado', marcador: { local: 30, visita: 41 }, planilla: [{ jugadorId: 'j1', puntos, triples: 1, faltas: 2 }], ...extra })
    guardar('partidos', [jugado('p2', 2, 8), jugado('p1', 1, 5), jugado('p3', 3, 50, { estado: 'en_revision' })])
    render(<TorneoProvider puedeEditar={false}><Equipos /></TorneoProvider>)

    const ficha = screen.getByRole('button', { name: /Juan/ })
    expect(ficha.textContent).toMatch(/2 Partidos.*2 Triples.*13 Puntos/) // el partido sin finalizar no suma
    expect(ficha.textContent).not.toMatch(/falta/i) // las faltas van solo en el detalle
    expect(ficha.getAttribute('aria-expanded')).toBe('false')
    await u.click(ficha)
    const filas = [...screen.getByRole('list', { name: 'Partidos de Juan' }).children].map((f) => f.textContent)
    expect(filas).toHaveLength(2)
    expect(filas[0]).toMatch(/vs\. Titanes.*Jornada 1.*Ganó 41-30.*5 puntos.*1 triple.*2 faltas/)
    expect(filas[1]).toMatch(/Jornada 2.*8 puntos/)
    expect(screen.queryByRole('button', { name: /Pedro/ })).toBeNull() // sin nada cargado no hay qué desplegar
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

describe('ingreso', () => {
  function sesionFalsa({ contrasenaCorrecta = 'clave', ingresada = false } = {}) {
    let avisar = () => {}
    return {
      escucharSesion: (cb) => { avisar = cb; cb(ingresada); return () => {} },
      ingresarMesa: vi.fn(async (c) => {
        if (c !== contrasenaCorrecta) return { ok: false, error: 'contrasena_incorrecta' }
        avisar(true)
        return { ok: true }
      }),
      salirMesa: vi.fn(async () => avisar(false)),
    }
  }
  function TorneoSegunSesion({ children }) {
    return <TorneoProvider puedeEditar={useSesion().puedeEditar}>{children}</TorneoProvider>
  }
  const abrir = (nube, ruta = '/') => render(
    <MemoryRouter initialEntries={[ruta]}>
      <SesionProvider nube={nube}><TorneoSegunSesion><App /></TorneoSegunSesion></SesionProvider>
    </MemoryRouter>,
  )
  const portada = () => screen.queryByRole('banner')
  const campo = () => screen.queryByLabelText('Contraseña de la Mesa')
  const salir = () => screen.queryByRole('button', { name: 'Salir' })

  it.each(['/', '/hincha'])('%s entra directo como Hincha, sin rastros del ingreso de la Mesa', (ruta) => {
    const { container } = abrir(sesionFalsa(), ruta)
    expect(portada()).toBeTruthy()
    expect(campo()).toBe(null)
    expect(salir()).toBe(null)
    expect(screen.queryByRole('button', { name: /Respaldo/ })).toBe(null)
    expect(container.querySelector('a[href*="mesa"]')).toBe(null)
  })

  it('en /mesa, una contraseña incorrecta muestra el error y no entra', async () => {
    const u = userEvent.setup()
    abrir(sesionFalsa(), '/mesa')
    await u.type(campo(), 'mal')
    await u.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/no es correcta/)
    expect(portada()).toBe(null)
  })

  it('en /mesa, la contraseña correcta lleva a la portada como Mesa; al salir queda como Hincha', async () => {
    const u = userEvent.setup()
    const nube = sesionFalsa()
    abrir(nube, '/mesa')
    await u.type(campo(), 'clave')
    await u.click(screen.getByRole('button', { name: 'Ingresar' }))
    await waitFor(() => expect(salir()).toBeTruthy())
    expect(campo()).toBe(null)
    await u.click(salir())
    expect(nube.salirMesa).toHaveBeenCalled()
    await waitFor(() => expect(salir()).toBe(null))
    expect(portada()).toBeTruthy()
    expect(campo()).toBe(null)
  })

  it.each(['/', '/hincha', '/mesa'])('%s no le saca la sesión a la Mesa ya ingresada', (ruta) => {
    abrir(sesionFalsa({ ingresada: true }), ruta)
    expect(salir()).toBeTruthy()
    expect(campo()).toBe(null)
  })
})
