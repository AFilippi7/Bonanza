// Para que nadie se quede mirando una pestaña vieja. Los resultados ya llegan solos (Firestore
// en tiempo real); esto recarga la página en dos casos:
//   1. se vuelve a ella después de un buen rato en segundo plano;
//   2. se publicó una versión nueva mientras estaba abierta.
import { useEffect } from 'react'

export const CADA_MS = 5 * 60 * 1000

/** El archivo principal que nombra un index.html: cambia con cada publicación. */
export const versionDe = (html) => html.match(/assets\/index-[\w-]+\.js/)?.[0] ?? null

const escribiendo = () => Boolean(document.activeElement?.matches('input, textarea, select'))

/** Vigila la página. `alRecargar` es lo que la recarga. Devuelve la función para dejar de vigilar. */
export function vigilarActualizaciones(alRecargar) {
  const actual = versionDe(document.querySelector('script[type="module"][src]')?.getAttribute('src') ?? '')
  let ocultaDesde = null

  // `siempre`: recarga aunque la versión sea la misma. Sin conexión no recarga nunca:
  // primero tiene que poder bajar el index.html.
  async function revisar(siempre) {
    if (escribiendo()) return
    try {
      const respuesta = await fetch(`${import.meta.env.BASE_URL}index.html?t=${Date.now()}`, { cache: 'no-store' })
      if (!respuesta.ok) return
      const nueva = versionDe(await respuesta.text())
      if (siempre || (actual && nueva && nueva !== actual)) alRecargar()
    } catch {
      // sin conexión: se deja la página como está
    }
  }

  const alCambiarVisibilidad = () => {
    if (document.visibilityState === 'hidden') {
      ocultaDesde = Date.now()
      return
    }
    const rato = ocultaDesde === null ? 0 : Date.now() - ocultaDesde
    ocultaDesde = null
    revisar(rato >= CADA_MS)
  }

  document.addEventListener('visibilitychange', alCambiarVisibilidad)
  const reloj = setInterval(() => {
    if (document.visibilityState === 'visible') revisar(false)
  }, CADA_MS)

  return () => {
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    clearInterval(reloj)
  }
}

/** Solo para el hincha: a la Mesa nunca se le recarga la página. */
export function useActualizacion(activa) {
  useEffect(() => (activa ? vigilarActualizaciones(() => window.location.reload()) : undefined), [activa])
}
