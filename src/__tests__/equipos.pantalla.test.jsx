import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TorneoProvider } from '../context/TorneoContext.jsx'
import Equipos from '../pages/Equipos.jsx'
import { leer } from '../storage/almacenamiento.js'
import { PLANTEL } from '../config/reglas.js'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const abrir = () => render(<TorneoProvider><Equipos /></TorneoProvider>)

async function crearEquipo(usuario, nombre) {
  await usuario.click(screen.getByRole('button', { name: 'Nuevo equipo' }))
  await usuario.type(screen.getByLabelText('Nombre del equipo'), nombre)
  await usuario.click(screen.getByRole('button', { name: 'Crear equipo' }))
}

async function agregarJugador(usuario, camiseta, nombre, { federado = false } = {}) {
  await usuario.type(screen.getByLabelText('Camiseta'), String(camiseta))
  await usuario.type(screen.getByLabelText('Nombre del jugador'), nombre)
  if (federado) await usuario.click(screen.getByLabelText('Federado'))
  await usuario.click(screen.getByRole('button', { name: 'Agregar jugador' }))
}

describe('pantalla de equipos', () => {
  it('sin equipos invita a crear el primero', () => {
    abrir()
    expect(screen.getByText(/Todavía no hay equipos/)).toBeTruthy()
  })

  it('crea un equipo, lo muestra y lo guarda en el navegador', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    expect(screen.getByRole('heading', { name: 'Halcones' })).toBeTruthy()
    expect(screen.getByText('1 de 8 equipos cargados.')).toBeTruthy()
    expect(leer('equipos')[0].nombre).toBe('Halcones')
  })

  it('avisa si el nombre del equipo ya existe', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    await crearEquipo(u, 'halcones')
    expect((await screen.findByRole('alert')).textContent).toMatch(/Ya existe un equipo/)
  })

  it('carga jugadores y deja el formulario listo para el siguiente', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    await agregarJugador(u, 4, 'Martín Pérez')
    await agregarJugador(u, 7, 'Lucas Gómez')
    expect(screen.getByText('Martín Pérez')).toBeTruthy()
    expect(screen.getByText(`Jugadores: 2 de ${PLANTEL.maxJugadores}`)).toBeTruthy()
    expect(screen.getByLabelText('Camiseta').value).toBe('')
    expect(leer('jugadores')).toHaveLength(2)
  })

  it('no deja cargar un cuarto federado y explica por qué', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    for (let i = 1; i <= 3; i++) await agregarJugador(u, i, `Fed ${i}`, { federado: true })
    expect(screen.getByText('Federados: 3 de 3')).toBeTruthy()

    await agregarJugador(u, 9, 'Cuarto Fed', { federado: true })
    expect((await screen.findByRole('alert')).textContent).toMatch(/máximo 3 jugadores federados/)
    expect(screen.queryByText('Cuarto Fed')).toBeNull()
  })

  it('no deja marcar federado a un jugador cuando ya hay 3', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    for (let i = 1; i <= 3; i++) await agregarJugador(u, i, `Fed ${i}`, { federado: true })
    await agregarJugador(u, 9, 'Común')

    await u.click(screen.getByLabelText('Federado: Común'))
    expect((await screen.findByRole('alert')).textContent).toMatch(/máximo 3 jugadores federados/)
    expect(screen.getByLabelText('Federado: Común').checked).toBe(false)
  })

  it('rechaza camisetas repetidas', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    await agregarJugador(u, 10, 'Uno')
    await agregarJugador(u, 10, 'Dos')
    expect((await screen.findByRole('alert')).textContent).toMatch(/ya usa esa camiseta/)
  })

  it('el capitán es uno solo', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    await agregarJugador(u, 1, 'Uno')
    await agregarJugador(u, 2, 'Dos')

    await u.click(screen.getByLabelText('Capitán: Uno'))
    expect(screen.getByText('Capitán: Uno')).toBeTruthy() // resumen
    await u.click(screen.getByLabelText('Capitán: Dos'))
    expect(screen.getByLabelText('Capitán: Uno').checked).toBe(false)
    expect(screen.getByLabelText('Capitán: Dos').checked).toBe(true)
  })

  it('edita el nombre y la camiseta de un jugador', async () => {
    const u = userEvent.setup()
    abrir()
    await crearEquipo(u, 'Halcones')
    await agregarJugador(u, 5, 'Nico')
    await u.click(screen.getByRole('button', { name: 'Editar Nico' }))
    const nombre = screen.getByLabelText('Editar nombre')
    await u.clear(nombre)
    await u.type(nombre, 'Nicolás Ruiz')
    await u.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByText('Nicolás Ruiz')).toBeTruthy()
    expect(leer('jugadores')[0].nombre).toBe('Nicolás Ruiz')
  })
})
