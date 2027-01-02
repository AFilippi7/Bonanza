import { useState } from 'react'
import { useTorneo } from '../context/TorneoContext.jsx'
import { fechasDelTorneo, resultadosPorEquipo } from '../services/partidos.js'
import { marcadorEnVivo } from '../services/envivo.js'
import { formatearFecha } from '../utils/formato.js'
import MvpFecha from '../components/fecha/MvpFecha.jsx'
import Cruce from '../components/partido/Cruce.jsx'
import Escudo from '../components/equipos/Escudo.jsx'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import { useRevelarAlScroll } from '../utils/animaciones.js'

const plural = (n, uno, muchos) => `${n} ${n === 1 ? uno : muchos}`

/** Lo que dice cada fila de equipo: el marcador con el resultado, o en qué estado está el partido. */
function textoFila(fila) {
  if (fila.tipo === 'gano' || fila.tipo === 'perdio') {
    return `${fila.propio} - ${fila.otro} · ${fila.tipo === 'gano' ? 'Ganó' : 'Perdió'}`
  }
  return { en_juego: 'En juego', en_revision: 'En revisión' }[fila.partido.estado] ?? 'Pendiente'
}

/** Marcador para el cruce: terminado = marcador guardado; en curso = marcador del partido en vivo; programado = sin marcador. */
function marcadorDe(estado, partido) {
  if (partido.estado === 'programado') return null
  if (partido.estado === 'finalizado') return partido.marcador
  return marcadorEnVivo(estado, partido)
}

const terminada = (fecha) => fecha.partidos.every((p) => p.estado === 'finalizado')

/** Fecha: los cruces de cada fecha (cada equipo juega una vez) y el resultado de cada equipo. */
export default function Fecha() {
  const { estado } = useTorneo()
  const fechas = fechasDelTorneo(estado)
  const equipos = resultadosPorEquipo(estado)
  // Por defecto se abre la fecha que se está jugando: la primera con algo pendiente.
  const porDefecto = (fechas.find((f) => !terminada(f)) ?? fechas.at(-1))?.numero
  const [elegida, setElegida] = useState(null)
  const activa = fechas.find((f) => f.numero === elegida) ?? fechas.find((f) => f.numero === porDefecto)
  const raiz = useRevelarAlScroll('.fecha-partido, .equipo-fecha', [activa?.numero], { y: 20, stagger: 0.06 })

  const jugadas = fechas.filter((f) => f.completa && terminada(f)).length
  const enArmado = fechas.find((f) => !f.completa)
  let resumen = 'Todavía no hay partidos cargados.'
  if (fechas.length > 0) {
    resumen = `${jugadas} de ${plural(fechas.length, 'fecha jugada', 'fechas jugadas')}.`
    if (enArmado) resumen += ` La fecha ${enArmado.numero} está en armado.`
  }

  return (
    <div className="pagina" ref={raiz}>
      <CabeceraPagina etiqueta="Resultados" titulo="Fecha">
        <p>{resumen}</p>
      </CabeceraPagina>

      {fechas.length > 0 && (
        <nav className="jornadas-nav" aria-label="Elegir fecha">
          <ul className="jornadas-nav__lista">
            {fechas.map((f) => {
              const terminados = f.partidos.filter((p) => p.estado === 'finalizado').length
              return (
                <li key={f.numero}>
                  <button type="button" className="jornada-chip" aria-pressed={activa?.numero === f.numero}
                    onClick={() => setElegida(f.numero)}>
                    <span className="jornada-chip__numero">F{f.numero}</span>
                    <span className="jornada-chip__estado">{terminados}/{f.partidos.length}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

      {activa && (() => {
        const terminados = activa.partidos.filter((p) => p.estado === 'finalizado').length
        const fecha = activa.partidos.map((p) => p.fecha).filter(Boolean).sort()[0]
        return (
          <section className="panel jornada" aria-labelledby={`fecha-${activa.numero}`}>
            <header className="jornada__cabecera">
              <h2 id={`fecha-${activa.numero}`}>Fecha {activa.numero}</h2>
              <p className="pendiente">
                {terminados} de {activa.partidos.length} partidos con resultado
                {fecha && ` · desde ${formatearFecha(fecha)}`}
                {!activa.completa && ' · en armado'}
              </p>
            </header>
            <ul className="fecha-lista">
              {activa.partidos.map((p) => (
                <li key={p.id} className="fecha-partido">
                  <span className="fecha-partido__jornada">Jornada {p.jornada}</span>
                  <Cruce partido={p} fechaGrupo={p.fecha} marcador={marcadorDe(estado, p)} />
                </li>
              ))}
            </ul>
          </section>
        )
      })()}

      {activa && <MvpFecha key={activa.numero} numero={activa.numero} />}

      {equipos.length > 0 && (
        <section className="fecha-equipos" aria-labelledby="fecha-por-equipo">
          <h2 id="fecha-por-equipo" className="fecha-equipos__titulo">Por equipo</h2>
          <div className="equipos-fecha">
            {equipos.map(({ equipo, jugados, filas }) => (
              <article key={equipo.id} className="panel equipo-fecha">
                <header className="equipo-fecha__cabecera">
                  <Escudo equipo={equipo} tamano="chico" />
                  <div>
                    <h3>{equipo.nombre}</h3>
                    <p className="pendiente">{plural(jugados, 'partido jugado', 'partidos jugados')}</p>
                  </div>
                </header>
                {filas.length === 0 ? (
                  <p className="pendiente">Todavía no tiene partidos cargados.</p>
                ) : (
                  <ol className="equipo-fecha__lista">
                    {filas.map((fila) => (
                      <li key={fila.partido.id} className={`equipo-fecha__fila equipo-fecha__fila--${fila.tipo}`}>
                        <span className="equipo-fecha__jornada">F{fila.fecha} · J{fila.jornada}</span>
                        <span className="equipo-fecha__rival">
                          {fila.rival ? `${fila.esLocal ? 'vs' : 'en'} ${fila.rival.nombre}` : ''}
                        </span>
                        <span className="equipo-fecha__resultado">{textoFila(fila)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
