import { logoDe } from '../../utils/logos.js'

// Logo del equipo. Sin logo, muestra las iniciales con el color del equipo en el borde.
const iniciales = (nombre) =>
  nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toLocaleUpperCase('es')

export default function Escudo({ equipo, tamano = 'normal' }) {
  const clase = `escudo escudo--${tamano}`
  const logo = logoDe(equipo)
  if (logo) {
    return <img className={clase} src={logo} alt={`Logo de ${equipo.nombre}`} style={{ borderColor: equipo.color }} />
  }
  return (
    <span className={clase} style={{ borderColor: equipo.color }} role="img" aria-label={`Escudo de ${equipo.nombre}`}>
      {iniciales(equipo.nombre)}
    </span>
  )
}
