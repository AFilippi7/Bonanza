import { useId, useState } from 'react'
import { useTorneo, useMvp } from '../../context/TorneoContext.jsx'
import { jugadoresDe } from '../../services/equipos.js'
import { reducirImagen, MENSAJES_IMAGEN } from '../../utils/imagenes.js'
import Escudo from '../equipos/Escudo.jsx'

// La foto va dentro de la base (que admite hasta 1 MB por documento): con este tamaño pesa unos 150 KB.
const FOTO = { ladoMaxPx: 1200, calidad: 0.75, pesoMaximo: 25 * 1024 * 1024, esFoto: true }

/** MVP de una fecha. La Mesa lo elige y sube la foto; el hincha solo lo ve cuando ya está elegido. */
export default function MvpFecha({ numero }) {
  const { estado, puedeEditar } = useTorneo()
  const { mvp, guardarMvp, quitarMvp } = useMvp(numero)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const idTitulo = useId()

  if (mvp === undefined) return null // todavía no llegó de la base: no dejar elegir encima
  const jugador = estado.jugadores.find((j) => j.id === mvp?.jugadorId)
  if (!jugador && !puedeEditar) return null
  const equipo = estado.equipos.find((e) => e.id === jugador?.equipoId)

  async function guardar(nuevo) {
    setError('')
    const resultado = await guardarMvp(nuevo)
    if (!resultado.ok) setError('No se pudo guardar el MVP. Revisá la conexión y probá de nuevo.')
  }

  async function subirFoto(evento) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    setError('')
    setOcupado(true)
    try {
      await guardar({ ...mvp, foto: await reducirImagen(archivo, FOTO) })
    } catch (e) {
      setError(MENSAJES_IMAGEN[e.message] ?? 'No se pudo cargar la foto.')
    }
    setOcupado(false)
  }

  function quitar() {
    if (window.confirm(`¿Quitar el MVP de la fecha ${numero}? Se borra también la foto.`)) quitarMvp()
  }

  return (
    <section className="panel mvp" aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className="mvp__titulo">MVP de la fecha {numero}</h2>
      {jugador && (
        <div className={`mvp__ficha ${mvp.foto ? 'mvp__ficha--con-foto' : ''}`}>
          {mvp.foto && <img className="mvp__foto" src={mvp.foto} alt={`Premiación de ${jugador.nombre}, MVP de la fecha ${numero}`} />}
          <div className="mvp__datos">
            {equipo && <Escudo equipo={equipo} tamano="grande" />}
            <p className="mvp__nombre">{jugador.nombre}</p>
            <p className="mvp__equipo">{equipo?.nombre} · N° {jugador.camiseta}</p>
          </div>
        </div>
      )}
      {puedeEditar && (
        <div className="mvp__mesa">
          <label className="campo campo--crece">
            Jugador
            <select value={jugador?.id ?? ''} onChange={(e) => e.target.value && guardar({ ...mvp, jugadorId: e.target.value })}>
              <option value="">Elegir jugador…</option>
              {estado.equipos.map((e) => (
                <optgroup key={e.id} label={e.nombre}>
                  {jugadoresDe(estado, e.id).map((j) => <option key={j.id} value={j.id}>{j.camiseta} · {j.nombre}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {jugador && (
            <>
              <label className="boton boton--archivo">
                {ocupado ? 'Subiendo…' : mvp.foto ? 'Cambiar foto' : 'Subir foto'}
                <input type="file" accept="image/*" className="solo-lectores" disabled={ocupado} onChange={subirFoto} />
              </label>
              <button type="button" className="boton boton--fantasma boton--peligro" onClick={quitar}>Quitar MVP</button>
            </>
          )}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
