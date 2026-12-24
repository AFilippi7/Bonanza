import { Link } from 'react-router-dom'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { formatearFecha } from '../../utils/formato.js'
import CabeceraPagina from '../layout/CabeceraPagina.jsx'
import { useRevelarAlScroll } from '../../utils/animaciones.js'

const ETIQUETA = { programado: 'Programado', en_juego: 'En juego', en_revision: 'En revisión' }

/**
 * Elegir qué partido jugar. Solo se muestran los de la jornada actual:
 * la primera jornada que todavía tiene partidos sin terminar.
 */
export default function ListaPartidosVivo() {
  const { estado, puedeEditar } = useTorneo()
  const nombre = (id) => estado.equipos.find((e) => e.id === id)?.nombre ?? ''
  const pendientes = estado.partidos.filter((p) => p.estado !== 'finalizado')
  const jornadaActual = pendientes.length ? Math.min(...pendientes.map((p) => p.jornada)) : null
  const delDia = pendientes
    .filter((p) => p.jornada === jornadaActual)
    .sort((a, b) => (a.estado === 'programado') - (b.estado === 'programado') || (a.hora ?? '').localeCompare(b.hora ?? ''))
  const raiz = useRevelarAlScroll('.partido--elegir', [jornadaActual])

  return (
    <div className="pagina" ref={raiz}>
      <CabeceraPagina etiqueta="En cancha" titulo="Partido en vivo">
        {delDia.length === 0 ? (
        <p className="pendiente">
          No hay partidos para jugar. Cargá los cruces en la sección Jornada (los partidos que ya tienen resultado no aparecen acá).
        </p>
        ) : (
          <p>Jornada {jornadaActual}: {puedeEditar ? 'elegí el partido que vas a cargar.' : 'los partidos de la fecha.'}</p>
        )}
      </CabeceraPagina>
      {delDia.length > 0 && (
        <section className="bloque" aria-label={`Partidos de la jornada ${jornadaActual}`}>
          <ul className="lista-partidos">
            {delDia.map((p) => (
              <li key={p.id} className="partido partido--elegir">
                <div className="versus">
                  <span className="versus__equipo">{nombre(p.localId)}</span>
                  <span className="versus__vs" aria-hidden="true">VS</span>
                  <span className="versus__equipo">{nombre(p.visitaId)}</span>
                </div>
                <div className="partido__detalle">
                  <span className={`etiqueta ${p.estado !== 'programado' ? 'etiqueta--vivo' : ''}`}>{ETIQUETA[p.estado]}</span>
                  {p.fecha && <span>{formatearFecha(p.fecha)}</span>}
                  {p.hora && <span>{p.hora}</span>}
                </div>
                {puedeEditar ? (
                  <Link className="boton boton--chico boton--primario" to={`/partido/${p.id}`}
                    aria-label={`${p.estado === 'programado' ? 'Abrir' : 'Continuar'} ${nombre(p.localId)} vs ${nombre(p.visitaId)}`}>
                    {p.estado === 'programado' ? 'Abrir partido' : 'Continuar partido'}
                  </Link>
                ) : p.estado !== 'programado' ? (
                  <Link className="boton boton--chico boton--primario" to={`/partido/${p.id}`}
                    aria-label={`Ver en vivo ${nombre(p.localId)} vs ${nombre(p.visitaId)}`}>
                    Ver en vivo
                  </Link>
                ) : (
                  <span className="pendiente">Todavía no empezó</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
