import { useId, useState } from 'react'
import { formatearFecha } from '../../utils/formato.js'

const cantidad = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

/**
 * Ficha de un jugador para quien solo mira: al tocarla se despliega lo que hizo en cada partido.
 * `partidos`: resultado de partidosDeJugador(). `equipoDe(id)` devuelve el equipo rival.
 */
export default function JugadorHincha({ jugador, partidos, equipoDe }) {
  const [abierto, setAbierto] = useState(false)
  const idDetalle = useId()
  const total = partidos.reduce((suma, p) => suma + p.puntos, 0)
  const tieneDetalle = partidos.length > 0

  const ficha = (
    <>
      <span className="jugador-plantel__numero">{jugador.camiseta}</span>
      <span className="jugador-plantel__nombre">
        {jugador.nombre}
        {(jugador.capitan || jugador.federado) && (
          <small className="jugador-hincha__rol">
            {[jugador.capitan && 'Capitán', jugador.federado && 'Federado'].filter(Boolean).join(' · ')}
          </small>
        )}
      </span>
      <span className="jugador-hincha__total"><strong className="cifra">{total}</strong> pts</span>
    </>
  )

  return (
    <li className={`jugador-plantel jugador-hincha ${jugador.capitan ? 'jugador-plantel--capitan' : ''}`}>
      {tieneDetalle ? (
        <button type="button" className="jugador-hincha__ficha" aria-expanded={abierto} aria-controls={idDetalle}
          onClick={() => setAbierto(!abierto)}>
          {ficha}
          <svg className="jugador-hincha__flecha" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
        </button>
      ) : (
        <div className="jugador-hincha__ficha">{ficha}</div>
      )}

      {tieneDetalle && (
        <ol id={idDetalle} className="jugador-hincha__partidos" hidden={!abierto} aria-label={`Partidos de ${jugador.nombre}`}>
          {partidos.map((p) => (
            <li key={p.partidoId}>
              <span className="jugador-hincha__rival">
                <strong>vs. {equipoDe(p.rivalId)?.nombre ?? 'Equipo eliminado'}</strong>
                <small>
                  {['Fecha ' + p.jornada, formatearFecha(p.fecha), `${p.gano ? 'Ganó' : 'Perdió'} ${p.aFavor}-${p.enContra}`]
                    .filter(Boolean).join(' · ')}
                </small>
              </span>
              <span className="jugador-hincha__numeros">
                <strong>{cantidad(p.puntos, 'punto', 'puntos')}</strong>
                <small>{cantidad(p.triples, 'triple', 'triples')} · {cantidad(p.faltas, 'falta', 'faltas')}</small>
              </span>
            </li>
          ))}
        </ol>
      )}
    </li>
  )
}
