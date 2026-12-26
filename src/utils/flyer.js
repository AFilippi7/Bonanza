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

// Cada diseño combina una composición, una paleta y un fondo. Son 3, 4 y 5 (sin divisores en común),
// así que recién se repite una combinación después de 60 partidos: más que todo el torneo.
export const PALETAS = {
  naranja: { fondo: '#ff5400', texto: '#ffffff', acento: '#111111', sobreAcento: '#ffffff', tenue: '#ffd9c7', panel: '#ffffff', textoPanel: '#111111', avisoPanel: '#c24100' },
  noche: { fondo: '#0a0a0c', texto: '#ffffff', acento: '#ff5400', sobreAcento: '#ffffff', tenue: '#a8a8a8', panel: '#ffffff', textoPanel: '#111111', avisoPanel: '#c24100' },
  hueso: { fondo: '#f3ece1', texto: '#141414', acento: '#d94600', sobreAcento: '#ffffff', tenue: '#6b655d', panel: '#141414', textoPanel: '#ffffff', avisoPanel: '#ff7a33' },
  cuero: { fondo: '#6e2a0d', texto: '#fff3e6', acento: '#ffb347', sobreAcento: '#1a0c04', tenue: '#d9a88c', panel: '#fff3e6', textoPanel: '#1a0c04', avisoPanel: '#a63a00' },
}
export const FONDOS = ['luz', 'cancha', 'pelota', 'franjas', 'puntos']

