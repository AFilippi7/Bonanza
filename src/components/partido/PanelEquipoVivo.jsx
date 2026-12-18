import { useMemo, useState } from 'react'
import { FALTAS, PARTIDO } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import { textoErrorVivo, muertosDe } from '../../services/envivo.js'
import { estadisticasDeEventos, faltasDeEquipo, enBonus, etiquetaPeriodo, tecnicasBancoDe } from '../../games/partidoVivo.js'
import Escudo from '../equipos/Escudo.jsx'
import FormularioQuinteto from './FormularioQuinteto.jsx'

const ETIQUETA_EXPULSION = { tecnica: 'técnicas', antideportiva: 'antideportivas' }

/** Texto del motivo por el que un jugador no puede seguir jugando. */
function textoEliminacion(s, enRevision) {
  const cambio = enRevision ? '' : ': hacé el cambio'
  if (s?.motivo === 'descalificado') return `Descalificado${cambio}`
  if (s?.motivo === 'expulsado') return `Expulsado: 2 ${ETIQUETA_EXPULSION[s.claseExpulsion]}${cambio}`
  return `Eliminado${cambio}`
}

/**
 * Un equipo durante el partido: jugadores en cancha (o todo el plantel en revisión),
 * botones de puntos y faltas, cambios y faltas de equipo.
 * Cada jugador ocupa dos filas compactas para que el equipo entre entero en pantalla.
 */
