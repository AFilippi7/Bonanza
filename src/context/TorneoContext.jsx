// Única fuente de verdad de equipos, jugadores y partidos.
// Ninguna pantalla modifica los datos por su cuenta: todo pasa por `acciones`.
//
// `nube` (opcional): módulo que sincroniza con la base de datos compartida (src/storage/nube.js).
//   Sin nube (por ejemplo en los tests) todo queda en este navegador, como antes.
// `puedeEditar`: solo la Mesa modifica. Para el Hincha toda acción responde 'solo_lectura',
//   aunque alguna pantalla se olvide de esconder un botón.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { leer, guardar } from '../storage/almacenamiento.js'
import * as equipos from '../services/equipos.js'
import * as partidos from '../services/partidos.js'
import * as envivo from '../services/envivo.js'

const TorneoContext = createContext(null)

const CLAVES = ['equipos', 'jugadores', 'partidos']

const cargarEstado = () => Object.fromEntries(CLAVES.map((clave) => [clave, leer(clave, [])]))
const guardarLocal = (estado) => CLAVES.forEach((clave) => guardar(clave, estado[clave] ?? []))

/** Aplica un cambio que llegó de la nube sobre el estado actual. */
function mezclar(estado, cambio) {
  let e = estado
  if (cambio.equipos) e = { ...e, equipos: cambio.equipos }
  if (cambio.jugadores) e = { ...e, jugadores: cambio.jugadores }
  if (cambio.partidos) {
    const { cambiados = [], borrados = [] } = cambio.partidos
    const porId = new Map(cambiados.map((p) => [p.id, p]))
    const fuera = new Set(borrados)
    const lista = e.partidos.filter((p) => !fuera.has(p.id)).map((p) => porId.get(p.id) ?? p)
    const nuevos = cambiados.filter((p) => !e.partidos.some((q) => q.id === p.id))
    e = { ...e, partidos: [...lista, ...nuevos] }
  }
  return e
}

