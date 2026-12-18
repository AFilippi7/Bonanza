import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { TorneoProvider } from './context/TorneoContext.jsx'
import './styles/tokens.css'
import './styles/global.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* HashRouter evita errores 404 al publicar en GitHub Pages */}
    <HashRouter>
      <TorneoProvider>
        <App />
      </TorneoProvider>
    </HashRouter>
  </React.StrictMode>,
)
