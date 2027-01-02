// Páginas de privacidad y de términos. Si cambia qué datos se guardan, actualizar el texto y la fecha.
import { TORNEO } from '../config/reglas.js'
import CabeceraPagina from '../components/layout/CabeceraPagina.jsx'

const ACTUALIZADO = '2 de enero de 2027'

function Pagina({ titulo, children }) {
  return (
    <div className="pagina">
      <CabeceraPagina etiqueta="Legal" titulo={titulo}>
        <p>Última actualización: {ACTUALIZADO}.</p>
      </CabeceraPagina>
      <div className="panel legal">{children}</div>
    </div>
  )
}

export function Privacidad() {
  return (
    <Pagina titulo="Privacidad">
      <h2>Qué es esta página</h2>
      <p>Es la página del torneo de básquet {TORNEO.nombre}, administrada por la organización del torneo.</p>

      <h2>Qué datos se publican</h2>
      <p>
        De cada jugador: nombre, número de camiseta, equipo, si es federado o capitán, y sus estadísticas en el
        torneo (puntos, triples, faltas y expulsiones). Del jugador elegido MVP de una fecha, también la foto de su
        premiación. Cualquiera que entre a la página puede verlos.
      </p>

      <h2>Qué pasa cuando entrás a mirar</h2>
      <p>
        No tenés que registrarte y no te pedimos ningún dato. No usamos publicidad, estadísticas de visitas ni
        cookies de seguimiento. Tu navegador guarda una copia del torneo para cargar más rápido y recordar que ya
        viste el aviso; podés borrarla desde los ajustes del navegador.
      </p>

      <h2>Servicios de terceros</h2>
      <p>
        La página y la base de datos funcionan en Firebase, y las tipografías vienen de Google Fonts. Los dos son
        servicios de Google, que recibe datos técnicos como tu dirección IP para poder entregar el contenido.
      </p>

      <h2>Corregir o quitar tus datos</h2>
      <p>
        Si jugás en el torneo y querés ver, corregir o quitar tus datos, pedíselo a la organización. Si el jugador
        es menor de edad, puede pedirlo su madre, padre o tutor. En Argentina estos derechos los reconoce la
        Ley 25.326 de Protección de los Datos Personales.
      </p>
    </Pagina>
  )
}

export function Terminos() {
  return (
    <Pagina titulo="Términos y condiciones">
      <h2>Para qué sirve</h2>
      <p>La página informa los partidos, resultados, posiciones y estadísticas de {TORNEO.nombre}. Es de uso gratuito.</p>

      <h2>Resultados</h2>
      <p>
        El marcador en vivo y las estadísticas los carga la Mesa a mano y pueden tener errores o demoras. Ante una
        diferencia, vale la planilla oficial de la organización del torneo.
      </p>

      <h2>Uso permitido</h2>
      <p>
        Podés mirar y compartir la página. No está permitido intentar entrar como Mesa sin autorización, alterar
        los datos ni sobrecargar el servicio.
      </p>

      <h2>Nombres y logos</h2>
      <p>Los nombres y logos de los equipos pertenecen a cada equipo.</p>

      <h2>Disponibilidad y cambios</h2>
      <p>La página puede no estar disponible en algún momento. Estos términos pueden cambiar; vale la versión publicada acá.</p>
    </Pagina>
  )
}