export function TorneoProvider({ children, nube = null, puedeEditar = true }) {
  const [estado, setEstado] = useState(cargarEstado)
  const ref = useRef(estado) // última versión, para encadenar acciones sin esperar al render
  const permiso = useRef(puedeEditar)
  permiso.current = puedeEditar
  // conexion: 'local' (sin nube) | 'conectando' | 'conectado' | 'sin_conexion' | 'error'
  // vacia: la nube todavía no tiene el torneo (la Mesa puede subir el de este navegador)
  const [sincro, setSincro] = useState({ conexion: nube ? 'conectando' : 'local', vacia: false, error: null })

  const reemplazar = useCallback((nuevo) => {
    ref.current = nuevo
    setEstado(nuevo)
    guardarLocal(nuevo) // copia local: sirve sin internet y para el respaldo
  }, [])

  // Escuchar la nube en tiempo real
  useEffect(() => {
    if (!nube) return undefined
    return nube.escucharTorneo({
      alInicial: ({ vacia, equipos, jugadores, partidos }) => {
        setSincro((s) => ({ ...s, vacia }))
        if (!vacia) reemplazar({ equipos, jugadores, partidos })
        // Nube vacía: la Mesa conserva lo de su navegador (para subirlo); el Hincha ve el torneo vacío,
        // sin borrar la copia local (puede ser la notebook de la Mesa antes de subir el torneo).
        else if (!permiso.current) {
          const vacio = { equipos: [], jugadores: [], partidos: [] }
          ref.current = vacio
          setEstado(vacio)
        }
      },
      alCambiar: (cambio) => {
        setSincro((s) => ({ ...s, vacia: false }))
        reemplazar(mezclar(ref.current, cambio))
      },
      alEstado: (conexion) => setSincro((s) => ({ ...s, conexion })),
    })
  }, [nube, reemplazar])

  // Si la nube está vacía y entra la Mesa, vuelve a mostrar lo guardado en este navegador
  // (mientras nadie había ingresado se mostraba el torneo vacío, sin tocar la copia local).
  useEffect(() => {
    if (puedeEditar && sincro.vacia) {
      const local = cargarEstado()
      ref.current = local
      setEstado(local)
    }
  }, [puedeEditar, sincro.vacia])

  const subir = useCallback((antes, despues) => {
    if (!nube) return
    nube.subirCambios(antes, despues).catch((e) => {
      setSincro((s) => ({ ...s, error: e?.code === 'permission-denied' ? 'sin_permiso' : 'no_se_subio' }))
    })
  }, [nube])

  const aplicar = useCallback((operacion) => {
    if (!permiso.current) return { ok: false, error: 'solo_lectura' }
    const resultado = operacion(ref.current)
    if (!resultado.ok) return resultado

    const guardados = CLAVES.map((clave) => guardar(clave, resultado.estado[clave] ?? []))
    if (guardados.some((g) => !g.ok)) {
      // No se pudo guardar: se deja todo como estaba.
      CLAVES.forEach((clave) => guardar(clave, ref.current[clave] ?? []))
      return { ok: false, error: 'sin_espacio' }
    }

    const antes = ref.current
    ref.current = resultado.estado
    setEstado(resultado.estado)
    subir(antes, resultado.estado)
    return resultado
  }, [subir])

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
      confirmarQuintetos: (id, quintetos) => aplicar((e) => envivo.confirmarQuintetos(e, id, quintetos)),
      eliminarEvento: (id, eventoId) => aplicar((e) => envivo.eliminarEvento(e, id, eventoId)),
      finalizarPartido: (id) => aplicar((e) => envivo.finalizarPartido(e, id)),
      reabrirEnRevision: (id) => aplicar((e) => envivo.reabrirEnRevision(e, id)),
      pedirTiempoMuerto: (id, lado) => aplicar((e) => envivo.pedirTiempoMuerto(e, id, lado)),
      cerrarTiempoMuerto: (id) => aplicar((e) => envivo.cerrarTiempoMuerto(e, id)),
      registrarTecnicaBanco: (id, datos) => aplicar((e) => envivo.registrarTecnicaBanco(e, id, datos)),

      // Tras restaurar un respaldo: vuelve a leer todo desde el almacenamiento (y lo sube a la nube).
      recargar: () => {
        if (!permiso.current) return { ok: false, error: 'solo_lectura' }
        const datos = cargarEstado()
        ref.current = datos
        setEstado(datos)
        if (nube) {
          nube.subirTodo(datos)
            .then(() => setSincro((s) => ({ ...s, vacia: false, error: null })))
            .catch(() => setSincro((s) => ({ ...s, error: 'no_se_subio' })))
        }
        return { ok: true }
      },

      // Sube a la nube el torneo que está en este navegador (la primera vez, o para pisar la nube).
      subirTodoALaNube: async () => {
        if (!permiso.current) return { ok: false, error: 'solo_lectura' }
        if (!nube) return { ok: false, error: 'sin_nube' }
        try {
          await nube.subirTodo(ref.current)
          setSincro((s) => ({ ...s, vacia: false, error: null }))
          return { ok: true }
        } catch (e) {
          return { ok: false, error: e?.code === 'permission-denied' ? 'sin_permiso' : 'no_se_subio' }
        }
      },
    }),
    [aplicar, nube],
  )

  const valor = useMemo(() => ({ estado, acciones, sincro, puedeEditar, nube }), [estado, acciones, sincro, puedeEditar, nube])
  return <TorneoContext.Provider value={valor}>{children}</TorneoContext.Provider>
}

export function useTorneo() {
  const contexto = useContext(TorneoContext)
  if (!contexto) throw new Error('useTorneo debe usarse dentro de <TorneoProvider>')
  return contexto
}

const claveMvp = (fecha) => `mvp_${fecha}`

/**
 * MVP de una fecha: { jugadorId, foto } | null (sin elegir) | undefined (todavía no llegó).
 * Va aparte del estado del torneo: la foto pesa y solo se descarga al mirar esa fecha.
 */
export function useMvp(fecha) {
  const { nube, puedeEditar } = useTorneo()
  const [mvp, setMvp] = useState(() => (nube ? undefined : leer(claveMvp(fecha), null)))

  useEffect(() => {
    if (!nube) {
      setMvp(leer(claveMvp(fecha), null))
      return undefined
    }
    return nube.escucharMvp(fecha, setMvp)
  }, [nube, fecha])

  const escribir = async (nuevo) => {
    if (!puedeEditar) return { ok: false, error: 'solo_lectura' }
    if (!nube) {
      const resultado = guardar(claveMvp(fecha), nuevo)
      if (resultado.ok) setMvp(nuevo)
      return resultado
    }
    try {
      await nube.guardarMvp(fecha, nuevo)
      return { ok: true }
    } catch {
      return { ok: false, error: 'no_se_subio' }
    }
  }

  return { mvp, guardarMvp: escribir, quitarMvp: () => escribir(null) }
}