/** El diseño depende del lugar del partido en el torneo: cada uno tiene el suyo y lo conserva. */
export function disenoDe(estado, partido) {
  const clave = (p) => `${String(p.jornada).padStart(3, '0')} ${p.fecha} ${p.hora} ${p.id}`
  const orden = (estado.partidos ?? []).map(clave).sort()
  const n = Math.max(0, orden.indexOf(clave(partido)))
  const paletas = Object.keys(PALETAS)
  return { plantilla: PLANTILLAS[n % PLANTILLAS.length], paleta: paletas[n % paletas.length], fondo: FONDOS[n % FONDOS.length] }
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

function goleadores(c, { local, visita }, y, p) {
  if (!local.goleador && !visita.goleador) return
  texto(c, 'MÁXIMOS ANOTADORES', ANCHO / 2, y, { tamano: 36, peso: 600, color: p.acento })
  ;[[local, 290], [visita, 790]].forEach(([equipo, x]) => {
    if (!equipo.goleador) return
    texto(c, equipo.goleador.nombre.toLocaleUpperCase('es'), x, y + 58, { tamano: 46, ancho: 440, color: p.texto })
    texto(c, `${equipo.goleador.puntos} PUNTOS`, x, y + 102, { tamano: 36, peso: 500, color: p.texto })
  })
}

// Adornos muy suaves detrás del contenido: cambian el aire de la placa sin competir con los datos.
const ADORNOS = {
  luz(c) {
    const luz = c.createRadialGradient(ANCHO / 2, 0, 40, ANCHO / 2, 0, 1100)
    luz.addColorStop(0, 'rgba(255,190,130,0.35)')
    luz.addColorStop(1, 'rgba(255,190,130,0)')
    c.fillStyle = luz
    c.fillRect(0, 0, ANCHO, ALTO)
  },
  // Líneas de la cancha: círculo central, mitad y las dos líneas de tres.
  cancha(c) {
    c.beginPath()
    c.moveTo(0, ALTO / 2)
    c.lineTo(ANCHO, ALTO / 2)
    c.stroke()
    ;[[ALTO / 2, 230, 0, Math.PI * 2], [0, 460, 0, Math.PI], [ALTO, 460, Math.PI, Math.PI * 2]].forEach(([y, r, a, b]) => {
      c.beginPath()
      c.arc(ANCHO / 2, y, r, a, b)
      c.stroke()
    })
  },
  // Las costuras de una pelota gigante asomando por un costado.
  pelota(c) {
    const x = 930
    const y = 760
    const r = 620
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.moveTo(x - r, y)
    c.lineTo(x + r, y)
    c.moveTo(x, y - r)
    c.lineTo(x, y + r)
    c.stroke()
    ;[-1, 1].forEach((lado) => {
      c.beginPath()
      c.arc(x + lado * r * 1.25, y, r, 0, Math.PI * 2)
      c.stroke()
    })
  },
  franjas(c) {
    c.lineWidth = 46
    for (let x = -ALTO; x < ANCHO; x += 190) {
      c.beginPath()
      c.moveTo(x, ALTO)
      c.lineTo(x + ALTO, 0)
      c.stroke()
    }
  },
  puntos(c) {
    for (let y = 30; y < ALTO; y += 44) {
      for (let x = 30; x < ANCHO; x += 44) {
        c.beginPath()
        c.arc(x, y, 2 + (7 * y) / ALTO, 0, Math.PI * 2)
        c.fill()
      }
    }
  },
}

function pintarFondo(c, p, fondo) {
  c.fillStyle = p.fondo
  c.fillRect(0, 0, ANCHO, ALTO)
  c.save()
  c.strokeStyle = c.fillStyle = p.texto
  c.globalAlpha = fondo === 'luz' ? 1 : 0.09
  c.lineWidth = 12
  ADORNOS[fondo](c)
  c.restore()
}

const COMPOSICIONES = {
  // BONANZA gigante y la mano con la pelota, como el afiche.
  afiche(c, d, { img, mano: foto }, p) {
    texto(c, 'BONANZA', ANCHO / 2, 290, { tamano: 330, peso: 400, fuente: MARCA, ancho: 980, color: p.texto })
    if (foto) {
      const alto = 620
      const ancho = (foto.width / foto.height) * alto
      c.drawImage(foto, (ANCHO - ancho) / 2, 250, ancho, alto)
    }
    texto(c, 'CUP', 90, 390, { tamano: 110, peso: 400, fuente: MARCA, alinear: 'left', color: p.texto })

    c.fillStyle = p.panel
    c.fillRect(50, 800, 980, 450)
    escudo(c, d.local, img.local, 210, 935, 100)
    escudo(c, d.visita, img.visita, 870, 935, 100)
    texto(c, `${d.local.puntos} - ${d.visita.puntos}`, ANCHO / 2, 1000, { tamano: 190, ancho: 420, color: p.textoPanel })
    texto(c, d.local.nombre, 290, 1110, { tamano: 58, ancho: 440, color: p.textoPanel })
    texto(c, d.visita.nombre, 790, 1110, { tamano: 58, ancho: 440, color: p.textoPanel })
    texto(c, d.aviso ?? 'RESULTADO FINAL', ANCHO / 2, 1205, { tamano: 46, ancho: 900, color: p.avisoPanel })
    texto(c, d.pie, ANCHO / 2, 1310, { tamano: 44, peso: 600, color: p.texto })
  },

  // Un equipo por fila.
  cancha(c, d, { img }, p) {
    texto(c, 'BONANZA CUP', ANCHO / 2, 110, { tamano: 60, peso: 400, fuente: MARCA, color: p.texto })
    relleno(c, p.acento, [[215, 160], [885, 150], [870, 295], [200, 305]])
    texto(c, 'RESULTADO', ANCHO / 2, 275, { tamano: 140, ancho: 600, color: p.sobreAcento })

    ;[[d.local, img.local, 475, d.visita], [d.visita, img.visita, 790, d.local]].forEach(([equipo, logo, y, rival]) => {
      const gano = equipo.puntos > rival.puntos
      escudo(c, equipo, logo, 190, y, 120)
      texto(c, equipo.nombre, 345, y + 25, { tamano: 72, ancho: 430, alinear: 'left', color: gano ? p.texto : p.tenue })
      texto(c, String(equipo.puntos), 1010, y + 65, { tamano: 200, ancho: 220, alinear: 'right', color: gano ? p.acento : p.texto })
    })
    c.fillStyle = p.tenue
    c.fillRect(70, 632, 940, 3)

    if (d.aviso) texto(c, d.aviso, ANCHO / 2, 1050, { tamano: 60, color: p.acento })
    else goleadores(c, d, 1030, p)
    texto(c, d.pie, ANCHO / 2, 1290, { tamano: 44, peso: 600, color: p.texto })
  },

  // Cortes diagonales, con los escudos enfrentados.
  diagonal(c, d, { img }, p) {
    relleno(c, p.acento, [[660, 0], [ANCHO, 0], [ANCHO, 420]])
    relleno(c, p.texto, [[600, 0], [640, 0], [ANCHO, 444], [ANCHO, 490]])
    relleno(c, p.acento, [[0, 1180], [170, ALTO], [0, ALTO]])
    relleno(c, p.texto, [[0, 1120], [0, 1155], [195, ALTO], [230, ALTO]])

    texto(c, 'RESULTADO', 70, 190, { tamano: 160, ancho: 620, alinear: 'left', color: p.texto })
    texto(c, 'DEL PARTIDO', 74, 260, { tamano: 68, peso: 500, alinear: 'left', color: p.acento })

    escudo(c, d.local, img.local, 270, 500, 160)
    escudo(c, d.visita, img.visita, 810, 500, 160)
    texto(c, 'VS', ANCHO / 2, 525, { tamano: 70, color: p.tenue })
    texto(c, d.local.nombre, 270, 740, { tamano: 62, ancho: 440, color: p.texto })
    texto(c, d.visita.nombre, 810, 740, { tamano: 62, ancho: 440, color: p.texto })
    texto(c, String(d.local.puntos), 270, 965, { tamano: 250, ancho: 400, color: p.texto })
    texto(c, String(d.visita.puntos), 810, 965, { tamano: 250, ancho: 400, color: p.texto })
    c.fillStyle = p.acento
    c.fillRect(500, 870, 80, 16)

    if (d.aviso) texto(c, d.aviso, ANCHO / 2, 1080, { tamano: 60, color: p.acento })
    else goleadores(c, d, 1060, p)
    texto(c, `BONANZA CUP · ${d.pie}`, 1030, 1310, { tamano: 40, ancho: 580, peso: 600, alinear: 'right', color: p.texto })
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

export async function dibujarFlyer(lienzo, datos, { plantilla, paleta, fondo }) {
  lienzo.width = ANCHO
  lienzo.height = ALTO
  const c = lienzo.getContext('2d')
  // Las fuentes web tienen que estar cargadas antes de dibujar, o sale la de reemplazo.
  await Promise.allSettled([
    ...[500, 600, 700].map((peso) => document.fonts?.load(`${peso} 80px "Barlow Condensed"`)),
    document.fonts?.load('400 80px Anton', 'BONANZACUP'),
  ])
  const [local, visita, foto] = await Promise.all([datos.local.logo, datos.visita.logo, mano].map(cargarImagen))
  pintarFondo(c, PALETAS[paleta], fondo)
  COMPOSICIONES[plantilla](c, datos, { img: { local, visita }, mano: foto }, PALETAS[paleta])
}

/** Genera el PNG del partido y lo descarga. */
export async function descargarFlyer(estado, partido) {
  const datos = datosDelFlyer(estado, partido)
  if (!datos) throw new Error('sin_resultado')
  const lienzo = document.createElement('canvas')
  await dibujarFlyer(lienzo, datos, disenoDe(estado, partido))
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
