/**
 * Tarjeta grande para un dato que importa (puntero, máximo goleador...).
 * `principal` la pinta en naranja, como el héroe de la portada.
 */
export default function Destacado({ etiqueta, cifra, unidad, nombre, detalle, color, principal = false }) {
  return (
    <article className={`destacado ${principal ? 'destacado--principal' : ''}`} style={color ? { '--color-equipo': color } : undefined}>
      <p className="destacado__etiqueta">{etiqueta}</p>
      <p className="destacado__cifra">
        <span className="cifra">{cifra}</span> <span className="destacado__unidad">{unidad}</span>
      </p>
      <p className="destacado__nombre">{nombre}</p>
      {detalle && <p className="destacado__detalle">{detalle}</p>}
    </article>
  )
}
