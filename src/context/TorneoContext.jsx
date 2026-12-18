// Única fuente de verdad de equipos, jugadores y partidos.
// Ninguna pantalla modifica los datos por su cuenta: todo pasa por `acciones`.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { leer, guardar } from '../storage/almacenamiento.js'
import * as equipos from '../services/equipos.js'
import * as partidos from '../services/partidos.js'
import * as envivo from '../services/envivo.js'

const TorneoContext = createContext(null)

const CLAVES = ['equipos', 'jugadores', 'partidos']

const cargarEstado = () => Object.fromEntries(CLAVES.map((clave) => [clave, leer(clave, [])]))

export function TorneoProvider({ children }) {
  const [estado, setEstado] = useState(cargarEstado)
  const ref = useRef(estado) // última versión, para encadenar acciones sin esperar al render

  const aplicar = useCallback((operacion) => {
    const resultado = operacion(ref.current)
    if (!resultado.ok) return resultado

    const guardados = CLAVES.map((clave) => guardar(clave, resultado.estado[clave] ?? []))
    if (guardados.some((g) => !g.ok)) {
      // No se pudo guardar: se deja todo como estaba.
      CLAVES.forEach((clave) => guardar(clave, ref.current[clave] ?? []))
      return { ok: false, error: 'sin_espacio' }
    }

    ref.current = resultado.estado
    setEstado(resultado.estado)
    return resultado
  }, [])

  const acciones = useMemo(
    () => ({
      crearEquipo: (datos) => aplicar((e) => equipos.crearEquipo(e, datos)),
      editarEquipo: (id, cambios) => aplicar((e) => equipos.editarEquipo(e, id, cambios)),
      eliminarEquipo: (id) => aplicar((e) => equipos.eliminarEquipo(e, id)),
      agregarJugador: (equipoId, datos) => aplicar((e) => equipos.agregarJugador(e, equipoId, datos)),
      editarJugador: (id, cambios) => aplicar((e) => equipos.editarJugador(e, id, cambios)),
      definirCapitan: (id) => aplicar((e) => equipos.definirCapitan(e, id)),
      eliminarJugador: (id) => aplicar((e) => equipos.eliminarJugador(e, id)),

      crearPartido: (datos) => aplicar((e) => partidos.crearPartido(e, datos)),
      editarPartido: (id, cambios) => aplicar((e) => partidos.editarPartido(e, id, cambios)),
      eliminarPartido: (id) => aplicar((e) => partidos.eliminarPartido(e, id)),
      cargarResultado: (id, datos) => aplicar((e) => partidos.cargarResultado(e, id, datos)),
      cargarPlanilla: (id, lineas) => aplicar((e) => partidos.cargarPlanilla(e, id, lineas)),
      anularResultado: (id) => aplicar((e) => partidos.anularResultado(e, id)),

      // Partido en vivo
      iniciarPartido: (id, quintetos) => aplicar((e) => envivo.iniciarPartido(e, id, quintetos)),
      controlarReloj: (id, accion, segundos) => aplicar((e) => envivo.controlarReloj(e, id, accion, segundos)),
      terminarPeriodo: (id) => aplicar((e) => envivo.terminarPeriodo(e, id)),
      irARevision: (id) => aplicar((e) => envivo.irARevision(e, id)),
      reanudarEnJuego: (id) => aplicar((e) => envivo.reanudarEnJuego(e, id)),
      registrarPunto: (id, datos) => aplicar((e) => envivo.registrarPunto(e, id, datos)),
      registrarFalta: (id, datos) => aplicar((e) => envivo.registrarFalta(e, id, datos)),
      registrarCambio: (id, datos) => aplicar((e) => envivo.registrarCambio(e, id, datos)),
      definirQuinteto: (id, equipoId, ids) => aplicar((e) => envivo.definirQuinteto(e, id, equipoId, ids)),
      eliminarEvento: (id, eventoId) => aplicar((e) => envivo.eliminarEvento(e, id, eventoId)),
      finalizarPartido: (id) => aplicar((e) => envivo.finalizarPartido(e, id)),
      reabrirEnRevision: (id) => aplicar((e) => envivo.reabrirEnRevision(e, id)),
      pedirTiempoMuerto: (id, lado) => aplicar((e) => envivo.pedirTiempoMuerto(e, id, lado)),
      cerrarTiempoMuerto: (id) => aplicar((e) => envivo.cerrarTiempoMuerto(e, id)),
      registrarTecnicaBanco: (id, datos) => aplicar((e) => envivo.registrarTecnicaBanco(e, id, datos)),

      // Tras restaurar un respaldo: vuelve a leer todo desde el almacenamiento.
      recargar: () => {
        const datos = cargarEstado()
        ref.current = datos
        setEstado(datos)
        return { ok: true }
      },
    }),
    [aplicar],
  )

  const valor = useMemo(() => ({ estado, acciones }), [estado, acciones])
  return <TorneoContext.Provider value={valor}>{children}</TorneoContext.Provider>
}

export function useTorneo() {
  const contexto = useContext(TorneoContext)
  if (!contexto) throw new Error('useTorneo debe usarse dentro de <TorneoProvider>')
  return contexto
}
