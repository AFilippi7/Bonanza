import { Link } from 'react-router-dom'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { partidosDePortada } from '../../services/partidos.js'
import { marcadorEnVivo } from '../../services/envivo.js'
import Cruce, { textoFecha } from './Cruce.jsx'

function Grupo({ id, titulo, grupo }) {
  return (
    <section className="fecha" aria-labelledby={id}>
      <header className="fecha__cabecera">
        <h2 id={id} className="fecha__titulo"><span>{titulo}</span></h2>
        <p className="fecha__cuando">{['Jornada ' + grupo.jornada, grupo.fecha && textoFecha(grupo.fecha)].filter(Boolean).join(' · ')}</p>
      </header>
      <ul className="fecha__lista">
        {grupo.partidos.map((p) => <li key={p.id}><Cruce partido={p} fechaGrupo={grupo.fecha} marcador={p.marcador} /></li>)}
      </ul>
    </section>
  )
}

/** Portada: lo que se está jugando, los últimos resultados (izquierda) y la próxima fecha (derecha). Sin partidos, no ocupa lugar. */
export default function PartidosPortada() {
  const { estado, puedeEditar } = useTorneo()
  const { enCurso, proxima, ultima } = partidosDePortada(estado)
  if (!enCurso.length && !proxima && !ultima) return null

  return (
    <div className="fechas">
      {enCurso.map((p) => {
        const enJuego = p.estado === 'en_juego'
        return (
          <section key={p.id} className="fecha fecha--vivo" aria-label={enJuego ? 'Partido en vivo' : 'Partido en revisión'}>
            <p className="fecha__en-vivo">
              {enJuego && <span className="fecha__punto" aria-hidden="true" />}
              {enJuego ? 'En vivo' : 'Terminó: resultado en revisión'}
            </p>
            <Cruce partido={p} fechaGrupo={p.fecha} marcador={marcadorEnVivo(estado, p)} />
            <Link className="fecha__ver" to={`/partido/${p.id}`}>{puedeEditar ? 'Ir al partido' : enJuego ? 'Ver en vivo' : 'Ver el partido'}</Link>
          </section>
        )
      })}
      {ultima && <Grupo id="ultimos-resultados" titulo="Resultados" grupo={ultima} />}
      {proxima && <Grupo id="proxima-fecha" titulo="Próxima fecha" grupo={proxima} />}
    </div>
  )
}
