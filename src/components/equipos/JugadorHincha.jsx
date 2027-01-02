import { useId, useState } from 'react'
import { formatearFecha } from '../../utils/formato.js'

const cantidad = (n, uno, varios) => [n, n === 1 ? uno : varios]

/** Puntos, triples y faltas, cada uno en su casilla. */
function Cifras({ puntos, triples, faltas }) {
  const casillas = [
    ['puntos', cantidad(puntos, 'punto', 'puntos')],
    ['triples', cantidad(triples, 'triple', 'triples')],
    ['faltas', cantidad(faltas, 'falta', 'faltas')],
  ]
  return (
    <span className="jugador-hincha__cifras">
      {casillas.map(([clave, [n, texto]]) => (
        <span key={clave} className={`jugador-hincha__cifra--${clave}`}><strong>{n}</strong> <small>{texto}</small></span>
      ))}
    </span>
  )
}

/**
 * Ficha de un jugador para quien solo mira: al tocarla se despliega lo que hizo en cada partido.
 * `partidos`: resultado de partidosDeJugador(). `equipoDe(id)` devuelve el equipo rival.
 */
export default function JugadorHincha({ jugador, partidos, equipoDe }) {
  const [abierto, setAbierto] = useState(false)
  const idDetalle = useId()
  const sumar = (clave) => partidos.reduce((suma, p) => suma + p[clave], 0)
  const estadisticas = [
    ['Partidos', partidos.length],
    ['Triples', sumar('triples')],
    ['Puntos', sumar('puntos')],
  ]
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
      {tieneDetalle && (
        <svg className="jugador-hincha__flecha" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
      )}
      <span className="jugador-hincha__stats">
        {estadisticas.map(([titulo, valor]) => (
          <span key={titulo} className={`jugador-hincha__stat--${titulo.toLowerCase()}`}><strong>{valor}</strong> <small>{titulo}</small></span>
        ))}
      </span>
    </>
  )

  return (
    <li className={`jugador-plantel jugador-hincha ${jugador.capitan ? 'jugador-plantel--capitan' : ''}`}>
      {tieneDetalle ? (
        <button type="button" className="jugador-hincha__ficha" aria-expanded={abierto} aria-controls={idDetalle}
          onClick={() => setAbierto(!abierto)}>
          {ficha}
        </button>
      ) : (
        <div className="jugador-hincha__ficha">{ficha}</div>
      )}

      {tieneDetalle && (
        <div id={idDetalle} className="jugador-hincha__detalle" hidden={!abierto}>
          <ol className="jugador-hincha__partidos" aria-label={`Partidos de ${jugador.nombre}`}>
            {partidos.map((p) => (
              <li key={p.partidoId}>
                <span className="jugador-hincha__rival">
                  <strong>vs. {equipoDe(p.rivalId)?.nombre ?? 'Equipo eliminado'}</strong>
                  <small>
                    {['Jornada ' + p.jornada, formatearFecha(p.fecha), `${p.gano ? 'Ganó' : 'Perdió'} ${p.aFavor}-${p.enContra}`]
                      .filter(Boolean).join(' · ')}
                  </small>
                </span>
                <Cifras puntos={p.puntos} triples={p.triples} faltas={p.faltas} />
              </li>
            ))}
          </ol>
          <div className="jugador-hincha__suma">
            <span>Total del torneo</span>
            <Cifras puntos={sumar('puntos')} triples={sumar('triples')} faltas={sumar('faltas')} />
          </div>
        </div>
      )}
    </li>
  )
}
