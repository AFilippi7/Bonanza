import { describe, it, expect } from 'vitest'
import {
  estadoVacio, crearEquipo, editarEquipo, eliminarEquipo,
  agregarJugador, editarJugador, definirCapitan, eliminarJugador,
  resumenPlantel, jugadoresDe, textoError,
} from '../services/equipos.js'
import { TORNEO, PLANTEL } from '../config/reglas.js'

// Atajos para armar situaciones de prueba
function conEquipo(nombre = 'Halcones') {
  const r = crearEquipo(estadoVacio(), { nombre })
  return { estado: r.estado, equipoId: r.equipo.id }
}
function conJugadores(cantidad, { federados = 0 } = {}) {
  let { estado, equipoId } = conEquipo()
  for (let i = 1; i <= cantidad; i++) {
    const r = agregarJugador(estado, equipoId, { camiseta: i, nombre: `Jugador ${i}`, federado: i <= federados })
    estado = r.estado
  }
  return { estado, equipoId }
}

describe('equipos', () => {
  it('crea un equipo con nombre limpio y color por defecto', () => {
    const r = crearEquipo(estadoVacio(), { nombre: '  Halcones  ' })
    expect(r.ok).toBe(true)
    expect(r.equipo.nombre).toBe('Halcones')
    expect(r.equipo.logo).toBeNull()
    expect(r.estado.equipos).toHaveLength(1)
  })

  it('no modifica el estado original', () => {
    const inicial = estadoVacio()
    crearEquipo(inicial, { nombre: 'Halcones' })
    expect(inicial.equipos).toHaveLength(0)
  })

  it('rechaza nombre vacío y nombre repetido sin importar mayúsculas', () => {
    const { estado } = conEquipo('Halcones')
    expect(crearEquipo(estado, { nombre: '   ' })).toEqual({ ok: false, error: 'nombre_vacio' })
    expect(crearEquipo(estado, { nombre: 'HALCONES' })).toEqual({ ok: false, error: 'nombre_repetido' })
  })

  it('respeta el máximo de equipos (se puede sumar un 8° pero no un 9°)', () => {
    let estado = estadoVacio()
    for (let i = 1; i <= TORNEO.maxEquipos; i++) {
      const r = crearEquipo(estado, { nombre: `Equipo ${i}` })
      expect(r.ok).toBe(true)
      estado = r.estado
    }
    expect(crearEquipo(estado, { nombre: 'Equipo extra' })).toEqual({ ok: false, error: 'maximo_equipos' })
  })

  it('edita nombre, color y logo; permite conservar el propio nombre', () => {
    const { estado, equipoId } = conEquipo('Halcones')
    const r = editarEquipo(estado, equipoId, { nombre: 'Halcones', color: '#ffffff', logo: 'data:x' })
    expect(r.ok).toBe(true)
    expect(r.equipo).toMatchObject({ color: '#ffffff', logo: 'data:x' })
    expect(editarEquipo(estado, 'nada', {}).error).toBe('equipo_inexistente')
  })

  it('no deja renombrar a un nombre que ya usa otro equipo', () => {
    let { estado } = conEquipo('Halcones')
    const segundo = crearEquipo(estado, { nombre: 'Titanes' })
    expect(editarEquipo(segundo.estado, segundo.equipo.id, { nombre: 'halcones' }).error).toBe('nombre_repetido')
  })

  it('eliminar un equipo borra también sus jugadores', () => {
    const { estado, equipoId } = conJugadores(6)
    const r = eliminarEquipo(estado, equipoId)
    expect(r.estado.equipos).toHaveLength(0)
    expect(r.estado.jugadores).toHaveLength(0)
  })
})

