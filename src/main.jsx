import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { SesionProvider, useSesion } from './context/SesionContext.jsx'
import { TorneoProvider } from './context/TorneoContext.jsx'
import * as nube from './storage/nube.js'
import './styles/tokens.css'
import './styles/global.css'

/** El torneo se conecta a la nube recién cuando se sabe quién entró (Mesa edita, Hincha mira). */
function TorneoSegunSesion({ children }) {
  const { rol, puedeEditar } = useSesion()
  return (
    <TorneoProvider nube={rol === 'cargando' ? null : nube} puedeEditar={puedeEditar}>
      {children}
    </TorneoProvider>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* HashRouter evita errores 404 al publicar en GitHub Pages */}
    <HashRouter>
      <SesionProvider nube={nube}>
        <TorneoSegunSesion>
          <App />
        </TorneoSegunSesion>
      </SesionProvider>
    </HashRouter>
  </React.StrictMode>,
)
