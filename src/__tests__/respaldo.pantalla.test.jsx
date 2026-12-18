import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import { TorneoProvider, useTorneo } from '../context/TorneoContext.jsx'
import Respaldo from '../components/Respaldo.jsx'
import { exportarTodo, limpiarTodo } from '../storage/almacenamiento.js'
import { estadoVacio, crearEquipo } from '../services/equipos.js'
import { guardar } from '../storage/almacenamiento.js'

function Lista() {
  const { estado } = useTorneo()
  return <ul aria-label="Equipos cargados">{estado.equipos.map((e) => <li key={e.id}>{e.nombre}</li>)}</ul>
}

// Un respaldo con un equipo llamado "Halcones"
function respaldoConEquipo() {
  const r = crearEquipo(estadoVacio(), { nombre: 'Halcones' })
  return {
    app: 'torneo-bonanza',
    versionEsquema: exportarTodo().versionEsquema,
    datos: { equipos: r.estado.equipos, jugadores: r.estado.jugadores, partidos: r.estado.partidos },
  }
}

describe('restaurar respaldo', () => {
  beforeEach(() => {
    limpiarTodo()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    limpiarTodo()
  })

  it('muestra los datos del respaldo sin recargar la página', async () => {
    render(<TorneoProvider><Respaldo /><Lista /></TorneoProvider>)
    expect(screen.getByRole('list', { name: 'Equipos cargados' }).children).toHaveLength(0)

    const texto = JSON.stringify(respaldoConEquipo())
    const archivo = new File([texto], 'respaldo.json', { type: 'application/json' })
    // jsdom no implementa File.text(); en el navegador sí existe
    if (!archivo.text) archivo.text = async () => texto
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [archivo] } })

    expect(await screen.findByText('Respaldo restaurado.')).toBeTruthy()
    expect(screen.getByText('Halcones')).toBeTruthy()
  })

  it('no toca lo que se ve si el archivo no sirve', async () => {
    guardar('equipos', crearEquipo(estadoVacio(), { nombre: 'Titanes' }).estado.equipos)
    render(<TorneoProvider><Respaldo /><Lista /></TorneoProvider>)
    const archivo = new File(['{"otra":"cosa"}'], 'malo.json', { type: 'application/json' })
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [archivo] } })

    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/no es un respaldo/))
    expect(screen.queryByText('Halcones')).toBeNull()
  })
})
