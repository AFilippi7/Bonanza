// Flyer de resultado para redes: una imagen 1080×1350 dibujada en el navegador,
// con los colores y estilos de las piezas que ya usa el torneo.
import mano from '../assets/mano-pelota.webp'
import { logoDe } from './logos.js'
import { logoGrandeDe } from './logosGrandes.js'
import { formatearFecha } from './formato.js'

export const ANCHO = 1080
export const ALTO = 1350
export const PLANTILLAS = ['afiche', 'cancha', 'diagonal']

const NARANJA = '#ff5400'
const TITULO = '"Barlow Condensed", "Arial Narrow", sans-serif'
const MARCA = 'Anton, "Barlow Condensed", sans-serif'

/** Los partidos de una misma jornada usan formatos distintos; cada partido conserva siempre el suyo. */
export function plantillaDe(estado, partido) {
  const deLaJornada = (estado.partidos ?? [])
    .filter((p) => p.jornada === partido.jornada)
    .sort((a, b) => `${a.fecha}${a.hora}${a.id}`.localeCompare(`${b.fecha}${b.hora}${b.id}`))
  const lugar = Math.max(0, deLaJornada.findIndex((p) => p.id === partido.id))
  return PLANTILLAS[(lugar + partido.jornada - 1) % PLANTILLAS.length]
}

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
    pie: [`JORNADA ${partido.jornada}`, formatearFecha(partido.fecha)].filter(Boolean).join(' · '),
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

function goleadores(c, { local, visita }, y, color, acento) {
  if (!local.goleador && !visita.goleador) return
  texto(c, 'MÁXIMOS ANOTADORES', ANCHO / 2, y, { tamano: 36, peso: 600, color: acento })
  ;[[local, 290], [visita, 790]].forEach(([equipo, x]) => {
    if (!equipo.goleador) return
    texto(c, equipo.goleador.nombre.toLocaleUpperCase('es'), x, y + 58, { tamano: 46, ancho: 440, color })
    texto(c, `${equipo.goleador.puntos} PUNTOS`, x, y + 102, { tamano: 36, peso: 500, color })
  })
}

