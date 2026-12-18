import { Link } from 'react-router-dom'
import { TORNEO, PARTIDO } from '../config/reglas.js'
import Respaldo from '../components/Respaldo.jsx'
import flyer from '../assets/flyer.webp'

const ACCESOS = [
  { ruta: '/equipos', titulo: 'Equipos', texto: 'Cargá los planteles y los federados.' },
  { ruta: '/fixture', titulo: 'Fixture', texto: 'Jornadas, cruces y resultados.' },
  { ruta: '/partido', titulo: 'Partido en vivo', texto: 'Puntos, faltas, tiempos muertos y cambios.' },
  { ruta: '/posiciones', titulo: 'Posiciones', texto: 'La tabla del torneo.' },
  { ruta: '/estadisticas', titulo: 'Estadísticas', texto: 'Goleadores y triples.' },
]

export default function Inicio() {
  return (
    <>
      <section className="hero-torneo" aria-label={TORNEO.nombre}>
        <div className="hero-torneo__texto">
          <p className="etiqueta-seccion">Torneo de básquet</p>
          <h1 className="hero-torneo__titulo">{TORNEO.nombre}</h1>
          <p className="hero-torneo__bajada">
            Liga de {TORNEO.equiposIniciales} equipos, todos contra todos a una sola rueda.
            Cuatro cuartos de {PARTIDO.minutosPorCuarto} minutos.
          </p>
        </div>
        <img className="hero-torneo__imagen" src={flyer} alt="Flyer de la Bonanza Cup: una mano sosteniendo una pelota de básquet" />
      </section>

      <section className="seccion" aria-labelledby="titulo-accesos">
        <p className="etiqueta-seccion">Empezá por acá</p>
        <h2 id="titulo-accesos" className="seccion__titulo">Todo el torneo</h2>
        <ul className="accesos">
          {ACCESOS.map((a) => (
            <li key={a.ruta}>
              <Link className="acceso" to={a.ruta}>
                <span className="acceso__titulo">{a.titulo}</span>
                <span className="acceso__texto">{a.texto}</span>
                <span className="acceso__flecha" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Respaldo />
    </>
  )
}
