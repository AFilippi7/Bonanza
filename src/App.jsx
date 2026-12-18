import { Routes, Route } from 'react-router-dom'
import Encabezado from './components/layout/Encabezado.jsx'
import SubirAlCambiar from './components/layout/SubirAlCambiar.jsx'
import Inicio from './pages/Inicio.jsx'
import Equipos from './pages/Equipos.jsx'
import Fixture from './pages/Fixture.jsx'
import PartidoEnVivo from './pages/PartidoEnVivo.jsx'
import Posiciones from './pages/Posiciones.jsx'
import Estadisticas from './pages/Estadisticas.jsx'

export default function App() {
  return (
    <>
      <SubirAlCambiar />
      <a className="salto" href="#contenido">Saltar al contenido</a>
      <Encabezado />
      <main id="contenido" className="contenido">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/equipos" element={<Equipos />} />
          <Route path="/fixture" element={<Fixture />} />
          <Route path="/partido" element={<PartidoEnVivo />} />
          <Route path="/partido/:id" element={<PartidoEnVivo />} />
          <Route path="/posiciones" element={<Posiciones />} />
          <Route path="/estadisticas" element={<Estadisticas />} />
          <Route path="*" element={<Inicio />} />
        </Routes>
      </main>
    </>
  )
}
