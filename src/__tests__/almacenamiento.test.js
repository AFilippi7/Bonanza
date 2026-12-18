import { describe, it, expect, beforeEach } from 'vitest'
import {
  leer, guardar, borrar, listarClaves, limpiarTodo, exportarTodo, importarTodo,
} from '../storage/almacenamiento.js'

beforeEach(() => {
  localStorage.clear()
})

describe('almacenamiento: lectura y escritura', () => {
  it('guarda y lee objetos con prefijo bonanza:', () => {
    expect(guardar('equipos', [{ id: 'e1', nombre: 'Halcones' }]).ok).toBe(true)
    expect(leer('equipos')).toEqual([{ id: 'e1', nombre: 'Halcones' }])
    expect(localStorage.getItem('bonanza:equipos')).not.toBeNull()
  })

  it('devuelve el valor por defecto si la clave no existe', () => {
    expect(leer('inexistente', [])).toEqual([])
    expect(leer('inexistente')).toBeNull()
  })

  it('devuelve el valor por defecto si el dato está dañado', () => {
    localStorage.setItem('bonanza:roto', '{no es json')
    expect(leer('roto', 'seguro')).toBe('seguro')
  })

  it('borra una clave', () => {
    guardar('a', 1)
    borrar('a')
    expect(leer('a')).toBeNull()
  })

  it('lista solo las claves del torneo, sin prefijo', () => {
    guardar('equipos', [])
    guardar('partidos', [])
    localStorage.setItem('otra-app:datos', '1')
    expect(listarClaves()).toEqual(['equipos', 'partidos'])
  })

  it('limpiarTodo no toca datos de otras apps', () => {
    guardar('equipos', [])
    localStorage.setItem('otra-app:datos', '1')
    limpiarTodo()
    expect(listarClaves()).toEqual([])
    expect(localStorage.getItem('otra-app:datos')).toBe('1')
  })

  it('informa si no hay espacio', () => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (clave) {
      if (clave === 'bonanza:grande') {
        const e = new Error('lleno')
        e.name = 'QuotaExceededError'
        throw e
      }
      return original.apply(this, arguments)
    }
    try {
      expect(guardar('grande', 'x')).toEqual({ ok: false, error: 'sin_espacio' })
    } finally {
      Storage.prototype.setItem = original
    }
  })
})

describe('almacenamiento: respaldo', () => {
  it('exporta e importa y vuelve a los mismos datos', () => {
    guardar('equipos', [{ id: 'e1' }])
    guardar('partidos', [{ id: 'p1' }])
    const respaldo = exportarTodo()
    expect(respaldo.app).toBe('torneo-bonanza')

    limpiarTodo()
    expect(listarClaves()).toEqual([])

    expect(importarTodo(respaldo).ok).toBe(true)
    expect(leer('equipos')).toEqual([{ id: 'e1' }])
    expect(leer('partidos')).toEqual([{ id: 'p1' }])
  })

  it('rechaza archivos que no son del torneo sin tocar los datos', () => {
    guardar('equipos', [{ id: 'e1' }])
    expect(importarTodo({ app: 'otra-cosa', datos: {} })).toEqual({ ok: false, error: 'archivo_invalido' })
    expect(importarTodo(null).ok).toBe(false)
    expect(leer('equipos')).toEqual([{ id: 'e1' }])
  })

  it('rechaza respaldos de una versión más nueva', () => {
    const r = importarTodo({ app: 'torneo-bonanza', versionEsquema: 999, datos: {} })
    expect(r).toEqual({ ok: false, error: 'version_no_soportada' })
  })

  it('importar reemplaza lo que había antes', () => {
    guardar('viejo', 1)
    importarTodo({ app: 'torneo-bonanza', versionEsquema: 1, datos: { nuevo: 2 } })
    expect(leer('viejo')).toBeNull()
    expect(leer('nuevo')).toBe(2)
  })
})
