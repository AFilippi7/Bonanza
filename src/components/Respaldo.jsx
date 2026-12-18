import { useRef, useState } from 'react'
import { exportarTodo, importarTodo, almacenamientoPersistente } from '../storage/almacenamiento.js'
import { useTorneo } from '../context/TorneoContext.jsx'

const MENSAJES = {
  archivo_invalido: 'El archivo no es un respaldo del torneo.',
  version_no_soportada: 'El respaldo es de una versión más nueva de la app.',
  sin_espacio: 'No hay espacio suficiente en el navegador para restaurar el respaldo.',
  error_desconocido: 'No se pudo restaurar el respaldo.',
}

export default function Respaldo() {
  const { acciones } = useTorneo()
  const entrada = useRef(null)
  const [mensaje, setMensaje] = useState('')

  function descargar() {
    const respaldo = exportarTodo()
    const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const fecha = new Date().toISOString().slice(0, 10)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `torneo-bonanza-${fecha}.json`
    enlace.click()
    URL.revokeObjectURL(url)
    setMensaje('Respaldo descargado.')
  }

  async function restaurar(evento) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    if (!window.confirm('Esto reemplaza todos los datos actuales por los del respaldo. ¿Continuar?')) return
    try {
      const resultado = importarTodo(JSON.parse(await archivo.text()))
      if (resultado.ok) {
        // Las pantallas muestran el estado del contexto: hay que actualizarlo con los datos nuevos.
        acciones.recargar()
        setMensaje('Respaldo restaurado.')
      } else {
        setMensaje(MENSAJES[resultado.error] ?? MENSAJES.error_desconocido)
      }
    } catch {
      setMensaje(MENSAJES.archivo_invalido)
    }
  }

  return (
    <section className="panel" aria-labelledby="titulo-respaldo">
      <h2 id="titulo-respaldo">Respaldo de datos</h2>
      <p>
        Los datos viven en este navegador. Si borrás los datos del sitio o cambiás de compu, se pierden:
        descargá un respaldo después de cada jornada.
      </p>
      {!almacenamientoPersistente() && (
        <p className="aviso" role="alert">
          Este navegador bloquea el almacenamiento: los datos se pierden al cerrar la pestaña.
        </p>
      )}
      <div className="acciones">
        <button type="button" className="boton boton--primario" onClick={descargar}>
          Descargar respaldo
        </button>
        <button type="button" className="boton" onClick={() => entrada.current?.click()}>
          Restaurar respaldo
        </button>
        <input ref={entrada} type="file" accept="application/json" hidden onChange={restaurar} />
      </div>
      <p role="status" className="estado">{mensaje}</p>
    </section>
  )
}
