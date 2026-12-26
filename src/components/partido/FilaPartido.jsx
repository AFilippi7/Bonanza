import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorPartido } from '../../services/partidos.js'
import { marcadorEnVivo } from '../../services/envivo.js'
import { formatearFecha } from '../../utils/formato.js'
import FormularioPartido from './FormularioPartido.jsx'
import FormularioResultado from './FormularioResultado.jsx'
import FormularioPlanilla from './FormularioPlanilla.jsx'

/** Un partido del fixture: cruce, resultado y acciones. */
export default function FilaPartido({ partido }) {
  const { estado, acciones, puedeEditar } = useTorneo()
  const [modo, setModo] = useState(null) // null | 'resultado' | 'planilla' | 'editar'
  const [error, setError] = useState('')
  const [generando, setGenerando] = useState(false)
  const selectorFoto = useRef(null)

  const local = estado.equipos.find((e) => e.id === partido.localId)
  const visita = estado.equipos.find((e) => e.id === partido.visitaId)
  if (!local || !visita) return null

  const finalizado = partido.estado === 'finalizado'
  const enCurso = partido.estado === 'en_juego' || partido.estado === 'en_revision'
  const enVivo = enCurso ? marcadorEnVivo(estado, partido) : null
  const ETIQUETAS = { programado: 'Programado', en_juego: 'En juego', en_revision: 'En revisión', finalizado: 'Finalizado' }
  const cuando = [formatearFecha(partido.fecha), partido.hora].filter(Boolean).join(', ')

  function ejecutar(accion, mensajeConfirmacion) {
    if (mensajeConfirmacion && !window.confirm(mensajeConfirmacion)) return
    const resultado = accion()
    setError(resultado.ok ? '' : textoErrorPartido(resultado.error))
  }

  async function bajarFlyer(evento) {
    const foto = evento.target.files?.[0]
    evento.target.value = '' // para poder elegir la misma foto otra vez
    if (!foto) return
    setGenerando(true)
    setError('')
    try {
      // Se carga recién al pedirlo: el hincha nunca lo descarga.
      const { descargarFlyer } = await import('../../utils/flyer.js')
      await descargarFlyer(estado, partido, foto)
    } catch {
      setError('No se pudo generar el flyer. Probá de nuevo o con otra foto.')
    }
    setGenerando(false)
  }

  return (
    <li className="partido">
      <div className="partido__cabecera">
        <span className={`partido__equipo ${finalizado && partido.marcador.local > partido.marcador.visita ? 'partido__equipo--gana' : ''}`}>
          {local.nombre}
        </span>
        {finalizado ? (
          <span className="partido__marcador cifra">{partido.marcador.local} – {partido.marcador.visita}</span>
        ) : enCurso ? (
          <span className="partido__marcador cifra">{enVivo.local} – {enVivo.visita}</span>
        ) : (
          <span className="partido__marcador partido__marcador--vs">vs</span>
        )}
        <span className={`partido__equipo ${finalizado && partido.marcador.visita > partido.marcador.local ? 'partido__equipo--gana' : ''}`}>
          {visita.nombre}
        </span>
      </div>

      <div className="partido__detalle">
        <span className={`etiqueta ${finalizado ? 'etiqueta--ok' : ''} ${enCurso ? 'etiqueta--vivo' : ''}`}>{ETIQUETAS[partido.estado]}</span>
        {cuando && <span>{cuando}</span>}
        {partido.noPresentado && (
          <span className="pendiente">No se presentó {partido.noPresentado === 'local' ? local.nombre : visita.nombre}</span>
        )}
      </div>

      {partido.planilla && modo === null && (
        <details className="partido__planilla">
          <summary>Ver puntos por jugador</summary>
          {[local, visita].map((equipo) => {
            const lineas = partido.planilla
              .map((l) => ({ ...l, jugador: estado.jugadores.find((j) => j.id === l.jugadorId) }))
              .filter((l) => l.jugador?.equipoId === equipo.id)
              .sort((a, b) => b.puntos - a.puntos)
            return (
              <div key={equipo.id}>
                <h3>{equipo.nombre}</h3>
                <ul className="lista-simple">
                  {lineas.map((l) => (
                    <li key={l.jugadorId}>
                      <span>{l.jugador.nombre}</span>
                      <span className="cifra">{l.puntos} pts</span>
                      <span>{l.triples} triples</span>
                      <span>{l.faltas} faltas</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </details>
      )}

      {modo === 'planilla' && (
        <FormularioPlanilla partido={partido} local={local} visita={visita} onCancelar={() => setModo(null)}
          onGuardar={(lineas) => {
            const r = acciones.cargarPlanilla(partido.id, lineas)
            if (r.ok) setModo(null)
            return r
          }} />
      )}

      {modo === 'resultado' && (
        <FormularioResultado partido={partido} local={local} visita={visita} onCancelar={() => setModo(null)}
          onGuardar={(datos) => {
            const r = acciones.cargarResultado(partido.id, datos)
            if (r.ok) setModo(null)
            return r
          }} />
      )}
      {modo === 'editar' && (
        <FormularioPartido equipos={estado.equipos} inicial={partido} etiquetaGuardar="Guardar cambios"
          onCancelar={() => setModo(null)}
          onGuardar={(datos) => {
            const r = acciones.editarPartido(partido.id, datos)
            if (r.ok) setModo(null)
            return r
          }} />
      )}

      {modo === null && enCurso && (
        <div className="acciones acciones--fila">
          <Link className="boton boton--chico boton--primario" to={`/partido/${partido.id}`}
            aria-label={`${puedeEditar ? 'Ir al partido en vivo' : 'Ver en vivo'} ${local.nombre} vs ${visita.nombre}`}>
            {puedeEditar ? 'Ir al partido en vivo' : 'Ver en vivo'}
          </Link>
        </div>
      )}

      {puedeEditar && modo === null && !enCurso && (
        <div className="acciones acciones--fila">
          {!finalizado && (
            <Link className="boton boton--chico boton--primario" to={`/partido/${partido.id}`}
              aria-label={`Jugar en vivo ${local.nombre} vs ${visita.nombre}`}>
              Partido en vivo
            </Link>
          )}
          {finalizado && (
            <>
            <input ref={selectorFoto} type="file" accept="image/*" hidden onChange={bajarFlyer} />
            <button type="button" className="boton boton--chico boton--flyer" disabled={generando}
              aria-label={`Descargar flyer de ${local.nombre} vs ${visita.nombre}`} title="Elegir foto y descargar flyer"
              aria-busy={generando} onClick={() => selectorFoto.current.click()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <circle cx="9" cy="10" r="1.8" />
                <path d="M4 18l5-5 4 4 3-3 4.5 4.5" />
              </svg>
            </button>
            </>
          )}
          {!partido.planilla && (
            <button type="button" className="boton boton--chico"
              aria-label={`${finalizado ? 'Corregir' : 'Cargar'} resultado de ${local.nombre} vs ${visita.nombre}`}
              onClick={() => { setModo('resultado'); setError('') }}>
              {finalizado ? 'Corregir resultado' : 'Cargar resultado'}
            </button>
          )}
          {!partido.noPresentado && (
            <button type="button" className={`boton boton--chico ${partido.planilla ? 'boton--primario' : ''}`}
              aria-label={`${partido.planilla ? 'Corregir' : 'Cargar'} puntos por jugador de ${local.nombre} vs ${visita.nombre}`}
              onClick={() => { setModo('planilla'); setError('') }}>
              {partido.planilla ? 'Corregir puntos por jugador' : 'Puntos por jugador'}
            </button>
          )}
          {finalizado ? (
            <button type="button" className="boton boton--chico"
              onClick={() => ejecutar(() => acciones.anularResultado(partido.id), `¿Anular el resultado${partido.planilla ? ' y los puntos por jugador' : ''}? El partido vuelve a quedar programado.`)}>
              Anular resultado
            </button>
          ) : (
            <>
              <button type="button" className="boton boton--chico" aria-label={`Editar ${local.nombre} vs ${visita.nombre}`}
                onClick={() => { setModo('editar'); setError('') }}>Editar</button>
              <button type="button" className="boton boton--chico" aria-label={`Quitar ${local.nombre} vs ${visita.nombre}`}
                onClick={() => ejecutar(() => acciones.eliminarPartido(partido.id), `¿Quitar el cruce ${local.nombre} vs ${visita.nombre}?`)}>
                Quitar
              </button>
            </>
          )}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </li>
  )
}
