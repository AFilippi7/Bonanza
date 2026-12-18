import { describe, it, expect } from 'vitest'
import { formatearReloj, leerReloj } from '../utils/formato.js'
import { crearId } from '../utils/ids.js'

describe('formato', () => {
  it('formatea el reloj como mm:ss', () => {
    expect(formatearReloj(600)).toBe('10:00')
    expect(formatearReloj(624)).toBe('10:24')
    expect(formatearReloj(5)).toBe('00:05')
    expect(formatearReloj(-3)).toBe('00:00')
  })

  it('lee el reloj escrito a mano', () => {
    expect(leerReloj('10:24')).toBe(624)
    expect(leerReloj('0:05')).toBe(5)
    expect(leerReloj('10:75')).toBeNull()
    expect(leerReloj('abc')).toBeNull()
  })


  it('crea ids distintos', () => {
    expect(crearId('eq')).not.toBe(crearId('eq'))
    expect(crearId('eq').startsWith('eq_')).toBe(true)
  })
})

import { formatearFecha, esFechaValida } from '../utils/formato.js'
describe('formato de fecha', () => {
  it('muestra día y mes en español', () => {
    const texto = formatearFecha('2026-12-12')
    expect(texto).toMatch(/12/)
    expect(texto.toLowerCase()).toMatch(/dic/)
  })
  it('devuelve vacío si la fecha no es válida', () => {
    expect(formatearFecha('')).toBe('')
    expect(formatearFecha('12/12/2026')).toBe('')
    expect(formatearFecha(undefined)).toBe('')
  })
})

describe('validación de fechas', () => {
  it('acepta solo fechas reales con formato AAAA-MM-DD', () => {
    expect(esFechaValida('2026-12-05')).toBe(true)
    expect(esFechaValida('2026-02-30')).toBe(false)
    expect(esFechaValida('05/12/2026')).toBe(false)
    expect(esFechaValida(undefined)).toBe(false)
  })
})
