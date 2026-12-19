import { useState } from 'react'
import { FALTAS } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorVivo } from '../../services/envivo.js'
import { etiquetaPeriodo } from '../../games/partidoVivo.js'
import { formatearReloj } from '../../utils/formato.js'

const CANTIDAD_INICIAL = 8

/** Lista de lo ocurrido en el partido, con opción de deshacer o borrar puntos y faltas. */
export default function RegistroEventos({ partido }) {
  const { estado, acciones, puedeEditar } = useTorneo()
  const [verTodos, setVerTodos] = useState(false)
  const [error, setError] = useState('')

  const jugador = (id) => estado.jugadores.find((j) => j.id === id)
  const equipo = (id) => estado.equipos.find((e) => e.id === id)
  const eventos = [...partido.vivo.eventos].reverse()
  const visibles = verTodos ? eventos : eventos.slice(0, CANTIDAD_INICIAL)
  const ultimoBorrable = eventos.find((e) => e.tipo === 'punto' || e.tipo === 'falta')

  const describir = (e) => {
    if (e.tipo === 'punto') return `${jugador(e.jugadorId)?.nombre} +${e.valor}`
    if (e.tipo === 'tecnica_banco') return `Técnica al banco de ${equipo(e.equipoId)?.nombre}`
    if (e.tipo === 'falta') return `Falta ${FALTAS.tipos[e.clase]?.etiqueta.toLowerCase()} de ${jugador(e.jugadorId)?.nombre}`
    return `Cambio en ${equipo(e.equipoId)?.nombre}: entra ${jugador(e.entraId)?.nombre}, sale ${jugador(e.saleId)?.nombre}`
  }

  function borrar(id) {
    const r = acciones.eliminarEvento(partido.id, id)
    setError(r.ok ? '' : textoErrorVivo(r.error))
  }

  return (
    <section className="panel registro-vivo" aria-labelledby="titulo-registro">
      <div className="registro__cabecera">
        <h2 id="titulo-registro">Lo que pasó en el partido</h2>
        {puedeEditar && (
          <button type="button" className="boton boton--chico" disabled={!ultimoBorrable}
            onClick={() => borrar(ultimoBorrable.id)}>
            Deshacer último punto o falta
          </button>
        )}
      </div>
      {eventos.length === 0 && <p className="pendiente">Todavía no se cargó nada.</p>}
      <ul className="registro">
        {visibles.map((e) => (
          <li key={e.id} className={`registro__evento registro__evento--${e.tipo}`}>
            <span className="registro__cuando">{etiquetaPeriodo(e.periodo)}, {formatearReloj(e.reloj)}</span>
            <span>{describir(e)}</span>
            {puedeEditar && e.tipo !== 'cambio' && (
              <button type="button" className="boton boton--chico" aria-label={`Borrar: ${describir(e)}`} onClick={() => borrar(e.id)}>
                Borrar
              </button>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      {eventos.length > CANTIDAD_INICIAL && (
        <button type="button" className="boton boton--chico" onClick={() => setVerTodos(!verTodos)}>
          {verTodos ? 'Ver solo los últimos' : `Ver los ${eventos.length} eventos`}
        </button>
      )}
    </section>
  )
}
