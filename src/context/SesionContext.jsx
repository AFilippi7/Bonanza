// Quién está usando la app: el Hincha (solo mira) o la Mesa (carga y edita todo).
// Todo el que abre la página es Hincha. La Mesa ingresa en RUTA_MESA, que no está enlazada en
// ninguna pantalla: se valida con Firebase (mail fijo + contraseña) y queda ingresada hasta "Salir".
// Esconder la ruta solo evita intentos por curiosidad; lo que protege son la contraseña y las reglas.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export const RUTA_MESA = '/mesa'
/** Link viejo para compartir con el público: hoy equivale a la portada. */
export const RUTA_HINCHA = '/hincha'

// Sin <SesionProvider> (por ejemplo en los tests de pantallas) se comporta como la Mesa.
const SIN_SESION = { rol: 'mesa', esMesa: true, puedeEditar: true, async entrarComoMesa() { return { ok: true } }, async salir() {} }

const SesionContext = createContext(SIN_SESION)

export const MENSAJES_LOGIN = {
  contrasena_incorrecta: 'La contraseña no es correcta.',
  demasiados_intentos: 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  sin_conexion: 'No hay conexión a internet para verificar la contraseña.',
  error_desconocido: 'No se pudo ingresar. Probá de nuevo.',
}

/** `nube`: módulo con escucharSesion, ingresarMesa y salirMesa (src/storage/nube.js). */
export function SesionProvider({ nube, children }) {
  // 'cargando' hasta que Firebase dice si hay una Mesa ingresada en este navegador
  const [rol, setRol] = useState('cargando')

  useEffect(() => nube.escucharSesion((esMesa) => setRol(esMesa ? 'mesa' : 'hincha')), [nube])

  // Si la contraseña es correcta, escucharSesion cambia el rol a 'mesa'; al salir, a 'hincha'.
  const entrarComoMesa = useCallback((contrasena) => nube.ingresarMesa(contrasena), [nube])
  const salir = useCallback(() => nube.salirMesa(), [nube])

  const valor = useMemo(() => ({
    rol, esMesa: rol === 'mesa', puedeEditar: rol === 'mesa', entrarComoMesa, salir,
  }), [rol, entrarComoMesa, salir])

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>
}

export const useSesion = () => useContext(SesionContext)
