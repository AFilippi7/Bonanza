import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { TORNEO, PARTIDO } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { gsap, useGSAP, puedeAnimar, revelarTitulo, revelarAlScroll } from '../utils/animaciones.js'
import PartidosPortada from '../components/partido/PartidosPortada.jsx'
import mano from '../assets/mano-pelota.webp'

// `hincha`: texto para quien solo mira (si no está, se usa el mismo)
const ACCESOS = [
  { ruta: '/equipos', titulo: 'Equipos', texto: 'Cargá los planteles y los federados.', hincha: 'Los planteles de cada equipo.' },
  { ruta: '/fixture', titulo: 'Jornada', texto: 'Jornadas, cruces y resultados.' },
  { ruta: '/fecha', titulo: 'Fecha', texto: 'Los cruces de cada fecha y cómo le fue a cada equipo.' },
  { ruta: '/partido', titulo: 'Partido en vivo', texto: 'Puntos, faltas, tiempos muertos y cambios.', hincha: 'Marcador, reloj y jugadas, al instante.' },
  { ruta: '/posiciones', titulo: 'Posiciones', texto: 'La tabla del torneo.' },
  { ruta: '/estadisticas', titulo: 'Estadísticas', texto: 'Goleadores y triples.' },
]

export default function Inicio() {
  const raiz = useRef(null)
  const { puedeEditar } = useTorneo()

  useGSAP(() => {
    if (!puedeAnimar()) return
    const q = gsap.utils.selector(raiz)
    const [escena] = q('.escena')
    const [afiche] = q('.afiche')

    // Entrada: el afiche se despliega, las letras suben y la mano asoma con la pelota.
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from(afiche, { clipPath: 'inset(0% 0% 100% 0% round 10px)', duration: 1, clearProps: 'clipPath' }, 0)
      .from(q('.afiche__mano img'), { yPercent: 70, duration: 1.3 }, 0.35)
    revelarTitulo(q('.afiche__palabra'), { delay: 0.3, stagger: 0.04, duration: 1.1, aria: 'none' })

    // Scroll: el afiche queda fijo (position: sticky) mientras la mano levanta la pelota hasta tapar las letras.
    escena.classList.add('escena--animada')
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: escena, start: 'top 80px', end: 'bottom bottom', scrub: 0.6 } })
      .fromTo(q('.afiche__mano'), { yPercent: 40, rotate: -4, scale: 0.9 }, { yPercent: 0, rotate: 0, scale: 1 }, 0)

    revelarAlScroll(q('.fecha'), { y: 36, stagger: 0.12 })

    // "Todo el torneo": el título se revela al llegar y los accesos aparecen en cascada.
    const [tituloSeccion] = q('.seccion__titulo')
    revelarTitulo(tituloSeccion, { scrollTrigger: { trigger: tituloSeccion, start: 'top 88%' } })
    gsap.from(q('.seccion > .etiqueta-seccion'), {
      autoAlpha: 0, y: 12, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: tituloSeccion, start: 'top 90%' },
    })
    revelarAlScroll(q('.accesos li'), { y: 36, stagger: 0.09 })
    return () => escena.classList.remove('escena--animada')
  }, { scope: raiz })

  return (
    <div className="inicio" ref={raiz}>
      <section className="escena" aria-label={TORNEO.nombre}>
        <div className="afiche">
          <h1 className="afiche__titulo" aria-label={TORNEO.nombre}>
            {TORNEO.nombre.split(' ').map((palabra, i) => (
              <span key={palabra} className={`afiche__linea ${i === 0 ? '' : 'afiche__linea--chica'}`}>
                <span className="afiche__palabra">{palabra}</span>
              </span>
            ))}
          </h1>
          <div className="afiche__mano">
            <img src={mano} width="415" height="679" alt="" />
          </div>
        </div>
      </section>

      <PartidosPortada />

      <p className="bajada-torneo">
        Liga de {TORNEO.equiposIniciales} equipos, todos contra todos a una sola rueda.
        Cuatro cuartos de {PARTIDO.minutosPorCuarto} minutos.
      </p>

      <section className="seccion" aria-labelledby="titulo-accesos">
        <p className="etiqueta-seccion">Empezá por acá</p>
        <h2 id="titulo-accesos" className="seccion__titulo">Todo el torneo</h2>
        <ul className="accesos">
          {ACCESOS.map((a) => (
            <li key={a.ruta}>
              <Link className="acceso" to={a.ruta}>
                <span className="acceso__titulo">{a.titulo}</span>
                <span className="acceso__texto">{puedeEditar ? a.texto : (a.hincha ?? a.texto)}</span>
                <span className="acceso__flecha" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

    </div>
  )
}
