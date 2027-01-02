import { useRef, useState } from 'react'
import { TORNEO } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { resumenPlantel, textoError } from '../services/equipos.js'
import Escudo from '../components/equipos/Escudo.jsx'
import FormularioEquipo from '../components/equipos/FormularioEquipo.jsx'
import PlanillaPlantel from '../components/equipos/PlanillaPlantel.jsx'
import TinteEquipo from '../components/equipos/TinteEquipo.jsx'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'
import { puedeAnimar, useRevelarAlScroll } from '../utils/animaciones.js'

// El color de Bonanza es blanco y la pantalla quedaría gris: se pinta con el azul de su escudo, sin oscurecer.
const rellenoDe = (equipo) => /bonanza/i.test(equipo.nombre)
  ? '#0E4882'
  : `color-mix(in srgb, ${equipo.color || 'var(--naranja)'} 55%, var(--negro))`

export default function Equipos() {
  const { estado, acciones, puedeEditar } = useTorneo()
  const raiz = useRevelarAlScroll('.lista-equipos li', [], { y: 16, stagger: 0.05 })
  const detalle = useRef(null)
  const [seleccionadoId, setSeleccionadoId] = useState(null)
  const [modo, setModo] = useState(null) // null | 'nuevo' | 'editar'
  const [aviso, setAviso] = useState('')
  const [origen, setOrigen] = useState(null) // dónde se tocó: desde ahí se pinta la pantalla

  const { equipos } = estado
  // Al hincha en el celular no se le preelige ninguno: la pantalla espera oscura a que toque un equipo.
  const esperaToque = !puedeEditar && Boolean(window.matchMedia?.('(max-width: 52rem)').matches)
  const seleccionado = equipos.find((e) => e.id === seleccionadoId) ?? (esperaToque ? null : equipos[0] ?? null)
  const cupoCompleto = equipos.length >= TORNEO.maxEquipos

  function elegir(id, evento) {
    const caja = evento.currentTarget.getBoundingClientRect()
    setOrigen({ x: evento.clientX || caja.left + caja.width / 2, y: evento.clientY || caja.top + caja.height / 2 })
    setSeleccionadoId(id)
    setModo(null)
    setAviso('')
    // En el celular el plantel queda debajo de toda la lista: sin esto parece que no pasó nada.
    if (window.matchMedia?.('(max-width: 52rem)').matches) {
      requestAnimationFrame(() => detalle.current?.scrollIntoView({ behavior: puedeAnimar() ? 'smooth' : 'auto' }))
    }
  }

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
      {/* Para el hincha, toda la pantalla toma el color del equipo elegido */}
      {!puedeEditar && seleccionado && (
        <TinteEquipo color={rellenoDe(seleccionado)} origen={origen} />
      )}
      <CabeceraPagina etiqueta="Planteles" titulo="Equipos">
        <div className="cupo">
          <ol className="cupo__lugares" aria-hidden="true">
            {Array.from({ length: TORNEO.maxEquipos }, (_, i) => (
              <li key={i} className={i < equipos.length ? 'cupo__lugar cupo__lugar--lleno' : 'cupo__lugar'}
                style={i < equipos.length ? { '--color-equipo': equipos[i].color || undefined } : undefined} />
            ))}
          </ol>
          <p className="cupo__texto">
            {equipos.length} de {TORNEO.maxEquipos} equipos cargados.
            {cupoCompleto && ' El cupo del torneo está completo.'}
          </p>
        </div>
        {!puedeEditar ? null : modo === 'nuevo' ? (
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
          <p className="pendiente">{puedeEditar ? 'Todavía no hay equipos. Creá el primero para empezar a cargar jugadores.' : 'Todavía no hay equipos cargados.'}</p>
        </section>
      ) : (
        <div className="grid-equipos">
          <nav aria-label="Lista de equipos">
            {!seleccionado && <p className="pendiente">Tocá un equipo para ver sus jugadores.</p>}
            <ul className="lista-equipos">
              {equipos.map((e) => {
                const r = resumenPlantel(estado, e.id)
                return (
                  <li key={e.id}>
                    <button type="button" className="equipo-item" aria-current={seleccionado?.id === e.id ? 'true' : undefined}
                      style={{ '--color-equipo': e.color || undefined }}
                      onClick={(evento) => elegir(e.id, evento)}>
                      <Escudo equipo={e} />
                      <span className="equipo-item__texto">
                        <span className="equipo-item__nombre">{e.nombre}</span>
                        <span className="equipo-item__meta">
                          {r.total} jugadores · {r.federados} federados
                        </span>
                      </span>
                      {puedeEditar && (
                        <span className={`equipo-item__estado ${r.puedeJugar ? 'equipo-item__estado--ok' : ''}`}
                          title={r.puedeJugar ? 'Listo para jugar' : `Faltan ${r.faltanParaJugar} jugadores`} aria-hidden="true" />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          {seleccionado && (
            <section className="vestuario" ref={detalle} aria-labelledby="titulo-equipo" style={{ '--color-equipo': seleccionado.color || undefined }}>
              <div className="equipo-cabecera">
                <Escudo equipo={seleccionado} tamano="grande" />
                <div className="equipo-cabecera__titulo">
                  <span className="equipo-cabecera__etiqueta" aria-hidden="true">Plantel</span>
                  <h2 id="titulo-equipo">{seleccionado.nombre}</h2>
                </div>
                {puedeEditar && (
                  <div className="acciones">
                    <button type="button" className="boton boton--chico boton--fantasma" onClick={() => { setModo('editar'); setAviso('') }}>Editar equipo</button>
                    <button type="button" className="boton boton--chico boton--fantasma boton--peligro" onClick={eliminar}>Eliminar equipo</button>
                  </div>
                )}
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