describe('jugadores: validaciones', () => {
  it('agrega un jugador válido', () => {
    const { estado, equipoId } = conEquipo()
    const r = agregarJugador(estado, equipoId, { camiseta: '7', nombre: ' Lucas ', federado: false })
    expect(r.ok).toBe(true)
    expect(r.jugador).toMatchObject({ camiseta: 7, nombre: 'Lucas', federado: false, capitan: false })
  })

  it('exige nombre y camiseta válida', () => {
    const { estado, equipoId } = conEquipo()
    expect(agregarJugador(estado, equipoId, { camiseta: 5, nombre: '' }).error).toBe('jugador_nombre_vacio')
    for (const camiseta of ['', null, undefined, 'abc', 1.5, -1, PLANTEL.camiseta.max + 1]) {
      expect(agregarJugador(estado, equipoId, { camiseta, nombre: 'X' }).error).toBe('camiseta_invalida')
    }
    expect(agregarJugador(estado, equipoId, { camiseta: 0, nombre: 'X' }).ok).toBe(true)
  })

  it('no repite camiseta dentro del equipo, pero sí entre equipos', () => {
    const { estado, equipoId } = conJugadores(1) // camiseta 1
    expect(agregarJugador(estado, equipoId, { camiseta: 1, nombre: 'Otro' }).error).toBe('camiseta_repetida')

    const otro = crearEquipo(estado, { nombre: 'Titanes' })
    expect(agregarJugador(otro.estado, otro.equipo.id, { camiseta: 1, nombre: 'Otro' }).ok).toBe(true)
  })

  it('permite como máximo 3 federados por equipo', () => {
    const { estado, equipoId } = conJugadores(4, { federados: 3 })
    expect(agregarJugador(estado, equipoId, { camiseta: 20, nombre: 'Cuarto', federado: true }).error).toBe('maximo_federados')
    expect(agregarJugador(estado, equipoId, { camiseta: 20, nombre: 'Cuarto', federado: false }).ok).toBe(true)
  })

  it('no deja marcar un cuarto federado al editar, pero sí desmarcar', () => {
    const { estado } = conJugadores(4, { federados: 3 })
    const cuarto = estado.jugadores[3]
    expect(editarJugador(estado, cuarto.id, { federado: true }).error).toBe('maximo_federados')
    const primero = estado.jugadores[0]
    expect(editarJugador(estado, primero.id, { federado: false }).ok).toBe(true)
  })

  it('el federado ya cargado no cuenta contra sí mismo al editar otros datos', () => {
    const { estado } = conJugadores(3, { federados: 3 })
    const r = editarJugador(estado, estado.jugadores[0].id, { nombre: 'Nuevo nombre' })
    expect(r.ok).toBe(true)
  })

  it('respeta el máximo de jugadores por plantel', () => {
    const { estado, equipoId } = conJugadores(PLANTEL.maxJugadores)
    expect(agregarJugador(estado, equipoId, { camiseta: 99, nombre: 'Sobra' }).error).toBe('maximo_jugadores')
  })

  it('editar la camiseta controla repetidas, pero permite quedarse con la propia', () => {
    const { estado } = conJugadores(2)
    const [a, b] = estado.jugadores
    expect(editarJugador(estado, b.id, { camiseta: a.camiseta }).error).toBe('camiseta_repetida')
    expect(editarJugador(estado, b.id, { camiseta: b.camiseta }).ok).toBe(true)
  })

  it('rechaza jugadores de equipos o ids inexistentes', () => {
    const { estado } = conEquipo()
    expect(agregarJugador(estado, 'nada', { camiseta: 1, nombre: 'X' }).error).toBe('equipo_inexistente')
    expect(editarJugador(estado, 'nada', {}).error).toBe('jugador_inexistente')
    expect(eliminarJugador(estado, 'nada').error).toBe('jugador_inexistente')
  })
})

describe('capitán', () => {
  it('hay un solo capitán por equipo', () => {
    const { estado } = conJugadores(3)
    const [a, b] = estado.jugadores
    const conA = definirCapitan(estado, a.id).estado
    const conB = definirCapitan(conA, b.id).estado
    expect(conB.jugadores.filter((j) => j.capitan)).toHaveLength(1)
    expect(conB.jugadores.find((j) => j.capitan).id).toBe(b.id)
  })

  it('agregar un jugador capitán desplaza al anterior', () => {
    const { estado, equipoId } = conJugadores(2)
    const conCapitan = definirCapitan(estado, estado.jugadores[0].id).estado
    const r = agregarJugador(conCapitan, equipoId, { camiseta: 50, nombre: 'Nuevo', capitan: true })
    expect(jugadoresDe(r.estado, equipoId).filter((j) => j.capitan).map((j) => j.nombre)).toEqual(['Nuevo'])
  })

  it('el capitán de un equipo no afecta a otro equipo', () => {
    let { estado } = conJugadores(2)
    const otro = crearEquipo(estado, { nombre: 'Titanes' })
    const j = agregarJugador(otro.estado, otro.equipo.id, { camiseta: 1, nombre: 'Capi', capitan: true })
    const conCapitanEnPrimero = definirCapitan(j.estado, estado.jugadores[0].id).estado
    expect(conCapitanEnPrimero.jugadores.filter((x) => x.capitan)).toHaveLength(2)
  })
})

describe('resumen del plantel', () => {
  it('cuenta jugadores, federados y capitán', () => {
    const { estado, equipoId } = conJugadores(6, { federados: 2 })
    const conCapitan = definirCapitan(estado, estado.jugadores[2].id).estado
    const r = resumenPlantel(conCapitan, equipoId)
    expect(r).toMatchObject({ total: 6, federados: 2, puedeJugar: true, faltanParaJugar: 0, lugaresLibres: PLANTEL.maxJugadores - 6 })
    expect(r.capitan.nombre).toBe('Jugador 3')
  })

  it('avisa cuántos jugadores faltan para poder jugar', () => {
    const { estado, equipoId } = conJugadores(3)
    expect(resumenPlantel(estado, equipoId)).toMatchObject({ puedeJugar: false, faltanParaJugar: PLANTEL.minJugadores - 3 })
  })
})

describe('mensajes', () => {
  it('cada error tiene un texto legible', () => {
    expect(textoError('maximo_federados')).toContain('3')
    expect(textoError('codigo_raro')).toBe('No se pudo completar la acción.')
  })
})
