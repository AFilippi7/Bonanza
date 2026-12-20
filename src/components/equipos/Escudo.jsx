import escudoProdas from '../../assets/escudo-prodas.webp'

// Logo del equipo. Sin logo, muestra las iniciales con el color del equipo en el borde.
const iniciales = (nombre) =>
  nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toLocaleUpperCase('es')

export default function Escudo({ equipo, tamano = 'normal' }) {
  const clase = `escudo escudo--${tamano}`
  // El de Prodas llegó después de la carga de equipos: viene con la app. Si la Mesa sube uno, gana el subido.
  const logo = equipo.logo || (/prodas/i.test(equipo.nombre) ? escudoProdas : null)
  if (logo) {
    return <img className={clase} src={logo} alt={`Logo de ${equipo.nombre}`} style={{ borderColor: equipo.color }} />
  }
  return (
    <span className={clase} style={{ borderColor: equipo.color }} role="img" aria-label={`Escudo de ${equipo.nombre}`}>
      {iniciales(equipo.nombre)}
    </span>
  )
}
