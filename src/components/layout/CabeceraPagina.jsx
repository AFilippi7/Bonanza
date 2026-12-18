import { useRef } from 'react'
import { gsap, useGSAP, puedeAnimar, revelarTitulo, dibujarLinea } from '../../utils/animaciones.js'

/**
 * Cabecera editorial de cada pantalla (mismo lenguaje que la portada):
 * etiqueta chica en mayúsculas, título grande y una línea que separa del contenido.
 * Al entrar: el título sube letra por letra, la bajada aparece y la línea se dibuja.
 */
export default function CabeceraPagina({ etiqueta, titulo, children }) {
  const raiz = useRef(null)

  useGSAP(() => {
    if (!puedeAnimar()) return
    const q = gsap.utils.selector(raiz)
    revelarTitulo(q('.cabecera-pagina__titulo')[0])
    gsap.from(q('.etiqueta-seccion, .cabecera-pagina__bajada'), {
      autoAlpha: 0, y: 14, duration: 0.7, ease: 'power3.out', stagger: 0.12, delay: 0.15,
    })
    dibujarLinea(q('.cabecera-pagina__linea')[0], { delay: 0.2 })
  }, { scope: raiz })

  return (
    <header className="cabecera-pagina" ref={raiz}>
      {etiqueta && <p className="etiqueta-seccion">{etiqueta}</p>}
      <h1 className="cabecera-pagina__titulo">{titulo}</h1>
      {children && <div className="cabecera-pagina__bajada">{children}</div>}
      <span className="cabecera-pagina__linea" aria-hidden="true" />
    </header>
  )
}
