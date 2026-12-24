import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useMatch } from 'react-router-dom'
import { TORNEO } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { useSesion } from '../../context/SesionContext.jsx'
import Respaldo from '../Respaldo.jsx'
import logo from '../../assets/logo-mano.webp'

// "Inicio" no va en la lista: se llega tocando la marca (logo + nombre).
const SECCIONES = [
  { ruta: '/equipos', texto: 'Equipos' },
  { ruta: '/fixture', texto: 'Jornada' },
  { ruta: '/fecha', texto: 'Fecha' },
  { ruta: '/partido', texto: 'Partido en vivo', vivo: true },
  { ruta: '/posiciones', texto: 'Posiciones' },
  { ruta: '/playoffs', texto: 'Playoffs', soloMesa: true },
  { ruta: '/estadisticas', texto: 'Estadísticas' },
]

const enCurso = (p) => p.estado === 'en_juego' || p.estado === 'en_revision'

const TEXTO_CONEXION = {
  conectado: 'En línea: los cambios se ven en todos los dispositivos',
  conectando: 'Conectando con la nube…',
  sin_conexion: 'Sin conexión: se guarda acá y se sube cuando vuelva internet',
  error: 'No se pudo conectar con la nube',
}

/** Mesa: quién es, si está en línea y "Salir". Hincha: nada, salvo un aviso si se cortó la conexión. */
function Sesion({ onSalir }) {
  const { esMesa } = useSesion()
  const { sincro } = useTorneo()
  const conexion = sincro.error ? 'error' : sincro.conexion

  if (!esMesa) {
    if (conexion !== 'sin_conexion' && conexion !== 'error') return null
    return (
      <span className="sesion__rol" role="status" title="Puede que los datos no estén al día">
        <span className={`sesion__luz sesion__luz--${conexion}`} aria-hidden="true" />
        Sin conexión
      </span>
    )
  }

  return (
    <div className="sesion">
      <span className="sesion__rol sesion__rol--mesa">
        {conexion !== 'local' && (
          <span className={`sesion__luz sesion__luz--${conexion}`} title={TEXTO_CONEXION[conexion]}>
            <span className="solo-lectores">{TEXTO_CONEXION[conexion]}. </span>
          </span>
        )}
        Mesa
      </span>
      <button type="button" className="sesion__salir" onClick={onSalir}>Salir</button>
    </div>
  )
}

function Marca({ compacta = false }) {
  const [primera, ...resto] = TORNEO.nombre.split(' ')
  return (
    <>
      <img className="marca__logo" src={logo} alt="" width="40" height="40" />
      {!compacta && (
        <span className="marca__nombre">
          {primera} <span className="marca__acento">{resto.join(' ')}</span>
        </span>
      )}
    </>
  )
}

