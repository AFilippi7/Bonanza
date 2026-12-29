import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { vigilarActualizaciones, CADA_MS } from '../utils/actualizacion.js'

const html = (version) => `<script type="module" crossorigin src="./assets/index-${version}.js"></script>`
const publicado = (version) => vi.fn(async () => ({ ok: true, text: async () => html(version) }))

function ver(estado) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => estado })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('actualización de la página', () => {
  let recargar
  let cortar

  beforeEach(() => {
    vi.useFakeTimers()
    document.head.innerHTML = '<script type="module" src="./assets/index-vieja.js"></script>'
    ver('visible')
    recargar = vi.fn()
  })

  afterEach(() => {
    cortar()
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const empezar = (fetch) => {
    vi.stubGlobal('fetch', fetch)
    cortar = vigilarActualizaciones(recargar)
  }
  const pasar = (ms) => vi.advanceTimersByTimeAsync(ms)

  it('recarga sola cuando se publicó una versión nueva', async () => {
    empezar(publicado('nueva'))
    await pasar(CADA_MS)
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('con la misma versión y a la vista no recarga', async () => {
    empezar(publicado('vieja'))
    await pasar(CADA_MS * 3)
    expect(recargar).not.toHaveBeenCalled()
  })

  it('recarga al volver después de 5 minutos, no después de un momento', async () => {
    empezar(publicado('vieja'))
    ver('hidden')
    await pasar(60_000)
    ver('visible')
    await pasar(0)
    expect(recargar).not.toHaveBeenCalled()
    ver('hidden')
    await pasar(CADA_MS)
    ver('visible')
    await pasar(0)
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('sin conexión no recarga', async () => {
    empezar(vi.fn(async () => { throw new Error('offline') }))
    ver('hidden')
    await pasar(CADA_MS)
    ver('visible')
    await pasar(0)
    expect(recargar).not.toHaveBeenCalled()
  })

  it('no recarga mientras se está escribiendo', async () => {
    document.body.innerHTML = '<input />'
    document.querySelector('input').focus()
    empezar(publicado('nueva'))
    await pasar(CADA_MS)
    expect(recargar).not.toHaveBeenCalled()
  })
})
