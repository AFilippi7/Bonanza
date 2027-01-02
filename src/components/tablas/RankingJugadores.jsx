import Escudo from '../equipos/Escudo.jsx'
import { useTorneo } from '../../context/TorneoContext.jsx'

/** Tabla de ranking de jugadores. `columnas`: [[clave, etiqueta], ...] (la primera es la principal). */
export default function RankingJugadores({ titulo, filas, columnas, vacio }) {
  const { estado } = useTorneo()
  const equipoDe = (id) => estado.equipos.find((e) => e.id === id)

  if (filas.length === 0) return <p className="pendiente">{vacio}</p>

  return (
    <div className="tabla-wrap">
      <table className="tabla tabla--jugadores tabla--ranking">
        <caption className="solo-lectores">{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Pos</th>
            <th scope="col">Jugador</th>
            <th scope="col">Equipo</th>
            {columnas.map(([clave, etiqueta], i) => (
              <th key={clave} scope="col" className={`num ${i === columnas.length - 1 ? 'col-secundaria' : ''}`}>{etiqueta}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const equipo = equipoDe(f.equipoId)
            return (
              <tr key={f.jugadorId}>
                <td className="cifra">{f.posicion}</td>
                <th scope="row" className="tabla__jugador">{f.nombre}</th>
                <td>
                  <span className="tabla__equipo-chico">
                    {equipo && <Escudo equipo={equipo} tamano="chico" />}
                    <span>{f.equipoNombre}</span>
                  </span>
                </td>
                {columnas.map(([clave, etiqueta], i) => (
                  <td key={clave} data-titulo={etiqueta} className={`num cifra ${i === 0 ? 'tabla__puntos' : ''} ${i === columnas.length - 1 ? 'col-secundaria' : ''}`}>{f[clave]}</td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
