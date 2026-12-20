import { Link } from 'react-router-dom'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { partidosDePortada } from '../../services/partidos.js'
import { marcadorEnVivo } from '../../services/envivo.js'
import { formatearFecha } from '../../utils/formato.js'
import Escudo from '../equipos/Escudo.jsx'

const hoy = () => {
  const d = new Date()
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
const textoFecha = (fecha) => (fecha === hoy() ? 'Hoy' : formatearFecha(fecha))

function Equipo({ equipo, pierde = false }) {
  return (
    <span className={`cruce__equipo ${pierde ? 'cruce__equipo--pierde' : ''}`}>
      <Escudo equipo={equipo} tamano="grande" />
      <span className="cruce__nombre">{equipo.nombre}</span>
    </span>
  )
}

/** Un cruce como en los flyers: escudo, hora o marcador en el medio, escudo. */
function Cruce({ partido, fechaGrupo, marcador }) {
  const { estado } = useTorneo()
  const equipo = (id) => estado.equipos.find((e) => e.id === id)
  const local = equipo(partido.localId)
  const visita = equipo(partido.visitaId)
  if (!local || !visita) return null
  const final = partido.estado === 'finalizado'
  const reprogramado = partido.fecha && partido.fecha !== fechaGrupo

  return (
    <div className="cruce">
      <Equipo equipo={local} pierde={final && marcador.local < marcador.visita} />
      <span className="cruce__centro">
        {marcador ? (
          <span className="cruce__marcador cifra">{marcador.local} - {marcador.visita}</span>
        ) : (
          <>
            {partido.hora && <span className="cruce__hora">{partido.hora}</span>}
            <span className="cruce__vs">vs</span>
          </>
        )}
        {reprogramado && <span className="cruce__fecha">{textoFecha(partido.fecha)}</span>}
      </span>
      <Equipo equipo={visita} pierde={final && marcador.visita < marcador.local} />
    </div>
  )
}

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
