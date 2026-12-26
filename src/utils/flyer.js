// Flyer de resultado para redes: una imagen 1080×1350 dibujada en el navegador,
// la foto del salto de fondo, jornada y día arriba, y abajo el resultado y los sponsors.
import { logoDe } from './logos.js'
import { logoGrandeDe } from './logosGrandes.js'
import { formatearFecha } from './formato.js'
import graphics from '../assets/sponsors/graphics.png'
import florencia from '../assets/sponsors/florencia.png'

export const ANCHO = 1080
export const ALTO = 1350

const NARANJA = '#ff5400'
const TITULO = '"Barlow Condensed", "Arial Narrow", sans-serif'

/** Lo que va escrito en el flyer. Devuelve null si el partido no tiene resultado. */
export function datosDelFlyer(estado, partido) {
  if (partido.estado !== 'finalizado' || !partido.marcador) return null
  const lado = (clave, idEquipo) => {
    const equipo = estado.equipos.find((e) => e.id === idEquipo)
    if (!equipo) return null
    const goleador = (partido.planilla ?? [])
      .map((l) => ({ ...l, jugador: estado.jugadores.find((j) => j.id === l.jugadorId) }))
      .filter((l) => l.jugador?.equipoId === idEquipo && l.puntos > 0)
      .sort((a, b) => b.puntos - a.puntos || a.jugador.nombre.localeCompare(b.jugador.nombre, 'es'))[0]
    return {
      nombre: equipo.nombre.toLocaleUpperCase('es'),
      color: equipo.color || NARANJA,
      logo: logoGrandeDe(equipo) ?? logoDe(equipo), // el que guarda la app mide 128 px: en el flyer se ve borroso
      puntos: partido.marcador[clave],
      goleador: goleador ? { nombre: goleador.jugador.nombre, puntos: goleador.puntos } : null,
    }
  }
  const local = lado('local', partido.localId)
  const visita = lado('visita', partido.visitaId)
  if (!local || !visita) return null
  const ausente = partido.noPresentado ? (partido.noPresentado === 'local' ? local : visita).nombre : null
  return {
    local,
    visita,
    encabezado: [`JORNADA ${partido.jornada}`, formatearFecha(partido.fecha)].filter(Boolean).join(' · ').toLocaleUpperCase('es'),
    aviso: ausente ? `NO SE PRESENTÓ ${ausente}` : null,
  }
}

export const nombreDeArchivo = ({ local, visita }, jornada) =>
  `bonanza-j${jornada}-${local.nombre}-vs-${visita.nombre}`
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') + '.png'

// ---------- Dibujo ----------

/** Texto que achica la letra hasta entrar en `ancho`. */
function texto(c, valor, x, y, { tamano, ancho = ANCHO - 100, peso = 700, fuente = TITULO, color = '#fff', alinear = 'center' }) {
  let t = tamano
  c.font = `${peso} ${t}px ${fuente}`
  const medido = c.measureText(valor).width
  if (medido > ancho) t = Math.floor((t * ancho) / medido)
  c.font = `${peso} ${t}px ${fuente}`
  c.fillStyle = color
  c.textAlign = alinear
  c.textBaseline = 'alphabetic'
  c.fillText(valor, x, y)
}

function relleno(c, color, puntos) {
  c.fillStyle = color
  c.beginPath()
  puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fill()
}

/** Logo del equipo en un círculo con el borde de su color; sin logo, sus iniciales. */
function escudo(c, equipo, img, x, y, radio) {
  c.save()
  c.beginPath()
  c.arc(x, y, radio, 0, Math.PI * 2)
  c.fillStyle = '#141414'
  c.fill()
  c.clip()
  if (img) {
    const escala = (radio * 2) / Math.max(img.width, img.height)
    const w = img.width * escala
    const h = img.height * escala
    c.drawImage(img, x - w / 2, y - h / 2, w, h)
  } else {
    const iniciales = equipo.nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('')
    texto(c, iniciales, x, y + radio * 0.3, { tamano: radio * 0.9, ancho: radio * 1.6 })
  }
  c.restore()
  c.beginPath()
  c.arc(x, y, radio, 0, Math.PI * 2)
  c.lineWidth = 10
  c.strokeStyle = equipo.color
  c.stroke()
}

/** La foto cubre todo el flyer; lo que sobra se recorta parejo de los dos lados. */
function fondo(c, foto) {
  const escala = Math.max(ANCHO / foto.width, ALTO / foto.height)
  const w = foto.width * escala
  const h = foto.height * escala
  c.imageSmoothingQuality = 'high'
  c.drawImage(foto, (ANCHO - w) / 2, (ALTO - h) / 2, w, h)
}

