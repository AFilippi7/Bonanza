import { useMemo } from 'react'
import { useTorneo } from '../context/TorneoContext.jsx'
import { rankingGoleadores, rankingTriples, coberturaPlanillas } from '../games/estadisticas.js'
import RankingJugadores from '../components/tablas/RankingJugadores.jsx'

export default function Estadisticas() {
  const { estado } = useTorneo()
  const goleadores = useMemo(() => rankingGoleadores(estado), [estado])
  const triples = useMemo(() => rankingTriples(estado), [estado])
  const { conPlanilla, jugados } = coberturaPlanillas(estado)
  const incompleto = conPlanilla < jugados

  return (
    <>
      <section className="panel">
        <h1>Estadísticas</h1>
        <p>
          Se cuentan los partidos que tienen cargados los puntos por jugador:{' '}
          {conPlanilla} de {jugados} partidos jugados.
        </p>
        {incompleto && (
          <p className="aviso">
            Los rankings están incompletos: faltan los puntos por jugador de {jugados - conPlanilla} partidos.
            Se cargan desde el Fixture, con el botón Puntos por jugador.
          </p>
        )}
      </section>

      <section className="panel" aria-labelledby="titulo-goleadores">
        <h2 id="titulo-goleadores">Goleadores</h2>
        <RankingJugadores titulo="Goleadores del torneo" filas={goleadores}
          columnas={[['puntos', 'Puntos'], ['triples', 'Triples'], ['partidos', 'Partidos']]}
          vacio="Todavía no hay puntos por jugador cargados." />
      </section>

      <section className="panel" aria-labelledby="titulo-triples">
        <h2 id="titulo-triples">Triples</h2>
        <RankingJugadores titulo="Máximos triplistas del torneo" filas={triples}
          columnas={[['triples', 'Triples'], ['puntos', 'Puntos'], ['partidos', 'Partidos']]}
          vacio="Todavía no hay triples cargados." />
      </section>
    </>
  )
}
