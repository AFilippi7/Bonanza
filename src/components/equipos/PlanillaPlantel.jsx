import { useMemo, useRef, useState } from 'react'
import { PLANTEL } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { jugadoresDe, resumenPlantel, textoError } from '../../services/equipos.js'
import { partidosDeJugador } from '../../games/estadisticas.js'
import JugadorHincha from './JugadorHincha.jsx'

const NUEVO_VACIO = { camiseta: '', nombre: '', federado: false }

/** Planilla de plantel: tabla de jugadores con federado, capitán y alta rápida. */
export default function PlanillaPlantel({ equipo }) {
  const { estado, acciones, puedeEditar } = useTorneo()
  const [error, setError] = useState('')
  const [editandoId, setEditandoId] = useState(null)
  const [borrador, setBorrador] = useState({ camiseta: '', nombre: '' })
  const [nuevo, setNuevo] = useState(NUEVO_VACIO)
  const campoCamiseta = useRef(null)

  const jugadores = useMemo(
    () => [...jugadoresDe(estado, equipo.id)].sort((a, b) => a.camiseta - b.camiseta),
    [estado, equipo.id],
  )
  const resumen = resumenPlantel(estado, equipo.id)

  // Ejecuta una acción y muestra el motivo si el servicio la rechaza.
  function intentar(accion) {
    const resultado = accion()
    setError(resultado.ok ? '' : textoError(resultado.error))
    return resultado.ok
  }

  function agregar(evento) {
    evento.preventDefault()
    if (intentar(() => acciones.agregarJugador(equipo.id, nuevo))) {
      setNuevo(NUEVO_VACIO)
      campoCamiseta.current?.focus() // listo para cargar el siguiente
    }
  }

  function empezarEdicion(jugador) {
    setEditandoId(jugador.id)
    setBorrador({ camiseta: String(jugador.camiseta), nombre: jugador.nombre })
    setError('')
  }

  function guardarEdicion(id) {
    if (intentar(() => acciones.editarJugador(id, borrador))) setEditandoId(null)
  }

  function quitar(jugador) {
    if (window.confirm(`¿Quitar a ${jugador.nombre} del plantel?`)) {
      intentar(() => acciones.eliminarJugador(jugador.id))
    }
  }

  const fedLlenos = resumen.federados >= PLANTEL.maxFederadosPorEquipo

  return (
    <div className="planilla">
      <ul className="resumen solo-lectores" aria-label="Resumen del plantel">
        <li>Jugadores: {resumen.total} de {PLANTEL.maxJugadores}</li>
        <li>Federados: {resumen.federados} de {PLANTEL.maxFederadosPorEquipo}</li>
        <li>Capitán: {resumen.capitan ? resumen.capitan.nombre : 'sin elegir'}</li>
        {puedeEditar && (
          <li>
            {resumen.puedeJugar
              ? 'Plantel completo para jugar'
              : `Faltan ${resumen.faltanParaJugar} jugadores para poder jugar`}
          </li>
        )}
      </ul>

      {/* Lo mismo, para leer de un vistazo */}
      <dl className={`datos-plantel ${puedeEditar ? '' : 'datos-plantel--lectura'}`} aria-hidden="true">
        <div className="dato">
          <dt>Jugadores</dt>
          <dd><strong>{resumen.total}</strong><small>/{PLANTEL.maxJugadores}</small></dd>
        </div>
        <div className="dato">
          <dt>Federados</dt>
          <dd>
            <strong>{resumen.federados}</strong><small>/{PLANTEL.maxFederadosPorEquipo}</small>
            <span className={`pips ${fedLlenos ? 'pips--lleno-fed' : ''}`}>
              {Array.from({ length: PLANTEL.maxFederadosPorEquipo }, (_, i) => (
                <span key={i} className={`pip ${i < resumen.federados ? 'pip--lleno' : ''}`} />
              ))}
            </span>
          </dd>
        </div>
        <div className="dato dato--capitan">
          <dt>Capitán</dt>
          <dd>{resumen.capitan
            ? <><span className="marca-capitan">C</span><span className="dato__nombre">{resumen.capitan.nombre.split(' ')[0]}</span></>
            : <span className="dato__vacio">Sin elegir</span>}</dd>
        </div>
        {/* Control de la Mesa: al hincha no le dice nada */}
        {puedeEditar && (
          <div className={`dato dato--estado ${resumen.puedeJugar ? 'dato--ok' : 'dato--falta'}`}>
            <dt>Estado</dt>
            <dd>
              <span className="dato__luz" />
              {resumen.puedeJugar ? 'Listo para jugar' : `Faltan ${resumen.faltanParaJugar}`}
            </dd>
          </div>
        )}
      </dl>

      {jugadores.length > 0 && !puedeEditar && (
        <ul className="plantel plantel--lectura" aria-label={`Plantel de ${equipo.nombre}`}>
          {jugadores.map((j) => (
            <JugadorHincha key={j.id} jugador={j} partidos={partidosDeJugador(estado, j)}
              equipoDe={(id) => estado.equipos.find((e) => e.id === id)} />
          ))}
        </ul>
      )}

      {jugadores.length > 0 && puedeEditar && (
        <ul className="plantel" aria-label={`Plantel de ${equipo.nombre}`}>
          {jugadores.map((j) =>
            editandoId === j.id ? (
              <li key={j.id} className="jugador-plantel jugador-plantel--editando">
                <input className="entrada entrada--numero jugador-plantel__entrada-numero" type="number" aria-label="Editar camiseta"
                  value={borrador.camiseta} onChange={(e) => setBorrador({ ...borrador, camiseta: e.target.value })} />
                <input className="entrada jugador-plantel__entrada-nombre" aria-label="Editar nombre" value={borrador.nombre}
                  onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })} />
                <div className="jugador-plantel__acciones">
                  <button type="button" className="boton boton--chico boton--primario" onClick={() => guardarEdicion(j.id)}>Guardar</button>
                  <button type="button" className="boton boton--chico" onClick={() => setEditandoId(null)}>Cancelar</button>
                </div>
              </li>
            ) : (
              <li key={j.id} className={`jugador-plantel ${j.capitan ? 'jugador-plantel--capitan' : ''}`}>
                <span className="jugador-plantel__numero">{j.camiseta}</span>
                <span className="jugador-plantel__nombre">{j.nombre}</span>
                <div className="jugador-plantel__marcas">
                  <label className="interruptor interruptor--fed" title="Federado">
                    <input type="checkbox" aria-label={`Federado: ${j.nombre}`} checked={j.federado}
                      onChange={(e) => intentar(() => acciones.editarJugador(j.id, { federado: e.target.checked }))} />
                    <span aria-hidden="true">Fed</span>
                  </label>
                  <label className="interruptor interruptor--capitan" title="Capitán">
                    <input type="radio" name={`capitan-${equipo.id}`} aria-label={`Capitán: ${j.nombre}`}
                      checked={j.capitan} onChange={() => intentar(() => acciones.definirCapitan(j.id))} />
                    <span aria-hidden="true">C</span>
                  </label>
                </div>
                <div className="jugador-plantel__acciones">
                  <button type="button" className="boton-icono" aria-label={`Editar ${j.nombre}`} title="Editar" onClick={() => empezarEdicion(j)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.5 2.5l2 2L6 12H4v-2z" /></svg>
                  </button>
                  <button type="button" className="boton-icono boton-icono--peligro" aria-label={`Quitar ${j.nombre}`} title="Quitar" onClick={() => quitar(j)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      {puedeEditar && <form className="fila-nueva alta-jugador" onSubmit={agregar}>
        <label className="campo campo--numero">
          <span>Camiseta</span>
          <input ref={campoCamiseta} className="entrada entrada--numero" type="number"
            min={PLANTEL.camiseta.min} max={PLANTEL.camiseta.max} placeholder="#"
            value={nuevo.camiseta} onChange={(e) => setNuevo({ ...nuevo, camiseta: e.target.value })} />
        </label>
        <label className="campo campo--crece">
          <span>Nombre del jugador</span>
          <input className="entrada" value={nuevo.nombre} maxLength={40} placeholder="Nombre y apellido"
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
        </label>
        <label className="interruptor interruptor--fed interruptor--grande">
          <input type="checkbox" checked={nuevo.federado}
            onChange={(e) => setNuevo({ ...nuevo, federado: e.target.checked })} />
          <span>Federado</span>
        </label>
        <button type="submit" className="boton boton--primario">Agregar jugador</button>
      </form>}
    </div>
  )
}
