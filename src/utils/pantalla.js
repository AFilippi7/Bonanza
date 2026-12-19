/**
 * true si se maneja con mouse o trackpad. En celulares y tablets da false: ahí un campo
 * con autoFocus abre el teclado solo y tapa media pantalla.
 */
export function usaMouse() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}
