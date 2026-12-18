import { useMemo } from 'react'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { calcularTabla } from '../../games/posiciones.js'
import Escudo from '../equipos/Escudo.jsx'

const COLUMNAS = [
  ['pj', 'PJ', 'Partidos jugados'],
  ['pg', 'PG', 'Partidos ganados'],
  ['pp', 'PP', 'Partidos perdidos'],
  ['pf', 'PF', 'Puntos a favor'],
  ['pc', 'PC', 'Puntos en contra'],
  ['dif', 'Dif', 'Diferencia de puntos'],
]

const conSigno = (n) => (n > 0 ? `+${n}` : String(n))

export default function TablaPosiciones() {
  const { estado } = useTorneo()
  const filas = useMemo(() => calcularTabla(estado.equipos, estado.partidos), [estado.equipos, estado.partidos])
  const equipoDe = (id) => estado.equipos.find((e) => e.id === id)

  if (filas.length === 0) {
    return <p className="pendiente">Todavía no hay equipos cargados.</p>
  }

  return (
    <div className="tabla-wrap">
      <table className="tabla tabla--posiciones">
        <caption className="solo-lectores">Tabla de posiciones</caption>
        <thead>
          <tr>
            <th scope="col"><abbr title="Posición">Pos</abbr></th>
            <th scope="col">Equipo</th>
            {COLUMNAS.map(([clave, texto, titulo]) => (
              <th key={clave} scope="col" className="num"><abbr title={titulo}>{texto}</abbr></th>
            ))}
            <th scope="col" className="num"><abbr title="Puntos de tabla">Pts</abbr></th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const equipo = equipoDe(f.equipoId)
            return (
              <tr key={f.equipoId}>
                <td className="cifra">{f.posicion}</td>
                <th scope="row" className="tabla__equipo">
                  <span className="tabla__equipo-chico">
                    <Escudo equipo={equipo} tamano="chico" />
                    <span>{equipo.nombre}</span>
                  </span>
                </th>
                {COLUMNAS.map(([clave]) => (
                  <td key={clave} className="num cifra">{clave === 'dif' ? conSigno(f[clave]) : f[clave]}</td>
                ))}
                <td className="num cifra tabla__puntos">{f.pts}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
