import { useMemo, useState } from 'react'
import { FALTAS, PARTIDO } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorVivo, muertosDe } from '../../services/envivo.js'
import { estadisticasDeEventos, faltasDeEquipo, enBonus, etiquetaPeriodo, tecnicasBancoDe } from '../../games/partidoVivo.js'
import Escudo from '../equipos/Escudo.jsx'
import FormularioQuinteto from './FormularioQuinteto.jsx'

const ETIQUETA_EXPULSION = { tecnica: '2 técnicas', antideportiva: '2 antideportivas', combinada: 'técnica + antideportiva' }
const LIMITE_TECNICAS_BANCO = FALTAS.tecnicasBancoParaExpulsarCapitan

/** Texto del motivo por el que un jugador no puede seguir jugando. */
function textoEliminacion(s, enRevision) {
  const cambio = enRevision ? '' : ': hacé el cambio'
  if (s?.motivo === 'descalificado') return `Descalificado${cambio}`
  if (s?.motivo === 'expulsado') return `Expulsado: ${ETIQUETA_EXPULSION[s.claseExpulsion]}${cambio}`
  if (s?.motivo === 'banco') return `Expulsado: técnicas al banco${cambio}`
  return `Eliminado${cambio}`
}

/**
 * Medidor de puntos (●●●○○): se lee de un vistazo cuánto falta para el límite.
 * El punto recién llenado entra con un golpe. `nivel`: '' | 'aviso' | 'limite'.
 */
