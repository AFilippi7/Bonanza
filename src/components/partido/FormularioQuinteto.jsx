import { useState } from 'react'
import { PARTIDO, PLANTEL } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorVivo } from '../../services/envivo.js'
import Escudo from '../equipos/Escudo.jsx'

const ETIQUETA_LADO = { local: 'Local', visita: 'Visita' }

/**
 * Elegir los 5 jugadores en cancha de uno o de los dos equipos.
 * `equipos`: [{ equipo, lado: 'local'|'visita' }]. `inicial`: { local: [ids], visita: [ids] }.
 * `onGuardar(seleccion)` devuelve { ok, error }.
 *
 * Cada jugador es una ficha tipo camiseta que se prende al elegirla; arriba, cinco
 * lugares muestran el quinteto que se va armando y los federados usados.
 */
export default function FormularioQuinteto({ equipos, inicial, eliminados = new Set(), etiquetaGuardar, onGuardar, onCancelar }) {
  const { estado } = useTorneo()
  const [seleccion, setSeleccion] = useState({ local: inicial?.local ?? [], visita: inicial?.visita ?? [] })
  const [error, setError] = useState('')

  const plantel = (equipoId) =>
    estado.jugadores.filter((j) => j.equipoId === equipoId).sort((a, b) => a.camiseta - b.camiseta)

  function alternar(lado, id) {
    setError('')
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

  // Estado de cada equipo para los contadores y el aviso de abajo
  const resumenes = equipos.map(({ equipo, lado }) => {
    const jugadores = plantel(equipo.id)
    const elegidos = seleccion[lado].map((id) => jugadores.find((j) => j.id === id)).filter(Boolean)
    const federados = elegidos.filter((j) => j.federado).length
    return { equipo, lado, jugadores, elegidos, federados }
  })
  const pendientes = resumenes.filter((r) => r.elegidos.length !== PARTIDO.jugadoresEnCancha)
  const pasados = resumenes.filter((r) => r.federados > PLANTEL.maxFederadosEnCancha)
  const listo = pendientes.length === 0 && pasados.length === 0

  let aviso = 'Quintetos listos'
  if (pasados.length > 0) aviso = `${pasados[0].equipo.nombre}: hasta ${PLANTEL.maxFederadosEnCancha} federados en cancha`
  else if (pendientes.length > 0) {
    const r = pendientes[0]
    const faltan = PARTIDO.jugadoresEnCancha - r.elegidos.length
    aviso = faltan > 0
      ? `${r.equipo.nombre}: ${faltan === 1 ? 'falta 1 jugador' : `faltan ${faltan} jugadores`}`
      : `${r.equipo.nombre}: sobran ${-faltan}`
  }

  return (
    <form className={`quinteto ${equipos.length > 1 ? 'quinteto--doble' : ''}`} onSubmit={enviar}>
      <div className="quinteto__equipos">
        {resumenes.map(({ equipo, lado, jugadores, elegidos, federados }, indice) => {
          const completo = elegidos.length === PARTIDO.jugadoresEnCancha
          const fedPasados = federados > PLANTEL.maxFederadosEnCancha
          return (
            <fieldset key={equipo.id} className="banco" data-completo={completo || undefined}
              style={{ '--color-equipo': equipo.color || undefined }}>
              <legend className="solo-lectores">{equipo.nombre}</legend>
              {equipos.length > 1 && indice === 1 && <span className="banco__vs" aria-hidden="true">VS</span>}

              <div className="banco__cabeza" aria-hidden="true">
                <Escudo equipo={equipo} tamano="chico" />
                <div className="banco__titulo">
                  <span className="banco__lado">{ETIQUETA_LADO[lado]}</span>
                  <span className="banco__nombre">{equipo.nombre}</span>
                </div>
              </div>

              <ul className="resumen solo-lectores" aria-label={`Selección de ${equipo.nombre}`}>
                <li>Elegidos: {elegidos.length} de {PARTIDO.jugadoresEnCancha}</li>
                <li>Federados: {federados} de {PLANTEL.maxFederadosEnCancha}</li>
              </ul>

              {/* Los cinco lugares del quinteto: se llenan con la camiseta de cada elegido */}
              <div className="banco__medidores" aria-hidden="true">
                <ol className="lugares">
                  {Array.from({ length: PARTIDO.jugadoresEnCancha }, (_, i) => {
                    const j = elegidos[i]
                    return (
                      <li key={j ? j.id : `vacio-${i}`} className={`lugar ${j ? 'lugar--lleno' : ''}`}>
                        {j ? j.camiseta : ''}
                      </li>
                    )
                  })}
                </ol>
                <span className={`banco__cuenta ${completo ? 'banco__cuenta--ok' : ''}`}>
                  {elegidos.length}<small>/{PARTIDO.jugadoresEnCancha}</small>
                </span>
                <span className={`banco__fed ${fedPasados ? 'banco__fed--pasado' : ''}`}>
                  <span className="pips">
                    {Array.from({ length: PLANTEL.maxFederadosEnCancha }, (_, i) => (
                      <span key={i} className={`pip ${i < federados ? 'pip--lleno' : ''}`} />
                    ))}
                  </span>
                  Fed {federados}/{PLANTEL.maxFederadosEnCancha}
                </span>
              </div>

              {jugadores.length === 0 && <p className="pendiente">Este equipo no tiene jugadores cargados.</p>}
              <ul className="fichas">
                {jugadores.map((j) => {
                  const marcado = seleccion[lado].includes(j.id)
                  const sinLugar = !marcado && elegidos.length >= PARTIDO.jugadoresEnCancha
                  const eliminado = eliminados.has(j.id)
                  return (
                    <li key={j.id}>
                      <label className={`ficha ${eliminado ? 'ficha--eliminado' : ''}`}>
                        <input className="ficha__control" type="checkbox" checked={marcado}
                          disabled={sinLugar || eliminado} onChange={() => alternar(lado, j.id)} />
                        <span className="ficha__numero">{j.camiseta}</span>
                        <span className="ficha__nombre">{j.nombre}</span>
                        <span className="ficha__marcas">
                          {j.federado && <span className="insignia insignia--fed">Federado</span>}
                          {eliminado && <span className="insignia insignia--alerta">Eliminado</span>}
                        </span>
                        <span className="ficha__check" aria-hidden="true" />
                      </label>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          )
        })}
      </div>

      <div className="quinteto__pie">
        <p className={`quinteto__aviso ${listo ? 'quinteto__aviso--listo' : ''}`} aria-live="polite">
          <span className="quinteto__luz" aria-hidden="true" />{aviso}
        </p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="acciones">
          {onCancelar && <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>}
          <button type="submit" className="boton boton--primario">{etiquetaGuardar}</button>
        </div>
      </div>
    </form>
  )
}
