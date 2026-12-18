import { useState } from 'react'
import { FALTAS } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorPartido } from '../../services/partidos.js'

const CAMPOS = [
  ['puntos', 'Puntos'],
  ['triples', 'Triples'],
  ['faltas', 'Faltas'],
]

/**
 * Puntos por jugador de un partido ya terminado.
 * El resultado final sale de la suma de los puntos de cada equipo.
 */
export default function FormularioPlanilla({ partido, local, visita, onGuardar, onCancelar }) {
  const { estado } = useTorneo()
  const [valores, setValores] = useState(() =>
    Object.fromEntries(
      (partido.planilla ?? []).map((l) => [
        l.jugadorId,
        { puntos: String(l.puntos || ''), triples: String(l.triples || ''), faltas: String(l.faltas || '') },
      ]),
    ),
  )
  const [error, setError] = useState('')

  const plantel = (equipo) =>
    estado.jugadores.filter((j) => j.equipoId === equipo.id).sort((a, b) => a.camiseta - b.camiseta)
  const equipos = [local, visita].map((equipo) => ({ equipo, jugadores: plantel(equipo) }))

  const cambiar = (jugadorId, campo, valor) =>
    setValores((v) => ({ ...v, [jugadorId]: { ...v[jugadorId], [campo]: valor } }))

  const total = (jugadores) => jugadores.reduce((suma, j) => suma + (Number(valores[j.id]?.puntos) || 0), 0)
  const totales = equipos.map(({ jugadores }) => total(jugadores))

  function enviar(evento) {
    evento.preventDefault()
    const lineas = equipos.flatMap(({ jugadores }) =>
      jugadores.map((j) => ({ jugadorId: j.id, ...valores[j.id] })),
    )
    const resultado = onGuardar(lineas)
    if (!resultado.ok) {
      const quien = resultado.jugador ? ` (${resultado.jugador})` : ''
      setError(textoErrorPartido(resultado.error) + quien)
    }
  }

  const sinPlantel = equipos.filter(({ jugadores }) => jugadores.length === 0)

  return (
    <form className="planilla-partido" onSubmit={enviar}>
      <p className="pendiente">
        Dejá vacío a quien no anotó. Triples: cuántos triples convirtió (ya están incluidos en sus puntos).
        Faltas: hasta {FALTAS.maxPorJugador}. El resultado final es la suma de los puntos de cada equipo.
      </p>
      {partido.vivo && (
        <p className="aviso">
          Este partido se jugó con el partido en vivo. Si lo corregís acá, se descarta el detalle de lo que pasó
          (eventos y cambios) y quedan solo estos totales.
        </p>
      )}

      <div className="planilla-partido__equipos">
        {equipos.map(({ equipo, jugadores }, i) => (
          <fieldset key={equipo.id} className="planilla-equipo">
            <legend>{equipo.nombre}</legend>
            {jugadores.length === 0 ? (
              <p className="pendiente">Cargá primero los jugadores de {equipo.nombre} en la sección Equipos.</p>
            ) : (
              <div className="tabla-wrap">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">N°</th>
                      <th scope="col">Jugador</th>
                      {CAMPOS.map(([clave, texto]) => <th key={clave} scope="col" className="num">{texto}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {jugadores.map((j) => (
                      <tr key={j.id}>
                        <td className="cifra">{j.camiseta}</td>
                        <td>{j.nombre}</td>
                        {CAMPOS.map(([clave, texto]) => (
                          <td key={clave} className="num">
                            <input className="entrada entrada--numero" type="number" min="0"
                              aria-label={`${texto} de ${j.nombre}`}
                              value={valores[j.id]?.[clave] ?? ''}
                              onChange={(e) => cambiar(j.id, clave, e.target.value)} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="resumen__ok">Total de {equipo.nombre}: {totales[i]}</p>
          </fieldset>
        ))}
      </div>

      <p className="planilla-partido__resultado">
        Resultado: {local.nombre} {totales[0]} – {totales[1]} {visita.nombre}
      </p>
      {sinPlantel.length > 0 && (
        <p className="aviso">Falta cargar los jugadores de {sinPlantel.map(({ equipo }) => equipo.nombre).join(' y ')}.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="acciones">
        <button type="submit" className="boton boton--primario">Guardar puntos por jugador</button>
        <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
