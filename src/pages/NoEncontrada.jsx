import { Link } from 'react-router-dom'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'

export default function NoEncontrada() {
  return (
    <div className="pagina">
      <CabeceraPagina etiqueta="Error 404" titulo="Pelota afuera">
        <p>Esa página no existe.</p>
      </CabeceraPagina>
      <div className="acciones">
        <Link className="boton boton--primario" to="/">Volver al inicio</Link>
      </div>
    </div>
  )
}
