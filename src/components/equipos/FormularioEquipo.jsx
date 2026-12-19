import { useState } from 'react'
import { reducirImagen, MENSAJES_IMAGEN } from '../../utils/imagenes.js'
import { textoError } from '../../services/equipos.js'
import Escudo from './Escudo.jsx'
import { usaMouse } from '../../utils/pantalla.js'

// Colores rápidos: los más comunes en camisetas; el selector sigue disponible para cualquier otro.
const COLORES = ['#f2661c', '#e11d48', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#f5f5f5']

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
    <form className="formulario formulario-equipo" onSubmit={enviar} style={{ '--color-equipo': color }}>
      {/* Vista previa: así se va a ver el equipo en el fixture y en el partido */}
      <div className="formulario-equipo__previa" aria-hidden="true">
        <Escudo equipo={{ nombre: nombre.trim() || 'Equipo', color, logo }} tamano="grande" />
        <span className="formulario-equipo__nombre">{nombre.trim() || 'Nombre del equipo'}</span>
      </div>

      <label className="campo">
        <span>Nombre del equipo</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} autoFocus={usaMouse()} />
      </label>

      <div className="campo">
        <span id="titulo-color">Color</span>
        <div className="muestras" role="group" aria-labelledby="titulo-color">
          {COLORES.map((c) => (
            <button key={c} type="button" className="muestra" style={{ '--muestra': c }}
              aria-label={`Usar color ${c}`} aria-pressed={color.toLowerCase() === c}
              onClick={() => setColor(c)} />
          ))}
          <label className="muestra muestra--libre" title="Otro color">
            <span className="solo-lectores">Color del equipo</span>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
      </div>

      <div className="campo">
        <span>Logo (opcional)</span>
        <div className="logo-previa">
          <label className="boton boton--chico boton--archivo">
            {logo ? 'Cambiar logo' : 'Subir logo'}
            <input className="solo-lectores" type="file" accept="image/*" onChange={elegirLogo} aria-label="Logo (opcional)" />
          </label>
          {logo && (
            <button type="button" className="boton boton--chico boton--fantasma" onClick={() => setLogo(null)}>
              Quitar logo
            </button>
          )}
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="acciones">
        <button type="submit" className="boton boton--primario">{etiquetaGuardar}</button>
        <button type="button" className="boton" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
