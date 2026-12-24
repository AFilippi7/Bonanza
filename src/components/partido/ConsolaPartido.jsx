import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PARTIDO, PLANTEL } from '../../config/reglas.js'
import { useTorneo } from '../../context/TorneoContext.jsx'
import {
  textoErrorVivo, marcadorEnVivo, segundosTiempoMuerto, siguientePartidoDeLaJornada, eliminadosDe,
} from '../../services/envivo.js'
import { etiquetaPeriodo } from '../../games/partidoVivo.js'
import { segundosRestantes } from '../../games/reloj.js'
import { formatearReloj, leerReloj } from '../../utils/formato.js'
import { useAhora } from '../../utils/useAhora.js'
import Escudo from '../equipos/Escudo.jsx'
import FormularioQuinteto from './FormularioQuinteto.jsx'
import PanelEquipoVivo from './PanelEquipoVivo.jsx'
import RegistroEventos from './RegistroEventos.jsx'

/** Pantalla de un partido: armado del quinteto, partido en juego, revisión y resultado. */
export default function ConsolaPartido({ partido }) {
  const { estado, acciones, puedeEditar } = useTorneo()
  const local = estado.equipos.find((e) => e.id === partido.localId)
  const visita = estado.equipos.find((e) => e.id === partido.visitaId)
  if (!local || !visita) return null

  const encabezado = (
    <section className="panel">
      <h1>{local.nombre} vs {visita.nombre}</h1>
      <p className="pendiente">Jornada {partido.jornada}</p>
    </section>
  )

  if (partido.estado === 'programado' && !puedeEditar) {
    return (
      <>
        {encabezado}
        <section className="panel">
          <h2>Todavía no empezó</h2>
          <p>Cuando la Mesa arranque el partido, acá vas a ver el marcador y el reloj en vivo.</p>
          <div className="acciones"><Link className="boton" to="/fixture">Ver las jornadas</Link></div>
        </section>
      </>
    )
  }

  if (partido.estado === 'programado') {
    return (
      <>
        <section className="armado" aria-labelledby="titulo-quinteto">
          <header className="armado__cabeza">
            <p className="armado__etiqueta">Jornada {partido.jornada} · Antes del salto</p>
            <h1 id="titulo-quinteto" className="armado__titulo">Quinteto inicial</h1>
            <p className="armado__bajada">
              {local.nombre} vs {visita.nombre}. Tocá los {PARTIDO.jugadoresEnCancha} que arrancan en cada
              equipo; hasta {PLANTEL.maxFederadosEnCancha} federados en cancha.
            </p>
          </header>
          <FormularioQuinteto equipos={[{ equipo: local, lado: 'local' }, { equipo: visita, lado: 'visita' }]}
            etiquetaGuardar="Empezar partido"
            onGuardar={(sel) => acciones.iniciarPartido(partido.id, sel)} />
        </section>
      </>
    )
  }

  if (partido.estado === 'finalizado') {
    return (
      <>
        {encabezado}
        <section className="panel">
          <h2>Partido finalizado</h2>
          <p className="partido__marcador cifra">
            {local.nombre} {partido.marcador.local} – {partido.marcador.visita} {visita.nombre}
          </p>
          <p>
            El resultado, los puntos por jugador y las faltas ya quedaron cargados: se reflejan en la tabla de
            posiciones y en las estadísticas.
          </p>
          <div className="acciones">
            <Link className="boton boton--primario" to="/posiciones">Ver posiciones</Link>
            <Link className="boton" to="/estadisticas">Ver estadísticas</Link>
            <Link className="boton" to="/fixture">Volver a Jornada</Link>
            {partido.vivo && puedeEditar && (
              <button type="button" className="boton" onClick={() => acciones.reabrirEnRevision(partido.id)}>
                Reabrir para corregir
              </button>
            )}
          </div>
          {!partido.vivo && puedeEditar && <p className="pendiente">Este partido se cargó a mano: se corrige desde la sección Jornada.</p>}
        </section>
      </>
    )
  }

  // key: al pasar a otro partido se reinicia el estado de la pantalla (errores, ajustes, etc.)
  return <Tablero key={partido.id} partido={partido} local={local} visita={visita} />
}

