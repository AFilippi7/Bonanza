import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const CLAVE = 'bonanza.aviso-visto'
const leerVisto = () => {
  try { return localStorage.getItem(CLAVE) === '1' } catch { return false }
}

/** Pie con los enlaces legales y el aviso de almacenamiento. En el partido en vivo no se muestran. */
export default function PiePagina() {
  const { pathname } = useLocation()
  const [visto, setVisto] = useState(leerVisto)
  if (pathname.startsWith('/partido')) return null

  function aceptar() {
    try { localStorage.setItem(CLAVE, '1') } catch { /* navegación privada: se vuelve a mostrar */ }
    setVisto(true)
  }

  return (
    <>
      <footer className="pie">
        <Link to="/privacidad">Privacidad</Link>
        <Link to="/terminos">Términos y condiciones</Link>
      </footer>
      {!visto && (
        <aside className="aviso-cookies" aria-label="Aviso de cookies">
          <p>
            No usamos cookies de publicidad ni de seguimiento. Solo guardamos datos en tu navegador para que la
            página funcione. <Link to="/privacidad">Más información</Link>
          </p>
          <button type="button" className="boton boton--primario boton--chico" onClick={aceptar}>Entendido</button>
        </aside>
      )}
    </>
  )
}
