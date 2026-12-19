import { useRef, useState } from 'react'
import { TORNEO } from '../config/reglas.js'
import { useSesion, MENSAJES_LOGIN } from '../context/SesionContext.jsx'
import { gsap, useGSAP, puedeAnimar, revelarTitulo } from '../utils/animaciones.js'
import flyer from '../assets/flyer.webp'

/**
 * Primera pantalla: elegir cómo se entra.
 * Hincha: mira todo, sin contraseña. Mesa: carga y edita, con la contraseña de la cuenta Mesa.
 */
export default function Entrada() {
  const { entrarComoHincha, entrarComoMesa } = useSesion()
  const raiz = useRef(null)
  const campo = useRef(null)
  const [mesaAbierta, setMesaAbierta] = useState(false)
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useGSAP(() => {
    if (!puedeAnimar()) return
    const q = gsap.utils.selector(raiz)
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .fromTo(q('.portal__flyer'), { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.2 },
        { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.3 }, 0)
      .from(q('.portal__etiqueta, .portal__bajada'), { autoAlpha: 0, y: 14, duration: 0.7, stagger: 0.1 }, 0.3)
      .from(q('.roles'), { autoAlpha: 0, y: 28, duration: 0.8, clearProps: 'transform' }, 0.55)
    revelarTitulo(q('.portal__titulo')[0], { delay: 0.25, stagger: 0.04, duration: 1.1 })
  }, { scope: raiz })

  function abrirMesa() {
    setMesaAbierta(true)
    setError('')
    // El campo aparece en este mismo render: el foco va después.
    requestAnimationFrame(() => campo.current?.focus())
  }

  async function ingresar(evento) {
    evento.preventDefault()
    if (!contrasena) {
      setError('Escribí la contraseña.')
      return
    }
    setEnviando(true)
    const resultado = await entrarComoMesa(contrasena)
    setEnviando(false)
    if (!resultado.ok) {
      setError(MENSAJES_LOGIN[resultado.error] ?? MENSAJES_LOGIN.error_desconocido)
      campo.current?.select()
    }
  }

  return (
    <main className="portal" ref={raiz}>
      <div className="portal__marco">
        <img className="portal__flyer" src={flyer} alt="" />
      </div>

      <div className="portal__contenido">
        <p className="portal__etiqueta">Torneo de básquet</p>
        <h1 className="portal__titulo">{TORNEO.nombre}</h1>
        <p className="portal__bajada">¿Cómo entrás?</p>

        <div className="roles">
          <button type="button" className="rol rol--hincha" onClick={entrarComoHincha}>
            <span className="rol__icono" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
            </span>
            <span className="rol__texto">
              <span className="rol__nombre">Hincha</span>
              <span className="rol__detalle">Seguí los partidos en vivo, el fixture, la tabla y los equipos.</span>
            </span>
            <span className="rol__flecha" aria-hidden="true">→</span>
          </button>

          <div className={`rol rol--mesa ${mesaAbierta ? 'rol--abierto' : ''}`}>
            {!mesaAbierta ? (
              <button type="button" className="rol__boton" onClick={abrirMesa}>
                <span className="rol__icono" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
                </span>
                <span className="rol__texto">
                  <span className="rol__nombre">Mesa</span>
                  <span className="rol__detalle">Cargá partidos, resultados y planteles. Pide contraseña.</span>
                </span>
                <span className="rol__flecha" aria-hidden="true">→</span>
              </button>
            ) : (
              <form className="rol__formulario" onSubmit={ingresar}>
                <div className="rol__cabeza">
                  <span className="rol__nombre">Mesa</span>
                  <button type="button" className="rol__volver" onClick={() => { setMesaAbierta(false); setContrasena(''); setError('') }}>
                    Volver
                  </button>
                </div>
                <label className="campo">
                  <span>Contraseña de la Mesa</span>
                  <input ref={campo} className="entrada" type="password" autoComplete="current-password"
                    value={contrasena} onChange={(e) => { setContrasena(e.target.value); setError('') }}
                    aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'error-mesa' : undefined} />
                </label>
                {error && <p id="error-mesa" className="error" role="alert">{error}</p>}
                <button type="submit" className="boton boton--primario" disabled={enviando}>
                  {enviando ? 'Verificando…' : 'Ingresar'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
