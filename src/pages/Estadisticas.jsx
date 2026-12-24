import { useMemo } from 'react'
import { ESTADISTICAS } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { rankingGoleadores, rankingTriples, coberturaPlanillas, recortarRanking } from '../games/estadisticas.js'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import Destacado from '../components/tablas/Destacado.jsx'
import RankingJugadores from '../components/tablas/RankingJugadores.jsx'
import { useRevelarAlScroll } from '../utils/animaciones.js'

const N = ESTADISTICAS.maxEnRanking

/** Aviso cuando hay jugadores con el mismo valor que el último de la tabla y quedan afuera. */
function AvisoEmpate({ recorte, unidad }) {
  if (recorte.empatadosFuera === 0) return null
  const ultimo = recorte.filas[recorte.filas.length - 1]
  const n = recorte.empatadosFuera
  return (
    <p className="aviso">
      {n === 1 ? 'Queda afuera 1 jugador' : `Quedan afuera ${n} jugadores`} con los mismos {unidad} que el
      puesto {ultimo.posicion}° ({ultimo[unidad]}).
    </p>
  )
}

export default function Estadisticas() {
  const { estado } = useTorneo()
  const raiz = useRevelarAlScroll('.destacado, .tabla--ranking tbody tr')
  const goleadores = useMemo(() => recortarRanking(rankingGoleadores(estado), N, 'puntos'), [estado])
  const triples = useMemo(() => recortarRanking(rankingTriples(estado), N, 'triples'), [estado])
  const { conPlanilla, jugados } = coberturaPlanillas(estado)
  const incompleto = conPlanilla < jugados
  const lider = goleadores.filas[0]
  const triplista = triples.filas[0]

  return (
    <div className="pagina" ref={raiz}>
      <CabeceraPagina etiqueta="Rankings del torneo" titulo="Estadísticas">
        <p>
          Se cuentan los partidos que tienen cargados los puntos por jugador:{' '}
          {conPlanilla} de {jugados} partidos jugados.
        </p>
        {incompleto && (
          <p className="aviso">
            Los rankings están incompletos: faltan los puntos por jugador de {jugados - conPlanilla} partidos.
            Se cargan desde la sección Jornada, con el botón Puntos por jugador.
          </p>
        )}
      </CabeceraPagina>

      {(lider || triplista) && (
        <div className="destacados">
          {lider && (
            <Destacado principal etiqueta="Máximo goleador" cifra={lider.puntos} unidad="pts"
              nombre={lider.nombre} detalle={`${lider.equipoNombre} · ${lider.partidos} partidos`} />
          )}
          {triplista && (
            <Destacado etiqueta="Máximo triplista" cifra={triplista.triples} unidad="triples"
              nombre={triplista.nombre} detalle={`${triplista.equipoNombre} · ${triplista.partidos} partidos`} />
          )}
        </div>
      )}

      <div className="rankings">
        <section className="bloque" aria-labelledby="titulo-goleadores">
          <h2 id="titulo-goleadores" className="bloque__titulo">Goleadores</h2>
          <p className="pendiente">Los {N} jugadores con más puntos del torneo.</p>
          <RankingJugadores titulo="Goleadores del torneo" filas={goleadores.filas}
            columnas={[['puntos', 'Puntos'], ['triples', 'Triples'], ['partidos', 'Partidos']]}
            vacio="Todavía no hay puntos por jugador cargados." />
          <AvisoEmpate recorte={goleadores} unidad="puntos" />
        </section>

        <section className="bloque" aria-labelledby="titulo-triples">
          <h2 id="titulo-triples" className="bloque__titulo">Triples</h2>
          <p className="pendiente">Los {N} jugadores con más triples convertidos.</p>
          <RankingJugadores titulo="Máximos triplistas del torneo" filas={triples.filas}
            columnas={[['triples', 'Triples'], ['puntos', 'Puntos'], ['partidos', 'Partidos']]}
            vacio="Todavía no hay triples cargados." />
          <AvisoEmpate recorte={triples} unidad="triples" />
        </section>
      </div>
    </div>
  )
}
