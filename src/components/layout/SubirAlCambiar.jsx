import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Al cambiar de pestaña (ruta), la página nueva arranca desde arriba. */
export default function SubirAlCambiar() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    } catch {
      // jsdom no implementa scrollTo: en los tests no hace falta
    }
  }, [pathname])
  return null
}
