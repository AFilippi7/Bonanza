// Pantalla provisoria: se reemplaza a medida que se construye cada etapa.
export default function PaginaPendiente({ titulo, etapa, descripcion }) {
  return (
    <section className="panel">
      <h1>{titulo}</h1>
      <p>{descripcion}</p>
      <p className="pendiente">Se construye en la etapa {etapa}.</p>
    </section>
  )
}
