import { Link } from 'react-router-dom'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { formatearFecha } from '../../utils/formato.js'

const ETIQUETA = { programado: 'Programado', en_juego: 'En juego', en_revision: 'En revisión' }

/** Elegir qué partido jugar: primero los que están en curso, después los programados. */
export default function ListaPartidosVivo() {
  const { estado } = useTorneo()
  const nombre = (id) => estado.equipos.find((e) => e.id === id)?.nombre ?? ''
  const pendientes = estado.partidos
    .filter((p) => p.estado !== 'finalizado')
    .sort((a, b) => (a.estado === 'programado') - (b.estado === 'programado') || a.jornada - b.jornada)

  return (
    <section className="panel">
      <h1>Partido en vivo</h1>
      {pendientes.length === 0 ? (
        <p className="pendiente">
          No hay partidos para jugar. Cargá los cruces en el Fixture (los partidos que ya tienen resultado no aparecen acá).
        </p>
      ) : (
        <>
          <p>Elegí el partido que vas a cargar.</p>
          <ul className="lista-partidos">
            {pendientes.map((p) => (
              <li key={p.id} className="partido">
                <div className="partido__cabecera">
                  <span className="partido__equipo">{nombre(p.localId)}</span>
                  <span className="partido__marcador partido__marcador--vs">vs</span>
                  <span className="partido__equipo">{nombre(p.visitaId)}</span>
                </div>
                <div className="partido__detalle">
                  <span className={`etiqueta ${p.estado !== 'programado' ? 'etiqueta--vivo' : ''}`}>{ETIQUETA[p.estado]}</span>
                  <span>Jornada {p.jornada}</span>
                  {p.fecha && <span>{formatearFecha(p.fecha)}</span>}
                  {p.hora && <span>{p.hora}</span>}
                </div>
                <Link className="boton boton--chico boton--primario" to={`/partido/${p.id}`}
                  aria-label={`${p.estado === 'programado' ? 'Abrir' : 'Continuar'} ${nombre(p.localId)} vs ${nombre(p.visitaId)}`}>
                  {p.estado === 'programado' ? 'Abrir partido' : 'Continuar partido'}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
