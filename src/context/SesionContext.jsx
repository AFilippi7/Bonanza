// Quién está usando la app: el Hincha (solo mira) o la Mesa (carga y edita todo).
// La Mesa se valida con Firebase (mail fijo + contraseña) y queda ingresada hasta tocar "Salir".
// El Hincha no necesita contraseña: se recuerda su elección en este navegador.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { leerPreferencia, guardarPreferencia } from '../storage/almacenamiento.js'

/** Link directo para compartir con el público: entra como Hincha sin pasar por la pantalla de elección. */
export const RUTA_HINCHA = '/hincha'

// Sin <SesionProvider> (por ejemplo en los tests de pantallas) se comporta como la Mesa.
const SIN_SESION = { rol: 'mesa', esMesa: true, puedeEditar: true, entrarComoHincha() {}, async entrarComoMesa() { return { ok: true } }, async salir() {} }

const SesionContext = createContext(SIN_SESION)

export const MENSAJES_LOGIN = {
  contrasena_incorrecta: 'La contraseña no es correcta.',
  demasiados_intentos: 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  sin_conexion: 'No hay conexión a internet para verificar la contraseña.',
  error_desconocido: 'No se pudo ingresar. Probá de nuevo.',
}

/** `nube`: módulo con escucharSesion, ingresarMesa y salirMesa (src/storage/nube.js). */
export function SesionProvider({ nube, children }) {
  // 'cargando' hasta que Firebase dice si hay una Mesa ingresada; null = falta elegir
  const [rol, setRol] = useState('cargando')
  // Se mira solo al abrir la app: entró por el link de hinchas
  const { pathname } = useLocation()
  const porLinkHincha = useRef(pathname === RUTA_HINCHA)

  useEffect(() => nube.escucharSesion((esMesa) => {
    if (esMesa) return setRol('mesa')
    if (porLinkHincha.current) guardarPreferencia('rol', 'hincha')
    setRol(leerPreferencia('rol') === 'hincha' ? 'hincha' : null)
  }), [nube])

  const entrarComoHincha = useCallback(() => {
    guardarPreferencia('rol', 'hincha')
    setRol('hincha')
  }, [])

  // Si la contraseña es correcta, escucharSesion cambia el rol a 'mesa'.
  const entrarComoMesa = useCallback((contrasena) => nube.ingresarMesa(contrasena), [nube])

  const salir = useCallback(async () => {
    guardarPreferencia('rol', null)
    if (rol === 'mesa') await nube.salirMesa()
    setRol(null)
  }, [nube, rol])

  const valor = useMemo(() => ({
    rol, esMesa: rol === 'mesa', puedeEditar: rol === 'mesa', entrarComoHincha, entrarComoMesa, salir,
  }), [rol, entrarComoHincha, entrarComoMesa, salir])

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>
}

export const useSesion = () => useContext(SesionContext)
