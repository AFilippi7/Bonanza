import { useMemo, useRef, useState } from 'react'
import { PLANTEL } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { jugadoresDe, resumenPlantel, textoError } from '../../services/equipos.js'

const NUEVO_VACIO = { camiseta: '', nombre: '', federado: false }

/** Planilla de plantel: tabla de jugadores con federado, capitán y alta rápida. */
export default function PlanillaPlantel({ equipo }) {
  const { estado, acciones } = useTorneo()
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

  return (
    <div className="planilla">
      <ul className="resumen" aria-label="Resumen del plantel">
        <li>Jugadores: {resumen.total} de {PLANTEL.maxJugadores}</li>
        <li>Federados: {resumen.federados} de {PLANTEL.maxFederadosPorEquipo}</li>
        <li>Capitán: {resumen.capitan ? resumen.capitan.nombre : 'sin elegir'}</li>
        <li className={resumen.puedeJugar ? 'resumen__ok' : 'resumen__falta'}>
          {resumen.puedeJugar
            ? 'Plantel completo para jugar'
            : `Faltan ${resumen.faltanParaJugar} jugadores para poder jugar`}
        </li>
      </ul>

      {jugadores.length > 0 && (
        <div className="tabla-wrap">
          <table className="tabla">
            <caption className="solo-lectores">Plantel de {equipo.nombre}</caption>
            <thead>
              <tr>
                <th scope="col">N°</th>
                <th scope="col">Jugador</th>
                <th scope="col">Federado</th>
                <th scope="col">Capitán</th>
                <th scope="col"><span className="solo-lectores">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {jugadores.map((j) =>
                editandoId === j.id ? (
                  <tr key={j.id}>
                    <td>
                      <input className="entrada entrada--numero" type="number" aria-label="Editar camiseta"
                        value={borrador.camiseta} onChange={(e) => setBorrador({ ...borrador, camiseta: e.target.value })} />
                    </td>
                    <td>
                      <input className="entrada" aria-label="Editar nombre" value={borrador.nombre}
                        onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })} />
                    </td>
                    <td colSpan={2} />
                    <td className="tabla__acciones">
                      <button type="button" className="boton boton--chico boton--primario" onClick={() => guardarEdicion(j.id)}>Guardar</button>
                      <button type="button" className="boton boton--chico" onClick={() => setEditandoId(null)}>Cancelar</button>
                    </td>
                  </tr>
                ) : (
                  <tr key={j.id}>
                    <td className="cifra">{j.camiseta}</td>
                    <td>{j.nombre}</td>
                    <td>
                      <input type="checkbox" aria-label={`Federado: ${j.nombre}`} checked={j.federado}
                        onChange={(e) => intentar(() => acciones.editarJugador(j.id, { federado: e.target.checked }))} />
                    </td>
                    <td>
                      <input type="radio" name={`capitan-${equipo.id}`} aria-label={`Capitán: ${j.nombre}`}
                        checked={j.capitan} onChange={() => intentar(() => acciones.definirCapitan(j.id))} />
                    </td>
                    <td className="tabla__acciones">
                      <button type="button" className="boton boton--chico" aria-label={`Editar ${j.nombre}`} onClick={() => empezarEdicion(j)}>Editar</button>
                      <button type="button" className="boton boton--chico" aria-label={`Quitar ${j.nombre}`} onClick={() => quitar(j)}>Quitar</button>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      <form className="fila-nueva" onSubmit={agregar}>
        <label className="campo campo--numero">
          <span>Camiseta</span>
          <input ref={campoCamiseta} className="entrada entrada--numero" type="number"
            min={PLANTEL.camiseta.min} max={PLANTEL.camiseta.max}
            value={nuevo.camiseta} onChange={(e) => setNuevo({ ...nuevo, camiseta: e.target.value })} />
        </label>
        <label className="campo campo--crece">
          <span>Nombre del jugador</span>
          <input className="entrada" value={nuevo.nombre} maxLength={40}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
        </label>
        <label className="campo campo--check">
          <input type="checkbox" checked={nuevo.federado}
            onChange={(e) => setNuevo({ ...nuevo, federado: e.target.checked })} />
          <span>Federado</span>
        </label>
        <button type="submit" className="boton boton--primario">Agregar jugador</button>
      </form>
    </div>
  )
}
