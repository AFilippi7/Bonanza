import { Link, NavLink, useMatch } from 'react-router-dom'
import { TORNEO } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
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
  const { estado } = useTorneo()
  const coincide = useMatch('/partido/:id')
  const partido = coincide ? estado.partidos.find((p) => p.id === coincide.params.id) : null
  const enVivo = partido && (partido.estado === 'en_juego' || partido.estado === 'en_revision')

  // Partido en juego: la barra se esconde y queda solo el logo, que vuelve al fixture.
  if (enVivo) {
    return (
      <header className="encabezado encabezado--vivo">
        <div className="encabezado__interno">
          <Link to="/fixture" className="volver-fixture" aria-label="Volver al fixture" title="Volver al fixture">
            <img className="volver-fixture__logo" src={logo} alt="" />
          </Link>
        </div>
      </header>
    )
  }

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
