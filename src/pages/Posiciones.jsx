import { TABLA } from '../config/reglas.js'
import TablaPosiciones from '../components/tablas/TablaPosiciones.jsx'

export default function Posiciones() {
  return (
    <section className="panel">
      <h1>Posiciones</h1>
      <TablaPosiciones />
      <p className="pendiente">
        Victoria {TABLA.puntosVictoria} puntos, derrota {TABLA.puntosDerrota}, no presentación {TABLA.puntosNoPresentacion}.
        Si hay empate, desempatan el resultado entre los equipos empatados, la diferencia de puntos y los puntos a favor.
      </p>
    </section>
  )
}
