// Animaciones con GSAP: un solo lugar donde se registran los plugins y se definen los efectos.
// Regla: si la persona pidió "reducir movimiento" (o el entorno no puede animar, como los tests),
// no se anima nada y el contenido se muestra tal cual.
import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)
// ScrollTrigger y SplitText necesitan un navegador real (usan matchMedia); en los tests (jsdom) no se registran.
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger, SplitText)
}

export { gsap, ScrollTrigger, SplitText, useGSAP }

/** true si se puede animar: hay navegador real y no se pidió reducir el movimiento. */
export function puedeAnimar() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const EASE = 'power3.out'

/**
 * Título que "sube" letra por letra desde atrás de una máscara.
 * autoSplit vuelve a cortar el texto si cambia la fuente o el ancho, para que nunca quede desalineado.
 */
export function revelarTitulo(elemento, opciones = {}) {
  if (!elemento) return null
  const { aria = 'auto', ...animacion } = opciones
  return SplitText.create(elemento, {
    type: 'chars,words',
    mask: 'chars',
    autoSplit: true,
    aria, // 'auto': los lectores de pantalla siguen leyendo la palabra completa
    onSplit: (corte) =>
      gsap.from(corte.chars, {
        yPercent: 110,
        rotate: 6,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.035,
        ...animacion,
      }),
  })
}

/**
 * Elementos que aparecen (suben y se funden) a medida que entran en pantalla al hacer scroll.
 * Se agrupan los que entran juntos para escalonarlos; cada uno se anima una sola vez.
 */
export function revelarAlScroll(selector, { y = 28, stagger = 0.07, start = 'top 92%' } = {}) {
  const elementos = gsap.utils.toArray(selector)
  if (elementos.length === 0) return
  gsap.set(elementos, { autoAlpha: 0, y })
  ScrollTrigger.batch(elementos, {
    start,
    once: true,
    onEnter: (lote) => gsap.to(lote, { autoAlpha: 1, y: 0, duration: 0.7, ease: EASE, stagger, overwrite: true }),
  })
}

/** Línea divisoria que se dibuja de izquierda a derecha. */
export function dibujarLinea(elemento, opciones = {}) {
  if (!elemento) return null
  return gsap.from(elemento, { scaleX: 0, transformOrigin: 'left center', duration: 1, ease: 'expo.inOut', ...opciones })
}

/**
 * Hook: los elementos que coinciden con `selector` (dentro del contenedor que recibe la ref)
 * aparecen al entrar en pantalla. `dependencias` vuelve a armar la animación cuando cambian
 * (por ejemplo, al elegir otra jornada).
 */
export function useRevelarAlScroll(selector, dependencias = [], opciones) {
  const raiz = useRef(null)
  useGSAP(() => {
    if (!puedeAnimar()) return
    revelarAlScroll(gsap.utils.selector(raiz)(selector), opciones)
  }, { scope: raiz, dependencies: dependencias, revertOnUpdate: true })
  return raiz
}
