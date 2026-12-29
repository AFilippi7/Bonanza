import { useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Encabezado from './components/layout/Encabezado.jsx'
import SubirAlCambiar from './components/layout/SubirAlCambiar.jsx'
import { useSesion, RUTA_HINCHA, RUTA_MESA } from './context/SesionContext.jsx'
import { useTorneo } from './context/TorneoContext.jsx'
import { useActualizacion } from './utils/actualizacion.js'
import IngresoMesa from './pages/IngresoMesa.jsx'
import Inicio from './pages/Inicio.jsx'
import Equipos from './pages/Equipos.jsx'
import Fixture from './pages/Fixture.jsx'
import Fecha from './pages/Fecha.jsx'
import PartidoEnVivo from './pages/PartidoEnVivo.jsx'
import Posiciones from './pages/Posiciones.jsx'
import Estadisticas from './pages/Estadisticas.jsx'
import Playoffs from './pages/Playoffs.jsx'
import { Privacidad, Terminos } from './pages/Legal.jsx'
import NoEncontrada from './pages/NoEncontrada.jsx'
import PiePagina from './components/layout/PiePagina.jsx'

/** La primera vez: la nube está vacía y la Mesa sube el torneo que tiene en este navegador. */
function AvisoNubeVacia() {
  const { estado, acciones, sincro } = useTorneo()
  const { esMesa } = useSesion()
  const [mensaje, setMensaje] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  if (!esMesa || !sincro.vacia) return null
  const hayDatos = estado.equipos.length > 0 || estado.partidos.length > 0

  async function subir() {
    setSubiendo(true)
    const r = await acciones.subirTodoALaNube()
    setSubiendo(false)
    setMensaje(r.ok ? '' : 'No se pudo subir. Revisá la conexión y que las reglas de Firebase estén cargadas.')
  }

  return (
    <section className="aviso-nube" role="status">
      <p>
        <strong>La nube todavía está vacía.</strong>{' '}
        {hayDatos
          ? `Subí el torneo de este navegador (${estado.equipos.length} equipos, ${estado.partidos.length} partidos) para que lo vean todos.`
          : 'Cargá los equipos o restaurá un respaldo: se sube solo.'}
      </p>
      {hayDatos && (
        <button type="button" className="boton boton--primario boton--chico" onClick={subir} disabled={subiendo}>
          {subiendo ? 'Subiendo…' : 'Subir a la nube'}
        </button>
      )}
      {mensaje && <p className="error" role="alert">{mensaje}</p>}
    </section>
  )
}

export default function App() {
  const { rol, esMesa } = useSesion()
  const { pathname } = useLocation()
  useActualizacion(rol !== 'cargando' && !esMesa)

  if (rol === 'cargando') {
    return <div className="cargando-app" role="status"><span className="solo-lectores">Cargando…</span></div>
  }
  if (pathname === RUTA_MESA && rol !== 'mesa') return <IngresoMesa />

  return (
    <>
      <SubirAlCambiar />
      <a className="salto" href="#contenido">Saltar al contenido</a>
      <Encabezado />
      <main id="contenido" className="contenido">
        <AvisoNubeVacia />
        <Routes>
          <Route path="/" element={<Inicio />} />
          {/* Mesa ya ingresada, o link viejo de hinchas: a la portada */}
          <Route path={RUTA_MESA} element={<Navigate to="/" replace />} />
          <Route path={RUTA_HINCHA} element={<Navigate to="/" replace />} />
          <Route path="/equipos" element={<Equipos />} />
          <Route path="/fixture" element={<Fixture />} />
          <Route path="/fecha" element={<Fecha />} />
          <Route path="/partido" element={<PartidoEnVivo />} />
          <Route path="/partido/:id" element={<PartidoEnVivo />} />
          <Route path="/posiciones" element={<Posiciones />} />
          <Route path="/estadisticas" element={<Estadisticas />} />
          {/* Por ahora solo para la Mesa: un hincha con el link cae en la portada */}
          <Route path="/playoffs" element={esMesa ? <Playoffs /> : <Navigate to="/" replace />} />
          <Route path="/privacidad" element={<Privacidad />} />
          <Route path="/terminos" element={<Terminos />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
      <PiePagina />
    </>
  )
}
