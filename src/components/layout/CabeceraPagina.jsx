/**
 * Cabecera editorial de cada pantalla (mismo lenguaje que la portada):
 * etiqueta chica en mayúsculas, título grande y una línea que separa del contenido.
 */
export default function CabeceraPagina({ etiqueta, titulo, children }) {
  return (
    <header className="cabecera-pagina">
      {etiqueta && <p className="etiqueta-seccion">{etiqueta}</p>}
      <h1 className="cabecera-pagina__titulo">{titulo}</h1>
      {children && <div className="cabecera-pagina__bajada">{children}</div>}
    </header>
  )
}
