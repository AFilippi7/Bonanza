import { describe, it, expect } from 'vitest'
import {
  crearReloj, segundosRestantes, iniciarReloj, pausarReloj, ajustarReloj, duracionPeriodo,
} from '../games/reloj.js'

describe('reloj del partido', () => {
  it('cuarto de 10 minutos y tiempo extra de 5', () => {
    expect(duracionPeriodo(1)).toBe(600)
    expect(duracionPeriodo(4)).toBe(600)
    expect(duracionPeriodo(5)).toBe(300)
  })

  it('en pausa no avanza, aunque pase el tiempo', () => {
    const r = crearReloj(600)
    expect(segundosRestantes(r, 0)).toBe(600)
    expect(segundosRestantes(r, 999999)).toBe(600)
  })

  it('corriendo descuenta según el tiempo real transcurrido', () => {
    const r = iniciarReloj(crearReloj(600), 1000)
    expect(segundosRestantes(r, 1000)).toBe(600)
    expect(segundosRestantes(r, 11000)).toBe(590)
    expect(segundosRestantes(r, 11500)).toBe(590) // 589,5 se muestra como 590
  })

  it('pausar conserva los decimales: varias pausas no acumulan error', () => {
    let r = crearReloj(600)
    let t = 0
    for (let i = 0; i < 10; i++) {
      r = iniciarReloj(r, t)
      t += 500 // medio segundo corriendo
      r = pausarReloj(r, t)
      t += 10000 // y un rato en pausa
    }
    expect(segundosRestantes(r, t)).toBe(595) // 10 × 0,5 s = 5 s en total
  })

  it('nunca baja de cero y no arranca si ya terminó', () => {
    const r = iniciarReloj(crearReloj(10), 0)
    expect(segundosRestantes(r, 60000)).toBe(0)
    const terminado = pausarReloj(r, 60000)
    expect(iniciarReloj(terminado, 70000).corriendo).toBe(false)
  })

  it('ajustar fija el tiempo sin cambiar si corre o está en pausa', () => {
    const enPausa = ajustarReloj(crearReloj(600), 123, 0)
    expect(enPausa).toMatchObject({ base: 123, corriendo: false })
    const corriendo = ajustarReloj(iniciarReloj(crearReloj(600), 0), 100, 5000)
    expect(segundosRestantes(corriendo, 5000)).toBe(100)
    expect(segundosRestantes(corriendo, 15000)).toBe(90)
    expect(corriendo.corriendo).toBe(true)
  })

  it('funciona aunque la página se recargue: solo depende de lo guardado', () => {
    const guardado = JSON.parse(JSON.stringify(iniciarReloj(crearReloj(600), 5000)))
    expect(segundosRestantes(guardado, 65000)).toBe(540)
  })
})
