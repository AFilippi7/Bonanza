import { useRef, useState } from 'react'
import { gsap, useGSAP, puedeAnimar } from '../../utils/animaciones.js'

/**
 * Fondo de la pantalla con el color del equipo elegido. Cada vez que cambia, el color nuevo
 * "pinta" la pantalla como una mancha que crece desde el lugar donde se tocó.
 */
export default function TinteEquipo({ color, origen }) {
  const capa = useRef(null)
  const [anterior, setAnterior] = useState(null)

  useGSAP(() => {
    if (!puedeAnimar()) return
    const en = origen ? `${origen.x}px ${origen.y}px` : '50% 30%'
    gsap.fromTo(capa.current, { clipPath: `circle(0% at ${en})` }, {
      clipPath: `circle(150% at ${en})`, duration: 0.9, ease: 'power3.inOut', overwrite: true,
      onComplete: () => setAnterior(color),
    })
  }, { dependencies: [color] })

  return (
    <div className="tinte-equipo" aria-hidden="true">
      {anterior && <div className="tinte-equipo__capa" style={{ '--relleno': anterior }} />}
      <div ref={capa} className="tinte-equipo__capa" style={{ '--relleno': color }} />
    </div>
  )
}
