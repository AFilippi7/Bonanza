import { useRef, useState } from 'react'
import { textoErrorPartido } from '../../services/partidos.js'

/**
 * Alta y edición de un cruce. `onGuardar(datos)` devuelve { ok, error }.
 * Al agregar, conserva jornada y fecha para cargar rápido los partidos de una misma jornada.
 */
export default function FormularioPartido({ equipos, inicial, etiquetaGuardar, onGuardar, onCancelar }) {
  const [v, setV] = useState({
    jornada: inicial ? String(inicial.jornada) : '1',
    localId: inicial?.localId ?? '',
    visitaId: inicial?.visitaId ?? '',
    fecha: inicial?.fecha ?? '',
    hora: inicial?.hora ?? '',
  })
  const [error, setError] = useState('')
  const campoLocal = useRef(null)
  const cambiar = (campo) => (e) => setV({ ...v, [campo]: e.target.value })

  function enviar(evento) {
    evento.preventDefault()
    const resultado = onGuardar(v)
    if (!resultado.ok) {
      setError(textoErrorPartido(resultado.error))
      return
    }
    setError('')
    if (!inicial) {
      setV({ ...v, localId: '', visitaId: '', hora: '' })
      campoLocal.current?.focus()
    }
  }

  const opciones = () => equipos.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)

  return (
    <form className="fila-nueva" onSubmit={enviar}>
      <label className="campo campo--numero">
        <span>Jornada</span>
        <input className="entrada entrada--numero" type="number" min="1" value={v.jornada} onChange={cambiar('jornada')} />
      </label>
      <label className="campo campo--crece">
        <span>Local</span>
        <select ref={campoLocal} className="entrada" value={v.localId} onChange={cambiar('localId')}>
          <option value="">Elegí un equipo</option>
          {opciones()}
        </select>
      </label>
      <label className="campo campo--crece">
        <span>Visita</span>
        <select className="entrada" value={v.visitaId} onChange={cambiar('visitaId')}>
          <option value="">Elegí un equipo</option>
          {opciones()}
        </select>
      </label>
      <label className="campo">
        <span>Fecha</span>
        <input className="entrada" type="date" value={v.fecha} onChange={cambiar('fecha')} />
      </label>
      <label className="campo">
        <span>Hora</span>
        <input className="entrada" type="time" value={v.hora} onChange={cambiar('hora')} />
      </label>
      <button type="submit" className="boton boton--primario">{etiquetaGuardar}</button>
      {onCancelar && <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>}
      {error && <p className="error error--fila" role="alert">{error}</p>}
    </form>
  )
}
