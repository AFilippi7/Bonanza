import { useMemo } from 'react'
import { TABLA } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { calcularTabla } from '../games/posiciones.js'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import Destacado from '../components/tablas/Destacado.jsx'
import TablaPosiciones from '../components/tablas/TablaPosiciones.jsx'

// Promedio por partido, para comparar equipos con distinta cantidad de partidos jugados.
const promedio = (f, clave) => Math.round((f[clave] / f.pj) * 10) / 10

export default function Posiciones() {
  const { estado } = useTorneo()
  const filas = useMemo(() => calcularTabla(estado.equipos, estado.partidos), [estado.equipos, estado.partidos])
  const nombreDe = (id) => estado.equipos.find((e) => e.id === id)?.nombre ?? ''

  const jugaron = filas.filter((f) => f.pj > 0)
  const puntero = jugaron.length ? filas[0] : null
  const ataque = jugaron.length ? jugaron.reduce((m, f) => (promedio(f, 'pf') > promedio(m, 'pf') ? f : m)) : null
  const defensa = jugaron.length ? jugaron.reduce((m, f) => (promedio(f, 'pc') < promedio(m, 'pc') ? f : m)) : null

  return (
    <>
      <CabeceraPagina etiqueta="Liga · todos contra todos" titulo="Posiciones">
        <p>
          Victoria {TABLA.puntosVictoria} puntos, derrota {TABLA.puntosDerrota}, no presentación {TABLA.puntosNoPresentacion}.
          Si hay empate, desempatan el resultado entre los equipos empatados, la diferencia de puntos y los puntos a favor.
        </p>
      </CabeceraPagina>

      {puntero && (
        <div className="destacados">
          <Destacado principal etiqueta="Puntero" cifra={puntero.pts} unidad="pts" nombre={nombreDe(puntero.equipoId)}
            detalle={`${puntero.pg} ganados · ${puntero.pp} perdidos · ${puntero.dif > 0 ? '+' : ''}${puntero.dif} de diferencia`} />
          <Destacado etiqueta="Mejor ataque" cifra={promedio(ataque, 'pf')} unidad="por partido"
            nombre={nombreDe(ataque.equipoId)} detalle={`${ataque.pf} puntos en ${ataque.pj} partidos`} />
          <Destacado etiqueta="Mejor defensa" cifra={promedio(defensa, 'pc')} unidad="recibidos"
            nombre={nombreDe(defensa.equipoId)} detalle={`${defensa.pc} puntos en contra en ${defensa.pj} partidos`} />
        </div>
      )}

      <section className="bloque" aria-label="Tabla">
        <TablaPosiciones />
      </section>
    </>
  )
}
