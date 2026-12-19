import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TORNEO } from '../config/reglas.js'
import { useSesion, MENSAJES_LOGIN } from '../context/SesionContext.jsx'
import { gsap, useGSAP, puedeAnimar, revelarTitulo } from '../utils/animaciones.js'
import { usaMouse } from '../utils/pantalla.js'
import flyer from '../assets/flyer.webp'

/** Ingreso de la Mesa con la contraseña de su cuenta. No se enlaza desde ninguna pantalla. */
export default function IngresoMesa() {
  const { entrarComoMesa } = useSesion()
  const raiz = useRef(null)
  const campo = useRef(null)
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useGSAP(() => {
    if (!puedeAnimar()) return
    const q = gsap.utils.selector(raiz)
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .fromTo(q('.portal__flyer'), { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.2 },
        { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.3 }, 0)
      .from(q('.portal__etiqueta'), { autoAlpha: 0, y: 14, duration: 0.7 }, 0.3)
    revelarTitulo(q('.portal__titulo')[0], { delay: 0.25, stagger: 0.04, duration: 1.1 })
  }, { scope: raiz })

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
        <p className="portal__etiqueta">Ingreso de la Mesa</p>
        <h1 className="portal__titulo">{TORNEO.nombre}</h1>

        <form className="ingreso-mesa" onSubmit={ingresar}>
          <label className="campo">
            <span>Contraseña de la Mesa</span>
            <input ref={campo} className="entrada" type="password" autoComplete="current-password" autoFocus={usaMouse()}
              value={contrasena} onChange={(e) => { setContrasena(e.target.value); setError('') }}
              aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'error-mesa' : undefined} />
          </label>
          {error && <p id="error-mesa" className="error" role="alert">{error}</p>}
          <button type="submit" className="boton boton--primario" disabled={enviando}>
            {enviando ? 'Verificando…' : 'Ingresar'}
          </button>
        </form>
        <Link to="/" className="portal__volver">Ver el torneo</Link>
      </div>
    </main>
  )
}
