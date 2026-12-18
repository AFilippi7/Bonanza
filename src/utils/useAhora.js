import { useEffect, useState } from 'react'

/** Devuelve la hora actual (ms) y la refresca cada `cada` ms mientras `activo` sea true. */
export function useAhora(activo, cada = 250) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    setAhora(Date.now())
    if (!activo) return undefined
    const temporizador = setInterval(() => setAhora(Date.now()), cada)
    return () => clearInterval(temporizador)
  }, [activo, cada])
  return ahora
}