export default function Encabezado() {
  const { estado } = useTorneo()
  const { esMesa, salir } = useSesion()
  const secciones = SECCIONES.filter((s) => esMesa || !s.soloMesa)
  const ubicacion = useLocation()
  const coincide = useMatch('/partido/:id')
  const partido = coincide ? estado.partidos.find((p) => p.id === coincide.params.id) : null
  const hayPartidoEnJuego = estado.partidos.some(enCurso)

  const [menuAbierto, setMenuAbierto] = useState(false)
  const listaRef = useRef(null)
  const [indicador, setIndicador] = useState(null) // { x, ancho } de la pestaña activa
  const dialogoRef = useRef(null)

  // Al cambiar de pantalla se cierra el menú del celular.
  useEffect(() => setMenuAbierto(false), [ubicacion.pathname])

  // Con el menú abierto, Escape lo cierra.
  useEffect(() => {
    if (!menuAbierto) return undefined
    const alTeclear = (e) => { if (e.key === 'Escape') setMenuAbierto(false) }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [menuAbierto])

  // La línea naranja se ubica debajo de la pestaña activa (y se recalcula si cambia el ancho).
  useLayoutEffect(() => {
    const medir = () => {
      const lista = listaRef.current
      const activa = lista?.querySelector('.nav__enlace.active')
      if (!lista || !activa) return setIndicador(null)
      const a = activa.getBoundingClientRect()
      const l = lista.getBoundingClientRect()
      setIndicador({ x: a.left - l.left, ancho: a.width })
    }
    medir()
    window.addEventListener('resize', medir)
    document.fonts?.ready?.then(medir)
    return () => window.removeEventListener('resize', medir)
  }, [ubicacion.pathname, esMesa])

  // Partido en juego: la barra se esconde y queda solo el logo, que vuelve al fixture.
  if (partido && enCurso(partido)) {
    return (
      <header className="encabezado encabezado--vivo">
        <div className="encabezado__interno">
          <Link to="/fixture" className="volver-fixture" aria-label="Volver a Jornada" title="Volver a Jornada">
            <img className="volver-fixture__logo" src={logo} alt="" />
          </Link>
        </div>
      </header>
    )
  }

  const abrirRespaldo = () => dialogoRef.current?.showModal?.()
  const cerrarRespaldo = () => dialogoRef.current?.close?.()

  return (
    <header className={`encabezado ${esMesa ? 'encabezado--mesa' : ''}`}>
      <div className="encabezado__interno">
        <Link to="/" className="marca" aria-label={`${TORNEO.nombre}: inicio`}>
          <Marca />
        </Link>

        <nav aria-label="Secciones del torneo" className="nav-principal">
          <ul className="nav" ref={listaRef}>
            {secciones.map((s) => (
              <li key={s.ruta}>
                <NavLink to={s.ruta} className="nav__enlace">
                  {s.texto}
                  {s.vivo && hayPartidoEnJuego && (
                    <span className="nav__en-vivo"><span className="solo-lectores"> (hay un partido en juego)</span></span>
                  )}
                </NavLink>
              </li>
            ))}
            {indicador && (
              <li aria-hidden="true" className="nav__indicador"
                style={{ transform: `translateX(${indicador.x}px) scaleX(${indicador.ancho / 100})` }} />
            )}
          </ul>
        </nav>

        <div className="encabezado__acciones">
          {esMesa && (
            <button type="button" className="boton-barra" onClick={abrirRespaldo}>
              <span aria-hidden="true">⤓</span> Respaldo
            </button>
          )}
          <Sesion onSalir={salir} />
          <button type="button" className="boton-menu" aria-expanded={menuAbierto} aria-controls="menu-celular"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setMenuAbierto((v) => !v)}>
            <span className="boton-menu__linea" />
            <span className="boton-menu__linea" />
          </button>
        </div>
      </div>

      {/* Menú del celular: enlaces grandes, uno por línea */}
      <nav id="menu-celular" className="menu-celular" data-abierto={menuAbierto} aria-label="Secciones del torneo (menú)">
        <ul>
          <li><NavLink to="/" end className="menu-celular__enlace">Inicio</NavLink></li>
          {secciones.map((s) => (
            <li key={s.ruta}>
              <NavLink to={s.ruta} className="menu-celular__enlace">
                {s.texto}
                {s.vivo && hayPartidoEnJuego && <span className="nav__en-vivo" aria-hidden="true" />}
              </NavLink>
            </li>
          ))}
          {esMesa && (
            <li>
              <button type="button" className="menu-celular__enlace menu-celular__boton"
                onClick={() => { setMenuAbierto(false); abrirRespaldo() }}>
                Respaldo de datos
              </button>
            </li>
          )}
        </ul>
      </nav>

      {/* Respaldo de datos: fuera de la portada, en un diálogo */}
      {esMesa && <dialog ref={dialogoRef} className="dialogo" aria-label="Respaldo de datos"
        onClick={(e) => { if (e.target === dialogoRef.current) cerrarRespaldo() }}>
        <div className="dialogo__contenido">
          <button type="button" className="dialogo__cerrar" aria-label="Cerrar" onClick={cerrarRespaldo}>×</button>
          <Respaldo />
        </div>
      </dialog>}
    </header>
  )
}