/**
 * Partido en juego o en revisión: todo en una sola pantalla, sin scroll.
 * Local a la izquierda, marcador/reloj/controles/registro al centro, visita a la derecha.
 */
function Tablero({ partido, local, visita }) {
  const { estado, acciones, puedeEditar } = useTorneo()
  const navigate = useNavigate()
  const { vivo } = partido
  const enRevision = partido.estado === 'en_revision'
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [periodoRevision, setPeriodoRevision] = useState(vivo.cuarto)
  const [ajuste, setAjuste] = useState('')

  const muertoActivo = vivo.tiempoMuertoActivo
  const ahora = useAhora(vivo.reloj.corriendo || Boolean(muertoActivo))
  const segundos = segundosRestantes(vivo.reloj, ahora)
  const segundosMuerto = segundosTiempoMuerto(vivo, ahora)
  const marcador = marcadorEnVivo(estado, partido)
  const nombreDe = (lado) => (lado === 'local' ? local.nombre : visita.nombre)
  const porTiempoMuerto = vivo.quintetoPendiente === 'tiempo_muerto'
  const eliminados = eliminadosDe(vivo)
  // Los eliminados no se precargan: hay que elegir quién entra en su lugar.
  const quintetoActual = {
    local: vivo.enCancha.local.filter((id) => !eliminados.has(id)),
    visita: vivo.enCancha.visita.filter((id) => !eliminados.has(id)),
  }

  // Al llegar a cero el reloj se pausa solo.
  useEffect(() => {
    if (puedeEditar && !enRevision && vivo.reloj.corriendo && segundos === 0) {
      acciones.controlarReloj(partido.id, 'pausar')
      setMensaje(`Terminó el tiempo del ${etiquetaPeriodo(vivo.cuarto).toLowerCase()}.`)
    }
  }, [segundos, vivo.reloj.corriendo, enRevision, vivo.cuarto, partido.id, acciones, puedeEditar])

  // Al terminar los 30 segundos el tiempo muerto se cierra solo; el reloj queda en pausa hasta iniciarlo.
  useEffect(() => {
    if (puedeEditar && !enRevision && muertoActivo && segundosMuerto === 0) {
      acciones.cerrarTiempoMuerto(partido.id)
      setMensaje(porTiempoMuerto
        ? 'Terminó el tiempo muerto. Confirmá el quinteto para seguir.'
        : 'Terminó el tiempo muerto. Para seguir, iniciá el reloj.')
    }
  }, [segundosMuerto, muertoActivo, enRevision, porTiempoMuerto, partido.id, acciones, puedeEditar])

  function ejecutar(accion, alOk) {
    const r = accion()
    setError(r.ok ? '' : textoErrorVivo(r.error))
    if (r.ok && alOk) alOk(r)
    return r
  }

  function terminar() {
    ejecutar(() => acciones.terminarPeriodo(partido.id), (r) => {
      if (r.siguiente === 'cuarto') setMensaje(`Empieza el ${etiquetaPeriodo(r.partido.vivo.cuarto).toLowerCase()}. El reloj está en pausa.`)
      else if (r.siguiente === 'tiempo_extra') setMensaje('Empate: se juega tiempo extra. El reloj está en pausa.')
      else setMensaje('Terminó el partido. Revisá los puntos y finalizá para cargar el resultado.')
    })
  }

  function aplicarAjuste(evento) {
    evento.preventDefault()
    const s = leerReloj(ajuste)
    if (s === null) {
      setError('Escribí el tiempo como mm:ss, por ejemplo 07:30.')
      return
    }
    ejecutar(() => acciones.controlarReloj(partido.id, 'ajustar', s), () => setAjuste(''))
  }

  const ultimo = vivo.cuarto >= PARTIDO.cuartos

  return (
    <div className={`consola-vivo ${puedeEditar ? '' : 'consola-vivo--espectador'}`}>
      <div className="consola-vivo__equipo consola-vivo__equipo--local">
        <PanelEquipoVivo partido={partido} equipo={local} lado="local" periodoRevision={periodoRevision} />
      </div>

      <div className="consola-vivo__centro">
        <section className="panel tablero tablero--fijo" aria-label="Marcador y reloj">
          <h1 className="tablero__titulo">
            {local.nombre} vs {visita.nombre} <span className="pendiente">· Jornada {partido.jornada}</span>
          </h1>
          <div className={`tablero__equipo ${marcador.local > marcador.visita ? 'tablero__equipo--gana' : ''}`}
            style={{ '--color-equipo': local.color || undefined }}>
            {!puedeEditar && <Escudo equipo={local} tamano="grande" />}
            <span className="tablero__nombre">{local.nombre}</span>
            <span key={`l${marcador.local}`} className={`tablero__puntos cifra ${marcador.local > 0 ? 'marca-pop' : ''}`} aria-label={`Puntos de ${local.nombre}`}>{marcador.local}</span>
          </div>
          <div className="tablero__centro">
            {/* Cuartos jugados / actual, como en un tablero de estadio */}
            <ol className="tablero__cuartos" aria-hidden="true">
              {Array.from({ length: PARTIDO.cuartos }, (_, i) => i + 1).map((n) => (
                <li key={n} className={n < vivo.cuarto ? 'hecho' : n === vivo.cuarto ? 'actual' : ''}>{n}</li>
              ))}
              {vivo.cuarto > PARTIDO.cuartos && <li className="actual">TE</li>}
            </ol>
            <span className="tablero__periodo">{etiquetaPeriodo(vivo.cuarto)}</span>
            <span className={`tablero__reloj cifra ${vivo.reloj.corriendo ? 'tablero__reloj--corre' : ''}`}
              aria-label="Tiempo restante">
              {formatearReloj(segundos)}
            </span>
            <span className={`etiqueta ${!enRevision && vivo.reloj.corriendo ? 'etiqueta--en-juego' : ''}`}>{enRevision ? 'En revisión' : vivo.reloj.corriendo ? 'En juego' : 'Reloj en pausa'}</span>
            {puedeEditar && !enRevision && !muertoActivo && !vivo.quintetoPendiente && (vivo.reloj.corriendo ? (
              <button type="button" className="boton boton--chico" onClick={() => ejecutar(() => acciones.controlarReloj(partido.id, 'pausar'))}>
                Pausar reloj
              </button>
            ) : (
              <button type="button" className="boton boton--chico boton--primario"
                onClick={() => ejecutar(() => acciones.controlarReloj(partido.id, 'iniciar'), () => setMensaje(''))}>
                Iniciar reloj
              </button>
            ))}
          </div>
          <div className={`tablero__equipo tablero__equipo--visita ${marcador.visita > marcador.local ? 'tablero__equipo--gana' : ''}`}
            style={{ '--color-equipo': visita.color || undefined }}>
            {!puedeEditar && <Escudo equipo={visita} tamano="grande" />}
            <span className="tablero__nombre">{visita.nombre}</span>
            <span key={`v${marcador.visita}`} className={`tablero__puntos cifra ${marcador.visita > 0 ? 'marca-pop' : ''}`} aria-label={`Puntos de ${visita.nombre}`}>{marcador.visita}</span>
          </div>
        </section>

        {muertoActivo && (
          <div className={`tiempo-muerto ${segundosMuerto <= 10 ? 'tiempo-muerto--final' : ''}`} role="status" aria-label={`Tiempo muerto de ${nombreDe(muertoActivo.lado)}`}>
            <span>Tiempo muerto</span>
            <strong className="tiempo-muerto__reloj cifra">{segundosMuerto} s</strong>
            {puedeEditar && (
              <button type="button" className="boton boton--chico"
                onClick={() => ejecutar(() => acciones.cerrarTiempoMuerto(partido.id))}>
                Terminar
              </button>
            )}
          </div>
        )}
        {puedeEditar && !enRevision && vivo.quintetoPendiente ? (
          <section className="armado armado--cuarto" aria-labelledby="titulo-cuarto">
            <header className="armado__cabeza">
              <p className="armado__etiqueta">
                {etiquetaPeriodo(vivo.cuarto)} · {porTiempoMuerto ? 'Tiempo muerto' : 'Antes del salto'}
              </p>
              <h2 id="titulo-cuarto" className="armado__titulo">
                {porTiempoMuerto ? '¿Hubo cambios?' : `Quinteto del ${etiquetaPeriodo(vivo.cuarto).toLowerCase()}`}
              </h2>
              <p className="armado__bajada">
                Confirmá los {PARTIDO.jugadoresEnCancha} {porTiempoMuerto ? 'que vuelven a la cancha' : 'que arrancan'} en
                cada equipo. El reloj queda en pausa hasta entonces.
              </p>
            </header>
            <FormularioQuinteto equipos={[{ equipo: local, lado: 'local' }, { equipo: visita, lado: 'visita' }]}
              key={JSON.stringify(vivo.enCancha)}
              inicial={quintetoActual}
              eliminados={eliminados}
              etiquetaGuardar={porTiempoMuerto ? 'Confirmar quinteto' : `Empezar ${etiquetaPeriodo(vivo.cuarto).toLowerCase()}`}
              onGuardar={(sel) => ejecutar(() => acciones.confirmarQuintetos(partido.id, sel), () => setMensaje(''))} />
          </section>
        ) : !puedeEditar ? (
          enRevision && (
            <p className="estado" role="status">
              Terminó el tiempo de juego: la Mesa está revisando los puntos antes de cerrar el resultado.
            </p>
          )
        ) : !enRevision ? (
          <section className="panel controles-vivo" aria-label="Controles del partido">
            <div className="acciones">
              <button type="button" className="boton boton--chico" onClick={terminar}>
                {ultimo ? 'Terminar partido' : 'Terminar cuarto'}
              </button>
              <button type="button" className="boton boton--chico" onClick={() => ejecutar(() => acciones.irARevision(partido.id))}>
                Pasar a revisión
              </button>
            </div>
            <form className="fila-nueva ajuste-reloj" onSubmit={aplicarAjuste}>
              <label className="campo campo--numero">
                <span>Ajustar reloj (mm:ss)</span>
                <input className="entrada entrada--reloj" value={ajuste} placeholder="07:30" onChange={(e) => setAjuste(e.target.value)} />
              </label>
              <button type="submit" className="boton boton--chico">Aplicar</button>
            </form>
          </section>
        ) : (
          <section className="panel controles-vivo" aria-label="Revisión del partido">
            <h2>Revisión</h2>
            <p>
              Cargá puntos o faltas que se escaparon (a cualquier jugador del plantel) o borrá los errores en el
              registro. Cuando esté todo bien, finalizá.
            </p>
            <label className="campo campo--corto-texto">
              <span>Cuarto al que corresponden los puntos y faltas que cargues</span>
              <select className="entrada" value={periodoRevision} onChange={(e) => setPeriodoRevision(Number(e.target.value))}>
                {Array.from({ length: vivo.cuarto }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>{etiquetaPeriodo(p)}</option>
                ))}
              </select>
            </label>
            <div className="acciones">
              <button type="button" className="boton boton--primario boton--grande"
                onClick={() => ejecutar(() => acciones.finalizarPartido(partido.id), () => {
                // Al cerrar un partido se pasa al siguiente de la misma fecha; si no queda ninguno, al fixture.
                const siguiente = siguientePartidoDeLaJornada(estado, partido)
                navigate(siguiente ? `/partido/${siguiente.id}` : '/fixture')
              })}>
                Finalizar partido y cargar resultado
              </button>
              <button type="button" className="boton" onClick={() => ejecutar(() => acciones.reanudarEnJuego(partido.id), () => setMensaje(''))}>
                Volver al partido
              </button>
            </div>
          </section>
        )}

        {mensaje && <p className="estado" role="status">{mensaje}</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </div>

      <div className="consola-vivo__registro">
        <RegistroEventos partido={partido} />
        {puedeEditar && <button type="button" className="boton boton--chico consola-vivo__descartar"
          onClick={() => {
            if (window.confirm('¿Descartar el partido? Se pierde todo lo cargado y vuelve a quedar programado.')) {
              acciones.anularResultado(partido.id)
            }
          }}>
          Descartar partido
        </button>}
      </div>

      <div className="consola-vivo__equipo consola-vivo__equipo--visita">
        <PanelEquipoVivo partido={partido} equipo={visita} lado="visita" periodoRevision={periodoRevision} />
      </div>
    </div>
  )
}
