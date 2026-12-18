import { NavLink } from 'react-router-dom'
import { TORNEO } from '../../config/reglas.js'
import logo from '../../assets/logo.svg'

const SECCIONES = [
  { ruta: '/', texto: 'Inicio', exacta: true },
  { ruta: '/equipos', texto: 'Equipos' },
  { ruta: '/fixture', texto: 'Fixture' },
  { ruta: '/partido', texto: 'Partido en vivo' },
  { ruta: '/posiciones', texto: 'Posiciones' },
  { ruta: '/estadisticas', texto: 'Estadísticas' },
]

export default function Encabezado() {
  return (
    <header className="encabezado">
      <div className="encabezado__interno">
        <p className="marca">
          <img className="marca__logo" src={logo} alt="" />
          <span>{TORNEO.nombre}</span>
        </p>
        <nav aria-label="Secciones del torneo">
          <ul className="nav">
            {SECCIONES.map((s) => (
              <li key={s.ruta}>
                <NavLink to={s.ruta} end={s.exacta} className="nav__enlace">
                  {s.texto}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