/** Oscurece una franja horizontal, pasando de una opacidad a otra, para que se lea el texto. */
function sombra(c, desde, hasta, inicio, fin) {
  const degrade = c.createLinearGradient(0, desde, 0, hasta)
  degrade.addColorStop(0, `rgba(0,0,0,${inicio})`)
  degrade.addColorStop(1, `rgba(0,0,0,${fin})`)
  c.fillStyle = degrade
  c.fillRect(0, desde, ANCHO, hasta - desde)
}

/** Los sponsors, centrados al pie, cada uno con su alto. */
function franjaSponsors(c, imagenes, centro) {
  const separacion = 100
  const lista = [[imagenes[0], 92], [imagenes[1], 126]]
    .filter(([img]) => img)
    .map(([img, alto]) => ({ img, alto, ancho: (img.width / img.height) * alto }))
  let x = (ANCHO - lista.reduce((suma, l) => suma + l.ancho, 0) - separacion * (lista.length - 1)) / 2
  lista.forEach(({ img, alto, ancho }) => {
    c.drawImage(img, x, centro - alto / 2, ancho, alto)
    x += ancho + separacion
  })
}

function componer(c, d, img) {
  c.fillStyle = '#000'
  c.fillRect(0, 0, ANCHO, ALTO)
  fondo(c, img.foto)
  sombra(c, 0, 260, 0.85, 0)
  sombra(c, 720, 990, 0, 0.88)
  sombra(c, 990, ALTO, 0.88, 0.88)

  texto(c, d.encabezado, ANCHO / 2, 100, { tamano: 60 })
  relleno(c, NARANJA, [[392, 868], [696, 862], [688, 928], [384, 934]])
  texto(c, 'RESULTADO', ANCHO / 2, 920, { tamano: 62, ancho: 280 })

  ;[
    { equipo: d.local, rival: d.visita, logo: img.local, xEscudo: 150, xPuntos: 400, xNombre: 270 },
    { equipo: d.visita, rival: d.local, logo: img.visita, xEscudo: 930, xPuntos: 680, xNombre: 810 },
  ].forEach(({ equipo, rival, logo, xEscudo, xPuntos, xNombre }) => {
    escudo(c, equipo, logo, xEscudo, 1005, 92)
    texto(c, String(equipo.puntos), xPuntos, 1070, { tamano: 150, ancho: 200, color: equipo.puntos > rival.puntos ? NARANJA : '#fff' })
    texto(c, equipo.nombre, xNombre, 1140, { tamano: 50, ancho: 460 })
    if (!d.aviso && equipo.goleador) {
      const linea = `${equipo.goleador.nombre.toLocaleUpperCase('es')} · ${equipo.goleador.puntos} PTS`
      texto(c, linea, xNombre, 1180, { tamano: 32, peso: 500, ancho: 460, color: '#c8c8c8' })
    }
  })
  texto(c, '–', ANCHO / 2, 1045, { tamano: 90, color: '#777' })
  if (d.aviso) texto(c, d.aviso, ANCHO / 2, 1184, { tamano: 36, color: NARANJA })
  c.fillStyle = '#444'
  c.fillRect(70, 1204, 940, 2)
  franjaSponsors(c, img.sponsors, 1276)
}

const cargarImagen = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null)
    const imagen = new Image()
    imagen.onload = () => resolve(imagen)
    imagen.onerror = () => resolve(null) // sin imagen, el flyer sale igual
    imagen.src = src
  })

export async function dibujarFlyer(lienzo, datos, foto) {
  lienzo.width = ANCHO
  lienzo.height = ALTO
  // Las fuentes web tienen que estar cargadas antes de dibujar, o sale la de reemplazo.
  await Promise.allSettled([500, 700].map((peso) => document.fonts?.load(`${peso} 80px "Barlow Condensed"`)))
  const url = URL.createObjectURL(foto)
  try {
    const [fotoLista, local, visita, ...sponsors] = await Promise.all(
      [url, datos.local.logo, datos.visita.logo, graphics, florencia].map(cargarImagen),
    )
    if (!fotoLista) throw new Error('foto_ilegible')
    componer(lienzo.getContext('2d'), datos, { foto: fotoLista, local, visita, sponsors })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Genera el PNG del partido con la foto elegida (un archivo de imagen) y lo descarga. */
export async function descargarFlyer(estado, partido, foto) {
  const datos = datosDelFlyer(estado, partido)
  if (!datos) throw new Error('sin_resultado')
  const lienzo = document.createElement('canvas')
  await dibujarFlyer(lienzo, datos, foto)
  const png = await new Promise((resolve) => lienzo.toBlob(resolve, 'image/png'))
  if (!png) throw new Error('sin_imagen')
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(png)
  enlace.download = nombreDeArchivo(datos, partido.jornada)
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000)
}
