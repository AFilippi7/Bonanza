import { useState } from 'react'
import { TORNEO } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { resumenPlantel, textoError } from '../services/equipos.js'
import Escudo from '../components/equipos/Escudo.jsx'
import FormularioEquipo from '../components/equipos/FormularioEquipo.jsx'
import PlanillaPlantel from '../components/equipos/PlanillaPlantel.jsx'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import { useRevelarAlScroll } from '../utils/animaciones.js'

export default function Equipos() {
  const { estado, acciones } = useTorneo()
  const raiz = useRevelarAlScroll('.lista-equipos li', [], { y: 16, stagger: 0.05 })
  const [seleccionadoId, setSeleccionadoId] = useState(null)
  const [modo, setModo] = useState(null) // null | 'nuevo' | 'editar'
  const [aviso, setAviso] = useState('')

  const { equipos } = estado
  const seleccionado = equipos.find((e) => e.id === seleccionadoId) ?? equipos[0] ?? null
  const cupoCompleto = equipos.length >= TORNEO.maxEquipos

  function crear(datos) {
    const resultado = acciones.crearEquipo(datos)
    if (resultado.ok) {
      setSeleccionadoId(resultado.equipo.id)
      setModo(null)
    }
    return resultado
  }

  function editar(datos) {
    const resultado = acciones.editarEquipo(seleccionado.id, datos)
    if (resultado.ok) setModo(null)
    return resultado
  }

  function eliminar() {
    const { total } = resumenPlantel(estado, seleccionado.id)
    const aviso = total > 0 ? ` y sus ${total} jugadores` : ''
    if (window.confirm(`¿Eliminar a ${seleccionado.nombre}${aviso}? No se puede deshacer.`)) {
      const resultado = acciones.eliminarEquipo(seleccionado.id)
      setAviso(resultado.ok ? '' : textoError(resultado.error))
      if (resultado.ok) setSeleccionadoId(null)
    }
  }

  return (
    <div className="pagina" ref={raiz}>
      <CabeceraPagina etiqueta="Planteles" titulo="Equipos">
        <p>
          {equipos.length} de {TORNEO.maxEquipos} equipos cargados.
          {cupoCompleto && ' El cupo del torneo está completo.'}
        </p>
        {modo === 'nuevo' ? (
          <FormularioEquipo etiquetaGuardar="Crear equipo" onGuardar={crear} onCancelar={() => setModo(null)} />
        ) : (
          <div className="acciones">
            <button type="button" className="boton boton--primario" disabled={cupoCompleto} onClick={() => setModo('nuevo')}>
              Nuevo equipo
            </button>
          </div>
        )}
      </CabeceraPagina>

      {equipos.length === 0 ? (
        <section className="panel">
          <p className="pendiente">Todavía no hay equipos. Creá el primero para empezar a cargar jugadores.</p>
        </section>
      ) : (
        <div className="grid-equipos">
          <nav aria-label="Lista de equipos">
            <ul className="lista-equipos">
              {equipos.map((e) => {
                const r = resumenPlantel(estado, e.id)
                return (
                  <li key={e.id}>
                    <button type="button" className="equipo-item" aria-current={seleccionado?.id === e.id ? 'true' : undefined}
                      onClick={() => { setSeleccionadoId(e.id); setModo(null); setAviso('') }}>
                      <Escudo equipo={e} />
                      <span className="equipo-item__texto">
                        <span className="equipo-item__nombre">{e.nombre}</span>
                        <span>{r.total} jugadores</span>
                        <span>{r.federados} federados</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          {seleccionado && (
            <section className="panel" aria-labelledby="titulo-equipo">
              <div className="equipo-cabecera">
                <Escudo equipo={seleccionado} tamano="grande" />
                <h2 id="titulo-equipo">{seleccionado.nombre}</h2>
                <div className="acciones">
                  <button type="button" className="boton boton--chico" onClick={() => { setModo('editar'); setAviso('') }}>Editar equipo</button>
                  <button type="button" className="boton boton--chico" onClick={eliminar}>Eliminar equipo</button>
                </div>
              </div>
              {aviso && <p className="error" role="alert">{aviso}</p>}
              {modo === 'editar' ? (
                <FormularioEquipo key={seleccionado.id} inicial={seleccionado} etiquetaGuardar="Guardar cambios"
                  onGuardar={editar} onCancelar={() => setModo(null)} />
              ) : (
                <PlanillaPlantel key={seleccionado.id} equipo={seleccionado} />
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
