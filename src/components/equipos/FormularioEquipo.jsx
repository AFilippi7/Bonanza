import { useState } from 'react'
import { reducirImagen, MENSAJES_IMAGEN } from '../../utils/imagenes.js'
import { textoError } from '../../services/equipos.js'
import Escudo from './Escudo.jsx'

/**
 * Alta y edición de un equipo.
 * `onGuardar(datos)` devuelve { ok, error }: si falla, el formulario muestra el motivo.
 */
export default function FormularioEquipo({ inicial, etiquetaGuardar, onGuardar, onCancelar }) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [color, setColor] = useState(inicial?.color ?? '#f2661c')
  const [logo, setLogo] = useState(inicial?.logo ?? null)
  const [error, setError] = useState('')

  async function elegirLogo(evento) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    try {
      setLogo(await reducirImagen(archivo))
      setError('')
    } catch (e) {
      setError(MENSAJES_IMAGEN[e.message] ?? MENSAJES_IMAGEN.imagen_ilegible)
    }
  }

  function enviar(evento) {
    evento.preventDefault()
    const resultado = onGuardar({ nombre, color, logo })
    if (!resultado.ok) setError(textoError(resultado.error))
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <label className="campo">
        <span>Nombre del equipo</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} autoFocus />
      </label>

      <label className="campo campo--corto">
        <span>Color del equipo</span>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </label>

      <div className="campo">
        <label className="campo">
          <span>Logo (opcional)</span>
          <input type="file" accept="image/*" onChange={elegirLogo} />
        </label>
        {logo && (
          <div className="logo-previa">
            <Escudo equipo={{ nombre: nombre || 'Equipo', color, logo }} />
            <button type="button" className="boton boton--chico" onClick={() => setLogo(null)}>
              Quitar logo
            </button>
          </div>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="acciones">
        <button type="submit" className="boton boton--primario">{etiquetaGuardar}</button>
        <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