export default function PanelEquipoVivo({ partido, equipo, lado, periodoRevision }) {
  const { estado, acciones } = useTorneo()
  const [error, setError] = useState('')
  const [claseFalta, setClaseFalta] = useState('personal')
  const [cambio, setCambio] = useState(null) // { saleId, entraId }
  const enRevision = partido.estado === 'en_revision'
  const { vivo } = partido

  const plantel = useMemo(
    () => estado.jugadores.filter((j) => j.equipoId === equipo.id).sort((a, b) => a.camiseta - b.camiseta),
    [estado.jugadores, equipo.id],
  )
  const stats = useMemo(() => estadisticasDeEventos(vivo.eventos), [vivo.eventos])
  const equipoDe = useMemo(() => new Map(estado.jugadores.map((j) => [j.id, j.equipoId])), [estado.jugadores])

  const enCancha = vivo.enCancha[lado]
  const visibles = enRevision ? plantel : enCancha.map((id) => plantel.find((j) => j.id === id)).filter(Boolean)
  const banco = plantel.filter((j) => !enCancha.includes(j.id))

  const tiempoMuertoUsado = muertosDe(vivo)[lado].includes(vivo.cuarto)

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
  const falta = (j, clase = claseFalta) =>
    ejecutar(() => acciones.registrarFalta(partido.id, { jugadorId: j.id, clase, periodo: enRevision ? periodoRevision : undefined }))
  const tecnicaAlBanco = () =>
    ejecutar(() => acciones.registrarTecnicaBanco(partido.id, { equipoId: equipo.id, periodo: enRevision ? periodoRevision : undefined }))
  const tecnicasBanco = tecnicasBancoDe(vivo.eventos, equipo.id)

  function confirmarCambio() {
    const r = ejecutar(() => acciones.registrarCambio(partido.id, cambio))
    if (r.ok) setCambio(null)
  }

  return (
    <section className="panel panel-vivo" aria-labelledby={`vivo-${equipo.id}`}>
      <div className="panel-vivo__cabecera">
        <Escudo equipo={equipo} tamano="chico" />
        <h2 id={`vivo-${equipo.id}`}>{equipo.nombre}</h2>
      </div>

      <div className="panel-vivo__info">
        <p className="panel-vivo__faltas">
          Faltas de equipo ({etiquetaPeriodo(periodo)}): <strong className="cifra">{faltasEquipo}</strong>
          {enBonus(faltasEquipo) && <span className="insignia insignia--alerta">Bonus: tiros libres al rival</span>}
        </p>
        <label className="campo panel-vivo__tipo-falta">
          <span className="solo-lectores">Tipo de falta</span>
          <select className="entrada" aria-label={`Tipo de falta de ${equipo.nombre}`} value={claseFalta}
            onChange={(e) => setClaseFalta(e.target.value)}>
            {Object.entries(FALTAS.tipos).map(([clave, tipo]) => <option key={clave} value={clave}>{tipo.etiqueta}</option>)}
          </select>
        </label>
      </div>

      <div className="panel-vivo__acciones">
        {!enRevision && (
          <button type="button" className="boton boton--chico tiempo-muerto-boton"
            disabled={Boolean(vivo.tiempoMuertoActivo) || tiempoMuertoUsado}
            onClick={() => ejecutar(() => acciones.pedirTiempoMuerto(partido.id, lado))}>
            {tiempoMuertoUsado
              ? `Tiempo muerto usado (${etiquetaPeriodo(vivo.cuarto)})`
              : vivo.tiempoMuertoActivo?.lado === lado ? 'Tiempo muerto en curso' : 'Tiempo muerto (30 s)'}
          </button>
        )}
        <button type="button" className={`boton tecnica-banco ${tecnicasBanco >= 2 ? 'tecnica-banco--limite' : ''}`}
          aria-label={`Técnica al banco de ${equipo.nombre}, llevan ${tecnicasBanco}`} onClick={tecnicaAlBanco}>
          Técnica al banco <strong key={`tb${tecnicasBanco}`} className={`cifra ${tecnicasBanco > 0 ? 'cifra-pop' : ''}`}>{tecnicasBanco}</strong> <span className="tecnica-banco__de">de 2</span>
        </button>
      </div>

      {enRevision && <p className="pendiente">Revisión: podés cargar a cualquier jugador del plantel.</p>}

      <ul className="jugadores-vivo">
        {visibles.map((j) => {
          const s = stats.get(j.id) ?? { puntos: 0, faltas: 0, triples: 0 }
          const eliminado = eliminados.has(j.id)
          return (
            <li key={j.id} className={`jugador-vivo ${eliminado ? 'jugador-vivo--eliminado' : ''}`}>
              <div className="jugador-vivo__cabeza">
                <span className="cifra jugador-vivo__numero">{j.camiseta}</span>
                <div className="jugador-vivo__datos">
                  <span className="jugador-vivo__nombre" title={j.nombre}>{j.nombre}</span>
                  <span className="jugador-vivo__cifras">
                    <span><strong key={`p${s.puntos}`} className={`cifra ${s.puntos > 0 ? 'cifra-pop' : ''}`}>{s.puntos}</strong> pts</span>
                    <span><strong key={`f${s.faltas}`} className={`cifra ${s.faltas > 0 ? 'cifra-pop cifra-pop--falta' : ''}`}>{s.faltas}</strong> faltas</span>
                    {j.federado && <span className="insignia">Federado</span>}
                    {eliminado && <span className="insignia insignia--alerta">{textoEliminacion(stats.get(j.id), enRevision)}</span>}
                  </span>
                </div>
                {!enRevision && (
                  <button type="button" className="boton boton--chico jugador-vivo__cambio" aria-label={`Cambio de ${j.nombre}`}
                    onClick={() => { setCambio({ saleId: j.id, entraId: '' }); setError('') }}>
                    Cambio
                  </button>
                )}
              </div>

              <div className="jugador-vivo__botones">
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
              </div>

              {cambio?.saleId === j.id && (
                <div className="cambio">
                  <label className="campo">
                    <span>Entra por {j.nombre}</span>
                    <select className="entrada" aria-label={`Entra por ${j.nombre}`} value={cambio.entraId}
                      onChange={(e) => setCambio({ ...cambio, entraId: e.target.value })}>
                      <option value="">Elegí al que entra</option>
                      {banco.map((b) => (
                        <option key={b.id} value={b.id} disabled={eliminados.has(b.id)}>
                          {b.camiseta} {b.nombre}{b.federado ? ' (federado)' : ''}{eliminados.has(b.id) ? ' (eliminado)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="button" className="boton boton--primario boton--chico" onClick={confirmarCambio}>Confirmar cambio</button>
                  <button type="button" className="boton boton--chico" onClick={() => setCambio(null)}>Cancelar</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {error && <p className="error" role="alert">{error}</p>}

      {!enRevision && (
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
