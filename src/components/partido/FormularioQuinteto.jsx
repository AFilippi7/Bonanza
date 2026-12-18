import { useState } from 'react'
import { PARTIDO, PLANTEL } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorVivo } from '../../services/envivo.js'

/**
 * Elegir los 5 jugadores en cancha de uno o de los dos equipos.
 * `equipos`: [{ equipo, lado: 'local'|'visita' }]. `inicial`: { local: [ids], visita: [ids] }.
 * `onGuardar(seleccion)` devuelve { ok, error }.
 */
export default function FormularioQuinteto({ equipos, inicial, eliminados = new Set(), etiquetaGuardar, onGuardar, onCancelar }) {
  const { estado } = useTorneo()
  const [seleccion, setSeleccion] = useState({ local: inicial?.local ?? [], visita: inicial?.visita ?? [] })
  const [error, setError] = useState('')

  const plantel = (equipoId) =>
    estado.jugadores.filter((j) => j.equipoId === equipoId).sort((a, b) => a.camiseta - b.camiseta)

  function alternar(lado, id) {
    setSeleccion((s) => ({
      ...s,
      [lado]: s[lado].includes(id) ? s[lado].filter((x) => x !== id) : [...s[lado], id],
    }))
  }

  function enviar(evento) {
    evento.preventDefault()
    const resultado = onGuardar(seleccion)
    if (!resultado.ok) {
      setError(textoErrorVivo(resultado.error) + (resultado.equipo ? ` (${resultado.equipo})` : ''))
    } else {
      setError('')
    }
  }

  return (
    <form className="quinteto" onSubmit={enviar}>
      <div className="quinteto__equipos">
        {equipos.map(({ equipo, lado }) => {
          const jugadores = plantel(equipo.id)
          const elegidos = jugadores.filter((j) => seleccion[lado].includes(j.id))
          const federados = elegidos.filter((j) => j.federado).length
          const completo = elegidos.length === PARTIDO.jugadoresEnCancha
          return (
            <fieldset key={equipo.id} className="planilla-equipo">
              <legend>{equipo.nombre}</legend>
              <ul className="resumen" aria-label={`Selección de ${equipo.nombre}`}>
                <li className={completo ? 'resumen__ok' : ''}>Elegidos: {elegidos.length} de {PARTIDO.jugadoresEnCancha}</li>
                <li className={federados > PLANTEL.maxFederadosEnCancha ? 'resumen__falta' : ''}>
                  Federados: {federados} de {PLANTEL.maxFederadosEnCancha}
                </li>
              </ul>
              {jugadores.length === 0 && <p className="pendiente">Este equipo no tiene jugadores cargados.</p>}
              <ul className="lista-simple lista-quinteto">
                {jugadores.map((j) => {
                  const marcado = seleccion[lado].includes(j.id)
                  const sinLugar = !marcado && elegidos.length >= PARTIDO.jugadoresEnCancha
                  return (
                    <li key={j.id}>
                      <label className="opcion-jugador">
                        <input type="checkbox" checked={marcado} disabled={sinLugar || eliminados.has(j.id)}
                          onChange={() => alternar(lado, j.id)} />
                        <span className="cifra opcion-jugador__numero">{j.camiseta}</span>
                        <span>{j.nombre}</span>
                        {j.federado && <span className="insignia">Federado</span>}
                        {eliminados.has(j.id) && <span className="insignia insignia--alerta">Eliminado</span>}
                      </label>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          )
        })}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="acciones">
        <button type="submit" className="boton boton--primario">{etiquetaGuardar}</button>
        {onCancelar && <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>}
      </div>
    </form>
  )
}
