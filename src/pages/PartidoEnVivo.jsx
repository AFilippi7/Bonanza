import { Link, useParams } from 'react-router-dom'
import { useTorneo } from '../context/TorneoContext.jsx'
import ListaPartidosVivo from '../components/partido/ListaPartidosVivo.jsx'
import ConsolaPartido from '../components/partido/ConsolaPartido.jsx'

export default function PartidoEnVivo() {
  const { id } = useParams()
  const { estado } = useTorneo()

  if (!id) return <ListaPartidosVivo />

  const partido = estado.partidos.find((p) => p.id === id)
  if (!partido) {
    return (
      <section className="panel">
        <h1>Partido en vivo</h1>
        <p>No se encontró ese partido.</p>
        <Link className="boton" to="/partido">Elegir otro partido</Link>
      </section>
    )
  }
  return <ConsolaPartido partido={partido} />
}