const DIBUJOS = {
  // Fondo naranja, BONANZA gigante y la mano con la pelota, como el afiche.
  afiche(c, d, { img, mano: foto }) {
    c.fillStyle = NARANJA
    c.fillRect(0, 0, ANCHO, ALTO)
    texto(c, 'BONANZA', ANCHO / 2, 290, { tamano: 330, peso: 400, fuente: MARCA, ancho: 980 })
    if (foto) {
      const alto = 620
      const ancho = (foto.width / foto.height) * alto
      c.drawImage(foto, (ANCHO - ancho) / 2, 250, ancho, alto)
    }
    texto(c, 'CUP', 90, 390, { tamano: 110, peso: 400, fuente: MARCA, alinear: 'left' })

    c.fillStyle = '#fff'
    c.fillRect(50, 800, 980, 450)
    escudo(c, d.local, img.local, 210, 935, 100)
    escudo(c, d.visita, img.visita, 870, 935, 100)
    texto(c, `${d.local.puntos} - ${d.visita.puntos}`, ANCHO / 2, 1000, { tamano: 190, ancho: 420, color: '#111' })
    texto(c, d.local.nombre, 290, 1110, { tamano: 58, ancho: 440, color: '#111' })
    texto(c, d.visita.nombre, 790, 1110, { tamano: 58, ancho: 440, color: '#111' })
    texto(c, d.aviso ?? 'RESULTADO FINAL', ANCHO / 2, 1205, { tamano: 46, ancho: 900, color: '#d94600' })
    texto(c, d.pie, ANCHO / 2, 1310, { tamano: 44, peso: 600 })
  },

  // Fondo negro con luces de estadio y un equipo por fila.
  cancha(c, d, { img }) {
    c.fillStyle = '#0a0a0c'
    c.fillRect(0, 0, ANCHO, ALTO)
    const luz = c.createRadialGradient(ANCHO / 2, 0, 40, ANCHO / 2, 0, 1000)
    luz.addColorStop(0, 'rgba(255,140,60,0.38)')
    luz.addColorStop(1, 'rgba(255,140,60,0)')
    c.fillStyle = luz
    c.fillRect(0, 0, ANCHO, ALTO)

    texto(c, 'BONANZA CUP', ANCHO / 2, 110, { tamano: 60, peso: 400, fuente: MARCA })
    relleno(c, NARANJA, [[215, 160], [885, 150], [870, 295], [200, 305]])
    texto(c, 'RESULTADO', ANCHO / 2, 275, { tamano: 140, ancho: 600 })

    ;[[d.local, img.local, 475, d.visita], [d.visita, img.visita, 790, d.local]].forEach(([equipo, logo, y, rival]) => {
      const gano = equipo.puntos > rival.puntos
      escudo(c, equipo, logo, 190, y, 120)
      texto(c, equipo.nombre, 345, y + 25, { tamano: 72, ancho: 430, alinear: 'left', color: gano ? '#fff' : '#a8a8a8' })
      texto(c, String(equipo.puntos), 1010, y + 65, { tamano: 200, ancho: 220, alinear: 'right', color: gano ? NARANJA : '#fff' })
    })
    c.fillStyle = '#333'
    c.fillRect(70, 632, 940, 3)

    if (d.aviso) texto(c, d.aviso, ANCHO / 2, 1050, { tamano: 60, color: NARANJA })
    else goleadores(c, d, 1030, '#fff', NARANJA)
    texto(c, d.pie, ANCHO / 2, 1290, { tamano: 44, peso: 600, color: '#cfcfcf' })
  },

  // Cortes diagonales naranjas sobre oscuro, con los escudos enfrentados.
  diagonal(c, d, { img }) {
    c.fillStyle = '#1b1c20'
    c.fillRect(0, 0, ANCHO, ALTO)
    relleno(c, NARANJA, [[660, 0], [ANCHO, 0], [ANCHO, 420]])
    relleno(c, '#fff', [[600, 0], [640, 0], [ANCHO, 444], [ANCHO, 490]])
    relleno(c, NARANJA, [[0, 1180], [170, ALTO], [0, ALTO]])
    relleno(c, '#fff', [[0, 1120], [0, 1155], [195, ALTO], [230, ALTO]])

    texto(c, 'RESULTADO', 70, 190, { tamano: 160, ancho: 620, alinear: 'left' })
    texto(c, 'DEL PARTIDO', 74, 260, { tamano: 68, peso: 500, alinear: 'left', color: NARANJA })

    escudo(c, d.local, img.local, 270, 500, 160)
    escudo(c, d.visita, img.visita, 810, 500, 160)
    texto(c, 'VS', ANCHO / 2, 525, { tamano: 70, color: '#8a8a8a' })
    texto(c, d.local.nombre, 270, 740, { tamano: 62, ancho: 440 })
    texto(c, d.visita.nombre, 810, 740, { tamano: 62, ancho: 440 })
    texto(c, String(d.local.puntos), 270, 965, { tamano: 250, ancho: 400 })
    texto(c, String(d.visita.puntos), 810, 965, { tamano: 250, ancho: 400 })
    c.fillStyle = NARANJA
    c.fillRect(500, 870, 80, 16)

    if (d.aviso) texto(c, d.aviso, ANCHO / 2, 1080, { tamano: 60, color: NARANJA })
    else goleadores(c, d, 1060, '#fff', NARANJA)
    texto(c, `BONANZA CUP · ${d.pie}`, 1030, 1310, { tamano: 40, ancho: 580, peso: 600, alinear: 'right' })
  },
}

const cargarImagen = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null)
    const imagen = new Image()
    imagen.onload = () => resolve(imagen)
    imagen.onerror = () => resolve(null) // sin imagen, el flyer sale igual
    imagen.src = src
  })

export async function dibujarFlyer(lienzo, datos, plantilla) {
  lienzo.width = ANCHO
  lienzo.height = ALTO
  const c = lienzo.getContext('2d')
  // Las fuentes web tienen que estar cargadas antes de dibujar, o sale la de reemplazo.
  await Promise.allSettled([
    ...[500, 600, 700].map((peso) => document.fonts?.load(`${peso} 80px "Barlow Condensed"`)),
    document.fonts?.load('400 80px Anton', 'BONANZACUP'),
  ])
  const [local, visita, foto] = await Promise.all([datos.local.logo, datos.visita.logo, mano].map(cargarImagen))
  DIBUJOS[plantilla](c, datos, { img: { local, visita }, mano: foto })
}

/** Genera el PNG del partido y lo descarga. */
export async function descargarFlyer(estado, partido) {
  const datos = datosDelFlyer(estado, partido)
  if (!datos) throw new Error('sin_resultado')
  const lienzo = document.createElement('canvas')
  await dibujarFlyer(lienzo, datos, plantillaDe(estado, partido))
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