function Pips({ total, valor, nivel = '' }) {
  const llenos = Math.min(valor, total)
  return (
    <span className={`pips ${nivel ? `pips--${nivel}` : ''}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i === llenos - 1 ? `nuevo-${valor}` : i}
          className={`pip ${i < llenos ? 'pip--lleno' : ''} ${i === llenos - 1 ? 'pip--nuevo' : ''}`} />
      ))}
    </span>
  )
}

const nivelFaltas = (n, aviso, limite) => (n >= limite ? 'limite' : n >= aviso ? 'aviso' : '')

/**
 * Un equipo durante el partido: jugadores en cancha (o todo el plantel en revisión),
 * botones de puntos y faltas, cambios y faltas de equipo.
 * Cada jugador ocupa dos filas compactas para que el equipo entre entero en pantalla.
 */
export default function PanelEquipoVivo({ partido, equipo, lado, periodoRevision }) {
  const { estado, acciones, puedeEditar } = useTorneo()
  const lectura = !puedeEditar // Hincha: ve el panel sin botones
  const [error, setError] = useState('')
  const [saleId, setSaleId] = useState(null) // jugador en cancha al que se le está buscando reemplazo
  const [consulta, setConsulta] = useState(false) // lista de faltas de todo el plantel
  const enRevision = partido.estado === 'en_revision'
  const { vivo } = partido

  const plantel = useMemo(
    () => estado.jugadores.filter((j) => j.equipoId === equipo.id).sort((a, b) => a.camiseta - b.camiseta),
    [estado.jugadores, equipo.id],
  )
  const stats = useMemo(() => estadisticasDeEventos(vivo.eventos), [vivo.eventos])
  const equipoDe = useMemo(() => new Map(estado.jugadores.map((j) => [j.id, j.equipoId])), [estado.jugadores])

  const enCancha = vivo.enCancha[lado]
  const visibles = enRevision ? plantel : plantel.filter((j) => enCancha.includes(j.id))
  const banco = plantel.filter((j) => !enCancha.includes(j.id))

  const tiempoMuertoUsado = muertosDe(vivo)[lado].includes(vivo.cuarto)
  const muertoEnCurso = vivo.tiempoMuertoActivo?.lado === lado

  const periodo = enRevision ? periodoRevision : vivo.cuarto
  const faltasEquipo = faltasDeEquipo(vivo.eventos, equipoDe, equipo.id, periodo)
  const eliminados = new Set([...stats].filter(([, s]) => s.eliminado).map(([id]) => id))

  function ejecutar(accion) {
    const r = accion()
    setError(r.ok ? '' : textoErrorVivo(r.error) + (r.equipo ? ` (${r.equipo})` : ''))
    return r
  }

  const punto = (j, valor) =>
    ejecutar(() => acciones.registrarPunto(partido.id, { jugadorId: j.id, valor, periodo: enRevision ? periodoRevision : undefined }))
  const falta = (j, clase = 'personal') =>
    ejecutar(() => acciones.registrarFalta(partido.id, { jugadorId: j.id, clase, periodo: enRevision ? periodoRevision : undefined }))
  const tecnicaAlBanco = () =>
    ejecutar(() => acciones.registrarTecnicaBanco(partido.id, { equipoId: equipo.id, periodo: enRevision ? periodoRevision : undefined }))
  const tecnicasBanco = tecnicasBancoDe(vivo.eventos, equipo.id)
  const capitan = plantel.find((j) => j.capitan)

  function cambiar(entraId) {
    const r = ejecutar(() => acciones.registrarCambio(partido.id, { saleId, entraId }))
    if (r.ok) setSaleId(null)
  }

  return (
    <section className={`panel panel-vivo ${lectura ? 'panel-vivo--lectura' : ''}`} aria-labelledby={`vivo-${equipo.id}`}
      style={{ '--color-equipo': equipo.color || undefined }}>
      <div className="panel-vivo__cabecera">
        <Escudo equipo={equipo} tamano="chico" />
        <h2 id={`vivo-${equipo.id}`}>{equipo.nombre}</h2>
        {!lectura && (
          <button type="button" className="boton boton--chico panel-vivo__consulta" aria-expanded={consulta}
            aria-label={`Consultar faltas de ${equipo.nombre}`} onClick={() => setConsulta(!consulta)}>
            Consultar faltas
          </button>
        )}
      </div>

      {consulta && !lectura && (
        <div className="consulta-faltas">
          <div className="consulta-faltas__cabecera">
            <h3>Faltas de {equipo.nombre}</h3>
            <button type="button" className="boton boton--chico" onClick={() => setConsulta(false)}>Cerrar</button>
          </div>
          <ul aria-label={`Faltas de ${equipo.nombre}`}>
            {plantel.map((j) => {
              const s = stats.get(j.id)
              const faltas = s?.faltas ?? 0
              const detalle = [
                enCancha.includes(j.id) && !enRevision && 'En cancha',
                s?.porClase.tecnica && `Técnicas: ${s.porClase.tecnica}`,
                s?.porClase.antideportiva && `Antideportivas: ${s.porClase.antideportiva}`,
                s?.eliminado && textoEliminacion(s, true),
              ].filter(Boolean).join(' · ')
              return (
                <li key={j.id} className={s?.eliminado ? 'consulta-faltas__fuera' : ''}>
                  <span className="cifra consulta-faltas__numero">{j.camiseta}</span>
                  <span className="consulta-faltas__nombre">{j.nombre}<small>{detalle}</small></span>
                  <Pips total={FALTAS.maxPorJugador} valor={faltas} nivel={nivelFaltas(faltas, FALTAS.avisoEn, FALTAS.maxPorJugador)} />
                  <strong className="cifra">{faltas}<span className="solo-lectores"> faltas</span></strong>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Medidores del equipo: faltas del cuarto, tiempo muerto y técnicas al banco */}
      <div className="panel-vivo__medidores">
        <p className="panel-vivo__faltas medidor">
          <span className="medidor__titulo">
            Faltas de equipo<span className="solo-lectores"> ({etiquetaPeriodo(periodo)})</span>
          </span>
          <Pips total={FALTAS.faltasDeEquipoParaBonus} valor={faltasEquipo}
            nivel={nivelFaltas(faltasEquipo, FALTAS.faltasDeEquipoParaBonus - 1, FALTAS.faltasDeEquipoParaBonus)} />
          <strong className="cifra medidor__cifra">{faltasEquipo}</strong>
          {enBonus(faltasEquipo) && <span className="insignia insignia--alerta">Bonus: tiros libres al rival</span>}
        </p>
        {lectura ? (
          <div className="panel-vivo__acciones">
            {!enRevision && (
              <span className={`chip-vivo ${muertoEnCurso ? 'chip-vivo--activo' : ''}`}>
                <span className={`chip-vivo__luz ${tiempoMuertoUsado ? '' : 'chip-vivo__luz--disponible'}`} aria-hidden="true" />
                {tiempoMuertoUsado ? 'Tiempo muerto usado' : muertoEnCurso ? 'Tiempo muerto en curso' : 'Tiempo muerto disponible'}
              </span>
            )}
            {tecnicasBanco > 0 && (
              <span className={`chip-vivo tecnica-banco ${tecnicasBanco >= LIMITE_TECNICAS_BANCO ? 'tecnica-banco--limite' : ''}`}>
                Técnicas al banco
                <Pips total={LIMITE_TECNICAS_BANCO} valor={tecnicasBanco} nivel={tecnicasBanco >= LIMITE_TECNICAS_BANCO ? 'limite' : ''} />
                <strong className="cifra">{tecnicasBanco}</strong>
              </span>
            )}
          </div>
        ) : (
        <div className="panel-vivo__acciones">
          {!enRevision && (
            <button type="button" className={`chip-vivo tiempo-muerto-boton ${muertoEnCurso ? 'chip-vivo--activo' : ''}`}
              disabled={Boolean(vivo.tiempoMuertoActivo) || tiempoMuertoUsado}
              onClick={() => ejecutar(() => acciones.pedirTiempoMuerto(partido.id, lado))}>
              <span className={`chip-vivo__luz ${tiempoMuertoUsado ? '' : 'chip-vivo__luz--disponible'}`} aria-hidden="true" />
              {tiempoMuertoUsado
                ? `Tiempo muerto usado (${etiquetaPeriodo(vivo.cuarto)})`
                : muertoEnCurso ? 'Tiempo muerto en curso' : 'Tiempo muerto (30 s)'}
            </button>
          )}
          <button type="button"
            className={`chip-vivo tecnica-banco ${tecnicasBanco >= LIMITE_TECNICAS_BANCO ? 'tecnica-banco--limite' : ''}`}
            aria-label={`Técnica al banco de ${equipo.nombre}, llevan ${tecnicasBanco}`} onClick={tecnicaAlBanco}>
            Técnica al banco
            <Pips total={LIMITE_TECNICAS_BANCO} valor={tecnicasBanco} nivel={tecnicasBanco >= LIMITE_TECNICAS_BANCO ? 'limite' : ''} />
            <strong key={`tb${tecnicasBanco}`} className={`cifra ${tecnicasBanco > 0 ? 'cifra-pop' : ''}`}>{tecnicasBanco}</strong>
          </button>
        </div>
        )}
      </div>

      {/* Se avisa acá porque el capitán puede estar en el banco y no tener fila en la cancha */}
      {tecnicasBanco >= LIMITE_TECNICAS_BANCO && (
        <p className="error" role="status">
          {capitan
            ? `${LIMITE_TECNICAS_BANCO} técnicas al banco: queda expulsado el capitán, ${capitan.camiseta} ${capitan.nombre}.`
            : `${LIMITE_TECNICAS_BANCO} técnicas al banco: hay que expulsar al capitán, pero el equipo no tiene uno cargado.`}
        </p>
      )}

      {enRevision && !lectura && <p className="pendiente">Revisión: podés cargar a cualquier jugador del plantel.</p>}

      <ul className="jugadores-vivo">
        {visibles.map((j) => {
          const s = stats.get(j.id) ?? { puntos: 0, faltas: 0, triples: 0 }
          const eliminado = eliminados.has(j.id)
          return (
            <li key={j.id} className={`jugador-vivo ${eliminado ? 'jugador-vivo--eliminado' : ''}`}>
              <div className="jugador-vivo__cabeza">
                <span className="cifra jugador-vivo__numero camiseta">{j.camiseta}</span>
                <div className="jugador-vivo__datos">
                  {enRevision || lectura ? (
                    <span className="jugador-vivo__nombre" title={j.nombre}>
                      {j.nombre}
                      {j.federado && <span className="insignia insignia--fed" title="Federado">Fed</span>}
                    </span>
                  ) : (
                    <button type="button" className="jugador-vivo__nombre jugador-vivo__nombre--cambio" title="Tocá para cambiarlo"
                      aria-label={`Cambio de ${j.nombre}`} aria-expanded={saleId === j.id}
                      onClick={() => { setSaleId(saleId === j.id ? null : j.id); setError('') }}>
                      <span className="jugador-vivo__nombre-texto">{j.nombre}</span>
                      {j.federado && <span className="insignia insignia--fed" title="Federado">Fed</span>}
                      <span className="jugador-vivo__flechas" aria-hidden="true">⇄</span>
                    </button>
                  )}
                  <span className="jugador-vivo__cifras">
                    <Pips total={FALTAS.maxPorJugador} valor={s.faltas} nivel={nivelFaltas(s.faltas, FALTAS.avisoEn, FALTAS.maxPorJugador)} />
                    <span className="jugador-vivo__faltas-texto"><strong className="cifra">{s.faltas}</strong> faltas</span>
                    {eliminado && <span className="insignia insignia--alerta">{textoEliminacion(stats.get(j.id), enRevision)}</span>}
                  </span>
                </div>
                <span className="jugador-vivo__puntos">
                  <strong key={`p${s.puntos}`} className={`cifra ${s.puntos > 0 ? 'cifra-pop' : ''}`}>{s.puntos}</strong>
                  <span>pts</span>
                </span>
              </div>

              {!lectura && <div className="jugador-vivo__botones">
                {PARTIDO.puntosValidos.map((v) => (
                  <button key={v} type="button" className="boton boton--punto" aria-label={`+${v} ${j.nombre}`}
                    disabled={eliminado && !enRevision} onClick={() => punto(j, v)}>
                    +{v}
                  </button>
                ))}
                <button type="button" className="boton boton--falta" aria-label={`Falta ${j.nombre}`}
                  disabled={eliminado} onClick={() => falta(j)}>
                  Falta
                </button>
                <button type="button" className="boton boton--tecnica" aria-label={`Técnica ${j.nombre}`} title="Técnica"
                  disabled={eliminado} onClick={() => falta(j, 'tecnica')}>
                  Téc.
                </button>
                <button type="button" className="boton boton--antideportiva" aria-label={`Antideportiva ${j.nombre}`}
                  title="Antideportiva" disabled={eliminado} onClick={() => falta(j, 'antideportiva')}>
                  Antid.
                </button>
              </div>}

              {saleId === j.id && !enRevision && (
                <div className="cambio cambio--banco" role="group" aria-label={`Entra por ${j.nombre}`}>
                  <span className="cambio__titulo">Entra por {j.nombre}</span>
                  {banco.length === 0 && <p className="pendiente">No hay nadie en el banco.</p>}
                  <div className="cambio__banco">
                    {banco.map((b) => (
                      <button key={b.id} type="button" className="cambio__jugador" disabled={eliminados.has(b.id)}
                        aria-label={`Entra ${b.nombre}`} onClick={() => cambiar(b.id)}>
                        <strong className="cifra">{b.camiseta}</strong>
                        <span>{b.nombre}{b.federado ? ' (federado)' : ''}{eliminados.has(b.id) ? ' (eliminado)' : ''}</span>
                      </button>
                    ))}
                  </div>
                  <button type="button" className="boton boton--chico" onClick={() => setSaleId(null)}>Cancelar</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {error && <p className="error" role="alert">{error}</p>}

      {!enRevision && !lectura && (
        <details className="partido__planilla">
          <summary>Corregir quinteto en cancha de {equipo.nombre}</summary>
          <FormularioQuinteto equipos={[{ equipo, lado }]} inicial={{ [lado]: enCancha }} eliminados={eliminados}
            etiquetaGuardar="Guardar quinteto"
            onGuardar={(sel) => acciones.definirQuinteto(partido.id, equipo.id, sel[lado])} />
        </details>
      )}
    </section>
  )
}
