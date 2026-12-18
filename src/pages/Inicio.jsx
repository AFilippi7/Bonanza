import { TORNEO, PARTIDO } from '../config/reglas.js'
import Respaldo from '../components/Respaldo.jsx'
import logo from '../assets/logo.svg'

export default function Inicio() {
  return (
    <>
      <section className="panel portada">
        <img className="portada__logo" src={logo} alt="Logo de la Bonanza Cup: una mano agarrando una pelota de básquet" />
        <div>
          <h1>{TORNEO.nombre}</h1>
          <p>
            Liga de {TORNEO.equiposIniciales} equipos, todos contra todos a una sola rueda.
            Cuatro cuartos de {PARTIDO.minutosPorCuarto} minutos.
          </p>
        </div>
      </section>
      <Respaldo />
    </>
  )
}
