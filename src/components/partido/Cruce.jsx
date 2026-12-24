import { useTorneo } from '../../context/TorneoContext.jsx'
import { formatearFecha } from '../../utils/formato.js'
import Escudo from '../equipos/Escudo.jsx'

const hoy = () => {
  const d = new Date()
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
export const textoFecha = (fecha) => (fecha === hoy() ? 'Hoy' : formatearFecha(fecha))

function Equipo({ equipo, pierde = false }) {
  return (
    <span className={`cruce__equipo ${pierde ? 'cruce__equipo--pierde' : ''}`}>
      <Escudo equipo={equipo} tamano="grande" />
      <span className="cruce__nombre">{equipo.nombre}</span>
    </span>
  )
}

/** Un cruce como en los flyers: escudo, hora o marcador en el medio, escudo. */
export default function Cruce({ partido, fechaGrupo, marcador }) {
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
