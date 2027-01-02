import { ALMACENAMIENTO } from '../config/reglas.js'

const PESO_MAXIMO_ENTRADA = 8 * 1024 * 1024 // 8 MB: solo se aceptan archivos razonables

/**
 * Reduce una imagen a un logo liviano (data URL) para guardarlo en localStorage.
 * Rechaza con Error('no_es_imagen' | 'imagen_pesada' | 'imagen_ilegible').
 */
export function reducirImagen(archivo, { ladoMaxPx, calidad, pesoMaximo = PESO_MAXIMO_ENTRADA, esFoto = false } = ALMACENAMIENTO.logo) {
  return new Promise((resolve, reject) => {
    if (!archivo || !String(archivo.type).startsWith('image/')) return reject(new Error('no_es_imagen'))
    if (archivo.size > pesoMaximo) return reject(new Error('imagen_pesada'))

    const url = URL.createObjectURL(archivo)
    const imagen = new Image()
    imagen.onload = () => {
      const ancho = imagen.naturalWidth || ladoMaxPx
      const alto = imagen.naturalHeight || ladoMaxPx
      const escala = Math.min(1, ladoMaxPx / Math.max(ancho, alto))
      const lienzo = document.createElement('canvas')
      lienzo.width = Math.max(1, Math.round(ancho * escala))
      lienzo.height = Math.max(1, Math.round(alto * escala))
      lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
      URL.revokeObjectURL(url)
      const datos = lienzo.toDataURL('image/webp', calidad)
      // El iPhone no genera webp y devuelve PNG, que en una foto pesa demasiado: ahí va JPG.
      resolve(esFoto && !datos.startsWith('data:image/webp') ? lienzo.toDataURL('image/jpeg', calidad) : datos)
    }
    imagen.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('imagen_ilegible'))
    }
    imagen.src = url
  })
}

export const MENSAJES_IMAGEN = {
  no_es_imagen: 'El archivo no es una imagen.',
  imagen_pesada: 'La imagen es demasiado pesada. Elegí una más liviana.',
  imagen_ilegible: 'No se pudo leer la imagen.',
}
