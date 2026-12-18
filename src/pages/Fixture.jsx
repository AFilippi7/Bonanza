import { useTorneo } from '../context/TorneoContext.jsx'
import { jornadasAgrupadas, resumenFixture } from '../services/partidos.js'
import FormularioPartido from '../components/partido/FormularioPartido.jsx'
import FilaPartido from '../components/partido/FilaPartido.jsx'

export default function Fixture() {
  const { estado, acciones } = useTorneo()
  const resumen = resumenFixture(estado)
  const jornadas = jornadasAgrupadas(estado)

  return (
    <>
      <section className="panel">
        <h1>Fixture</h1>
        {estado.equipos.length < 2 ? (
          <p className="pendiente">Cargá al menos dos equipos en la sección Equipos para armar los cruces.</p>
        ) : (
          <>
            <p>
              Cruces cargados: {resumen.cargados} de {resumen.esperados}
              {resumen.faltan > 0 ? ` (faltan ${resumen.faltan}).` : '. Fixture completo.'}{' '}
              Partidos con resultado: {resumen.conResultado}.
            </p>
            <h2>Agregar partido</h2>
            <FormularioPartido equipos={estado.equipos} etiquetaGuardar="Agregar partido"
              onGuardar={(datos) => acciones.crearPartido(datos)} />
          </>
        )}
      </section>

      {jornadas.map((j) => (
        <section className="panel" key={j.numero} aria-labelledby={`jornada-${j.numero}`}>
          <h2 id={`jornada-${j.numero}`}>Jornada {j.numero}</h2>
          <ul className="lista-partidos">
            {j.partidos.map((p) => <FilaPartido key={p.id} partido={p} />)}
          </ul>
          {j.descansan.length > 0 && (
            <p className="pendiente">Descansa: {j.descansan.map((e) => e.nombre).join(', ')}</p>
          )}
        </section>
      ))}
    </>
  )
}
