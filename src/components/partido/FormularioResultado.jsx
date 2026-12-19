import { useState } from 'react'
import { textoErrorPartido } from '../../services/partidos.js'
import { usaMouse } from '../../utils/pantalla.js'

/** Resultado final de un partido: puntos de cada equipo o no presentación. */
export default function FormularioResultado({ partido, local, visita, onGuardar, onCancelar }) {
  const tipoInicial = partido.noPresentado ? `no_presentado_${partido.noPresentado}` : 'jugado'
  const [tipo, setTipo] = useState(tipoInicial)
  const [puntosLocal, setPuntosLocal] = useState(partido.marcador ? String(partido.marcador.local) : '')
  const [puntosVisita, setPuntosVisita] = useState(partido.marcador ? String(partido.marcador.visita) : '')
  const [error, setError] = useState('')

  function enviar(evento) {
    evento.preventDefault()
    const resultado = onGuardar({ tipo, local: puntosLocal, visita: puntosVisita })
    if (!resultado.ok) setError(textoErrorPartido(resultado.error))
  }

  return (
    <form className="fila-nueva" onSubmit={enviar}>
      <label className="campo">
        <span>Resultado</span>
        <select className="entrada" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="jugado">Se jugó</option>
          <option value="no_presentado_local">No se presentó {local.nombre}</option>
          <option value="no_presentado_visita">No se presentó {visita.nombre}</option>
        </select>
      </label>
      {tipo === 'jugado' && (
        <>
          <label className="campo campo--numero">
            <span>Puntos de {local.nombre}</span>
            <input className="entrada entrada--numero" type="number" min="0" value={puntosLocal}
              onChange={(e) => setPuntosLocal(e.target.value)} autoFocus={usaMouse()} />
          </label>
          <label className="campo campo--numero">
            <span>Puntos de {visita.nombre}</span>
            <input className="entrada entrada--numero" type="number" min="0" value={puntosVisita}
              onChange={(e) => setPuntosVisita(e.target.value)} />
          </label>
        </>
      )}
      <button type="submit" className="boton boton--primario">Guardar resultado</button>
      <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>
      {error && <p className="error error--fila" role="alert">{error}</p>}
    </form>
  )
}
