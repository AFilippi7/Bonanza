import { useRef, useState } from 'react'
import { gsap, useGSAP, puedeAnimar } from '../../utils/animaciones.js'

/**
 * Tarjeta grande para un dato que importa (puntero, máximo goleador...).
 * `principal` la pinta en naranja, como el héroe de la portada.
 * Al entrar en pantalla, la cifra cuenta desde 0 hasta su valor.
 */
export default function Destacado({ etiqueta, cifra, unidad, nombre, detalle, color, principal = false }) {
  const raiz = useRef(null)
  // El número animado vive en el estado de React (GSAP no toca el texto directamente).
  const [valor, setValor] = useState(() => (puedeAnimar() ? 0 : cifra))
  const decimales = !Number.isInteger(cifra)

  useGSAP(() => {
    if (!puedeAnimar()) {
      setValor(cifra)
      return
    }
    const contador = { v: 0 }
    gsap.to(contador, {
      v: cifra,
      duration: 1.4,
      ease: 'power2.out',
      onUpdate: () => setValor(decimales ? Math.round(contador.v * 10) / 10 : Math.round(contador.v)),
      scrollTrigger: { trigger: raiz.current, start: 'top 92%', once: true },
    })
  }, { scope: raiz, dependencies: [cifra], revertOnUpdate: true })

  return (
    <article ref={raiz} className={`destacado ${principal ? 'destacado--principal' : ''}`}
      style={color ? { '--color-equipo': color } : undefined}>
      <p className="destacado__etiqueta">{etiqueta}</p>
      <p className="destacado__cifra" aria-label={`${cifra} ${unidad}`}>
        <span className="cifra" aria-hidden="true">{valor}</span>{' '}
        <span className="destacado__unidad" aria-hidden="true">{unidad}</span>
      </p>
      <p className="destacado__nombre">{nombre}</p>
      {detalle && <p className="destacado__detalle">{detalle}</p>}
    </article>
  )
}
