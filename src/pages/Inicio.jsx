import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { TORNEO, PARTIDO } from '../config/reglas.js'
import { useTorneo } from '../context/TorneoContext.jsx'
import { gsap, useGSAP, puedeAnimar, revelarTitulo, revelarAlScroll } from '../utils/animaciones.js'
import flyer from '../assets/flyer.webp'

// `hincha`: texto para quien solo mira (si no está, se usa el mismo)
const ACCESOS = [
  { ruta: '/equipos', titulo: 'Equipos', texto: 'Cargá los planteles y los federados.', hincha: 'Los planteles de cada equipo.' },
  { ruta: '/fixture', titulo: 'Fixture', texto: 'Jornadas, cruces y resultados.' },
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
    const [hero] = q('.hero-torneo')
    const [imagen] = q('.hero-torneo__imagen')
    const [texto] = q('.hero-torneo__texto')

    // Entrada: el bloque naranja se despliega, el flyer se revela y el texto entra en cascada.
    const entrada = gsap.timeline({ defaults: { ease: 'expo.out' } })
    entrada
      .from(hero, { clipPath: 'inset(0% 0% 100% 0% round 10px)', duration: 1 }, 0)
      .fromTo(imagen, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.3 },
        { clipPath: 'inset(0% 0% 0% 0%)', scale: 1.1, duration: 1.4 }, 0.25)
      .from(q('.hero-torneo .etiqueta-seccion'), { autoAlpha: 0, y: 16, duration: 0.7 }, 0.45)
      .from(q('.hero-torneo__bajada'), { autoAlpha: 0, y: 16, duration: 0.8 }, 0.95)
    revelarTitulo(q('.hero-torneo__titulo')[0], { delay: 0.5, stagger: 0.04, duration: 1.1 })

    // Paralaje al hacer scroll: el flyer y el texto se mueven a distinto ritmo.
    const scrub = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
    gsap.to(imagen, { yPercent: -8, ease: 'none', scrollTrigger: scrub })
    gsap.to(texto, { yPercent: -18, autoAlpha: 0.3, ease: 'none', scrollTrigger: { ...scrub } })

    // "Todo el torneo": el título se revela al llegar y los accesos aparecen en cascada.
    const [tituloSeccion] = q('.seccion__titulo')
    revelarTitulo(tituloSeccion, { scrollTrigger: { trigger: tituloSeccion, start: 'top 88%' } })
    gsap.from(q('.seccion > .etiqueta-seccion'), {
      autoAlpha: 0, y: 12, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: tituloSeccion, start: 'top 90%' },
    })
    revelarAlScroll(q('.accesos li'), { y: 36, stagger: 0.09 })
  }, { scope: raiz })

  return (
    <div className="inicio" ref={raiz}>
      <section className="hero-torneo" aria-label={TORNEO.nombre}>
        <div className="hero-torneo__texto">
          <p className="etiqueta-seccion">Torneo de básquet</p>
          <h1 className="hero-torneo__titulo">{TORNEO.nombre}</h1>
          <p className="hero-torneo__bajada">
            Liga de {TORNEO.equiposIniciales} equipos, todos contra todos a una sola rueda.
            Cuatro cuartos de {PARTIDO.minutosPorCuarto} minutos.
          </p>
        </div>
        <div className="hero-torneo__marco">
          <img className="hero-torneo__imagen" src={flyer} alt="Flyer de la Bonanza Cup: una mano sosteniendo una pelota de básquet" />
        </div>
      </section>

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
