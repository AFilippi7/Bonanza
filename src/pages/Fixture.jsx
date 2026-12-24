import { useState } from 'react'
import { useTorneo } from '../context/TorneoContext.jsx'
import { jornadasAgrupadas, resumenFixture } from '../services/partidos.js'
import { formatearFecha } from '../utils/formato.js'
import FormularioPartido from '../components/partido/FormularioPartido.jsx'
import FilaPartido from '../components/partido/FilaPartido.jsx'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import { useRevelarAlScroll } from '../utils/animaciones.js'

/** Resumen de una jornada: cuántos partidos ya tienen resultado y cuándo se juega. */
function progresoJornada(j) {
  const terminados = j.partidos.filter((p) => p.estado === 'finalizado').length
  const fecha = j.partidos.map((p) => p.fecha).filter(Boolean).sort()[0]
  return { terminados, total: j.partidos.length, fecha }
}

export default function Fixture() {
  const { estado, acciones, puedeEditar } = useTorneo()
  const resumen = resumenFixture(estado)
  const jornadas = jornadasAgrupadas(estado)
  // Por defecto se abre la primera jornada con partidos pendientes; si no hay, la última.
  const primeraPendiente = jornadas.find((j) => j.partidos.some((p) => p.estado !== 'finalizado'))
  const porDefecto = (primeraPendiente ?? jornadas.at(-1))?.numero
  const [elegida, setElegida] = useState(null)
  const activa = jornadas.find((j) => j.numero === elegida) ?? jornadas.find((j) => j.numero === porDefecto)
  // Al cambiar de jornada, sus partidos entran en cascada
  const raiz = useRevelarAlScroll('.jornada__cabecera, .jornada .partido', [activa?.numero], { y: 20, stagger: 0.06 })

  return (
    <div className="pagina" ref={raiz}>
      <CabeceraPagina etiqueta="Calendario" titulo="Jornada">
        {estado.equipos.length < 2 ? (
          <p className="pendiente">
            {puedeEditar ? 'Cargá al menos dos equipos en la sección Equipos para armar los cruces.' : 'Todavía no hay jornadas cargadas.'}
          </p>
        ) : (
          <p>
            Cruces cargados: {resumen.cargados} de {resumen.esperados}
            {resumen.faltan > 0 ? ` (faltan ${resumen.faltan}).` : '. Calendario completo.'}{' '}
            Partidos con resultado: {resumen.conResultado}.
          </p>
        )}
      </CabeceraPagina>

      {puedeEditar && estado.equipos.length >= 2 && (
        // Abierto mientras falten cruces; con el fixture completo queda plegado para dar lugar a las jornadas.
        <details className="panel desplegable" open={resumen.faltan > 0}>
          <summary className="desplegable__titulo"><h2>Agregar partido</h2></summary>
          <FormularioPartido equipos={estado.equipos} etiquetaGuardar="Agregar partido"
            onGuardar={(datos) => acciones.crearPartido(datos)} />
        </details>
      )}

      {jornadas.length > 0 && (
        <nav className="jornadas-nav" aria-label="Elegir jornada">
          <ul className="jornadas-nav__lista">
            {jornadas.map((j) => {
              const { terminados, total } = progresoJornada(j)
              const completa = terminados === total
              const seleccionada = activa?.numero === j.numero
              return (
                <li key={j.numero}>
                  <button type="button" className="jornada-chip" aria-pressed={seleccionada}
                    onClick={() => setElegida(j.numero)}>
                    <span className="jornada-chip__numero">J{j.numero}</span>
                    <span className={`jornada-chip__estado ${completa ? 'jornada-chip__estado--ok' : ''}`}>
                      {terminados}/{total}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

      {activa && (() => {
        const { terminados, total, fecha } = progresoJornada(activa)
        return (
          <section className="panel jornada" aria-labelledby={`jornada-${activa.numero}`}>
            <header className="jornada__cabecera">
              <h2 id={`jornada-${activa.numero}`}>Jornada {activa.numero}</h2>
              <p className="pendiente">
                {terminados} de {total} partidos con resultado
                {fecha && ` · ${formatearFecha(fecha)}`}
              </p>
            </header>
            <ul className="lista-partidos jornada__partidos">
              {activa.partidos.map((p) => <FilaPartido key={p.id} partido={p} />)}
            </ul>
            {activa.descansan.length > 0 && (
              <p className="pendiente">Descansa: {activa.descansan.map((e) => e.nombre).join(', ')}</p>
            )}
          </section>
        )
      })()}
    </div>
  )
}
