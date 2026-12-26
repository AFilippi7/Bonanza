// Logos en alta para el flyer, recortados de las placas de bienvenida del torneo.
// Solo los importa flyer.js, así que se descargan recién al generar uno.
import bandaDelDedo from '../assets/logos/banda-del-dedo.webp'
import bonanza from '../assets/logos/bonanza.webp'
import gallineta from '../assets/logos/gallineta.webp'
import lastDance from '../assets/logos/last-dance.webp'
import nonina from '../assets/logos/nonina.webp'
import prodas from '../assets/logos/prodas.webp'
import unionYBirra from '../assets/logos/union-y-birra.webp'
import zona23 from '../assets/logos/zona-2-3.webp'

const LOGOS = [
  [/dedo/i, bandaDelDedo],
  [/^bonanza/i, bonanza],
  [/gallineta/i, gallineta],
  [/last dance/i, lastDance],
  [/nonina/i, nonina],
  [/prodas/i, prodas],
  [/uni[oó]n y birra/i, unionYBirra],
  [/zona 2.?3/i, zona23],
]

export const logoGrandeDe = (equipo) => LOGOS.find(([nombre]) => nombre.test(equipo.nombre.trim()))?.[1] ?? null
