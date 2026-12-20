import { useMemo } from 'react'
import { PLAYOFFS } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { calcularTabla } from '../games/posiciones.js'
import { armarLlaves, partidosQueFaltan } from '../games/playoffs.js'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import Escudo from '../components/equipos/Escudo.jsx'
import { useRevelarAlScroll } from '../utils/animaciones.js'

function Lado({ lado, equipoDe }) {
  if (lado.ganadorDe) {
    return <li className="llave__lado llave__lado--espera">Ganador {lado.ganadorDe}</li>
  }
  const equipo = equipoDe(lado.fila.equipoId)
  return (
    <li className="llave__lado">
      <span className="llave__puesto cifra">{lado.puesto}<span className="solo-lectores">.º de la tabla:</span></span>
      <Escudo equipo={equipo} tamano="chico" />
      <span className="llave__nombre">{equipo.nombre}</span>
    </li>
  )
}

function Ronda({ titulo, llaves, equipoDe }) {
  return (
    <section className="ronda" aria-label={titulo}>
      <h2 className="ronda__titulo">{titulo}</h2>
      <ol className="ronda__llaves">
        {llaves.map((ll, i) => (
          <li key={ll.id} className={`llave llave--${ll.id}`}>
            <div className="llave__tarjeta">
              <p className="llave__etiqueta">{ll.id === 'final' ? 'Final' : ll.id.startsWith('semi') ? `Semifinal ${i + 1}` : `Cuartos ${i + 1}`}</p>
              <ul className="llave__lados">
                {ll.lados.map((lado, n) => <Lado key={n} lado={lado} equipoDe={equipoDe} />)}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Llaves de los playoffs según la tabla del momento. Solo la ve la Mesa y no modifica ningún dato. */
export default function Playoffs() {
  const { estado } = useTorneo()
  const raiz = useRevelarAlScroll('.llave__tarjeta')
  const filas = useMemo(() => calcularTabla(estado.equipos, estado.partidos), [estado.equipos, estado.partidos])
  const llaves = useMemo(() => armarLlaves(filas), [filas])
  const equipoDe = (id) => estado.equipos.find((e) => e.id === id)
  const faltan = partidosQueFaltan(estado.equipos, estado.partidos)
  const alcanzan = filas.length >= PLAYOFFS.clasifican

  return (
    <div className="pagina" ref={raiz}>
      <CabeceraPagina etiqueta="Un solo partido por cruce" titulo="Playoffs">
        {alcanzan && (
          <p>
            {faltan > 0
              ? `Así quedarían los cruces con la tabla de hoy. ${faltan === 1 ? 'Falta 1 partido' : `Faltan ${faltan} partidos`} de la liga.`
              : 'La liga terminó: estos son los cruces definitivos.'}
          </p>
        )}
      </CabeceraPagina>

      {alcanzan ? (
        <div className="cuadro">
          <Ronda titulo="Cuartos de final" llaves={llaves.cuartos} equipoDe={equipoDe} />
          <Ronda titulo="Semifinales" llaves={llaves.semifinales} equipoDe={equipoDe} />
          <Ronda titulo="Final" llaves={[llaves.final]} equipoDe={equipoDe} />
        </div>
      ) : (
        <p className="pendiente">Para armar los playoffs hacen falta {PLAYOFFS.clasifican} equipos. Hay {filas.length}.</p>
      )}

      <p className="nota">
        Los cruces se actualizan solos con la tabla de posiciones. Esta pestaña la ve solamente la Mesa y no cambia
        resultados, posiciones ni estadísticas.
      </p>
    </div>
  )
}
