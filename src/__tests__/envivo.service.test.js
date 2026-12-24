import { describe, it, expect } from 'vitest'
import { estadoVacio, crearEquipo, agregarJugador, eliminarJugador } from '../services/equipos.js'
import { crearPartido, cargarResultado, cargarPlanilla, anularResultado, editarPartido, eliminarPartido } from '../services/partidos.js'
import {
  iniciarPartido, controlarReloj, terminarPeriodo, irARevision, reanudarEnJuego,
  registrarPunto, registrarFalta, registrarCambio, definirQuinteto, confirmarQuintetos, eliminarEvento,
  finalizarPartido, reabrirEnRevision, marcadorEnVivo, textoErrorVivo,
  pedirTiempoMuerto, cerrarTiempoMuerto, segundosTiempoMuerto, siguientePartidoDeLaJornada, registrarTecnicaBanco,
} from '../services/envivo.js'
import { segundosRestantes } from '../games/reloj.js'
import { tecnicasBancoDe, faltasDeEquipo, estadisticasDeEventos } from '../games/partidoVivo.js'
import { calcularTabla } from '../games/posiciones.js'
import { rankingGoleadores, rankingTriples } from '../games/estadisticas.js'

// Dos equipos con 7 jugadores cada uno; el jugador 1 y 2 de cada equipo son federados.
function escenario({ federados = [1, 2] } = {}) {
  let estado = estadoVacio()
  const equipos = ['Halcones', 'Titanes'].map((nombre) => {
    const r = crearEquipo(estado, { nombre })
    estado = r.estado
    return r.equipo
  })
  const plantel = equipos.map((e) =>
    [1, 2, 3, 4, 5, 6, 7].map((n) => {
      const r = agregarJugador(estado, e.id, { camiseta: n, nombre: `${e.nombre} ${n}`, federado: federados.includes(n) })
      estado = r.estado
      return r.jugador
    }),
  )
  const p = crearPartido(estado, { jornada: 1, localId: equipos[0].id, visitaId: equipos[1].id })
  return { estado: p.estado, id: p.partido.id, equipos, h: plantel[0], t: plantel[1] }
}
const ids = (jugadores, desde, hasta) => jugadores.slice(desde, hasta).map((j) => j.id)
// Quinteto válido: jugadores 1 a 5 (con 2 federados)
const quintetos = (h, t) => ({ local: ids(h, 0, 5), visita: ids(t, 0, 5) })

function enJuego(opciones) {
  const e = escenario(opciones)
  const r = iniciarPartido(e.estado, e.id, quintetos(e.h, e.t), 1000)
  return { ...e, estado: r.estado }
}
const partidoDe = (estado, id) => estado.partidos.find((p) => p.id === id)

describe('inicio del partido', () => {
  it('empieza con 5 jugadores por equipo, en el cuarto 1 y con el reloj en pausa', () => {
    const { estado, id } = enJuego()
    const p = partidoDe(estado, id)
    expect(p.estado).toBe('en_juego')
    expect(p.vivo.cuarto).toBe(1)
    expect(p.vivo.reloj).toMatchObject({ base: 600, corriendo: false })
    expect(p.vivo.enCancha.local).toHaveLength(5)
  })

  it('exige exactamente 5 jugadores distintos por equipo', () => {
    const { estado, id, h, t } = escenario()
    for (const local of [ids(h, 0, 4), ids(h, 0, 6), [h[0].id, h[0].id, ...ids(h, 1, 4)]]) {
      expect(iniciarPartido(estado, id, { local, visita: ids(t, 0, 5) }).error).toBe('quinteto_incompleto')
    }
  })

  it('rechaza jugadores del otro equipo', () => {
    const { estado, id, h, t } = escenario()
    const r = iniciarPartido(estado, id, { local: [...ids(h, 0, 4), t[6].id], visita: ids(t, 0, 5) })
    expect(r.error).toBe('jugador_ajeno')
  })

  it('máximo 2 federados en cancha', () => {
    const { estado, id, h, t } = escenario({ federados: [1, 2, 3] })
    const r = iniciarPartido(estado, id, { local: ids(h, 0, 5), visita: ids(t, 0, 5) })
    expect(r).toMatchObject({ ok: false, error: 'federados_en_cancha', equipo: 'Halcones' })
    // con 3 federados en el plantel pero solo 2 en cancha, se puede
    const conDosFederados = (j) => [j[0].id, j[1].id, ...ids(j, 3, 6)]
    const ok = iniciarPartido(estado, id, { local: conDosFederados(h), visita: conDosFederados(t) })
    expect(ok.ok).toBe(true)
  })

  it('un partido que ya empezó no se puede iniciar de nuevo', () => {
    const { estado, id, h, t } = enJuego()
    expect(iniciarPartido(estado, id, quintetos(h, t)).error).toBe('partido_no_programado')
  })
})

describe('reloj y períodos', () => {
  it('inicia, pausa y ajusta el reloj', () => {
    let { estado, id } = enJuego()
    estado = controlarReloj(estado, id, 'iniciar', null, 10000).estado
    expect(segundosRestantes(partidoDe(estado, id).vivo.reloj, 70000)).toBe(540)
    estado = controlarReloj(estado, id, 'pausar', null, 70000).estado
    expect(segundosRestantes(partidoDe(estado, id).vivo.reloj, 999999)).toBe(540)
    estado = controlarReloj(estado, id, 'ajustar', 300, 80000).estado
    expect(segundosRestantes(partidoDe(estado, id).vivo.reloj, 80000)).toBe(300)
  })

  it('valida el tiempo ajustado', () => {
    const { estado, id } = enJuego()
    for (const s of [-1, 601, 1.5, null]) expect(controlarReloj(estado, id, 'ajustar', s).error).toBe('reloj_invalido')
  })

  it('no arranca un reloj que llegó a cero', () => {
    let { estado, id } = enJuego()
    estado = controlarReloj(estado, id, 'ajustar', 0, 0).estado
    expect(controlarReloj(estado, id, 'iniciar', null, 0).error).toBe('periodo_terminado')
  })

  it('terminar un cuarto pasa al siguiente con el reloj en pausa y 10 minutos', () => {
    let { estado, id } = enJuego()
    estado = controlarReloj(estado, id, 'iniciar', null, 0).estado
    const r = terminarPeriodo(estado, id, 5000)
    expect(r.siguiente).toBe('cuarto')
    expect(r.partido.vivo.cuarto).toBe(2)
    expect(r.partido.vivo.reloj).toMatchObject({ base: 600, corriendo: false })
  })

  it('al terminar el 4° con empate se juega tiempo extra de 5 minutos', () => {
    let { estado, id, h, t } = enJuego()
    estado = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 2 }).estado
    estado = registrarPunto(estado, id, { jugadorId: t[0].id, valor: 2 }).estado
    for (let i = 0; i < 3; i++) estado = terminarPeriodo(estado, id).estado
    const r = terminarPeriodo(estado, id)
    expect(r.siguiente).toBe('tiempo_extra')
    expect(r.partido).toMatchObject({ estado: 'en_juego' })
    expect(r.partido.vivo).toMatchObject({ cuarto: 5 })
    expect(r.partido.vivo.reloj.base).toBe(300)
  })

  it('al terminar el 4° sin empate pasa a revisión', () => {
    let { estado, id, h } = enJuego()
    estado = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 3 }).estado
    for (let i = 0; i < 3; i++) estado = terminarPeriodo(estado, id).estado
    const r = terminarPeriodo(estado, id)
    expect(r.siguiente).toBe('revision')
    expect(r.partido.estado).toBe('en_revision')
  })

  it('se puede pasar a revisión en cualquier momento y volver al partido', () => {
    let { estado, id } = enJuego()
    estado = controlarReloj(estado, id, 'iniciar', null, 0).estado
    const rev = irARevision(estado, id, 30000)
    expect(rev.partido.estado).toBe('en_revision')
    expect(rev.partido.vivo.reloj.corriendo).toBe(false)
    const vuelta = reanudarEnJuego(rev.estado, id)
    expect(vuelta.partido).toMatchObject({ estado: 'en_juego' })
    expect(vuelta.partido.vivo.cuarto).toBe(1)
  })
})

describe('puntos y faltas', () => {
  it('registra puntos de 1, 2 y 3 con cuarto y reloj, y actualiza el marcador', () => {
    let { estado, id, h, t } = enJuego()
    estado = controlarReloj(estado, id, 'iniciar', null, 0).estado
    const r1 = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 3 }, 60000)
    expect(r1.evento).toMatchObject({ tipo: 'punto', valor: 3, periodo: 1, reloj: 540 })
    estado = r1.estado
    estado = registrarPunto(estado, id, { jugadorId: h[1].id, valor: 1 }).estado
    estado = registrarPunto(estado, id, { jugadorId: t[0].id, valor: '2' }).estado
    expect(marcadorEnVivo(estado, partidoDe(estado, id))).toEqual({ local: 4, visita: 2 })
  })

  it('solo pueden anotar los que están en cancha', () => {
    const { estado, id, h } = enJuego()
    expect(registrarPunto(estado, id, { jugadorId: h[6].id, valor: 2 }).error).toBe('jugador_no_en_cancha')
    expect(registrarPunto(estado, id, { jugadorId: 'nadie', valor: 2 }).error).toBe('jugador_ajeno')
  })

  it('valida el valor del punto', () => {
    const { estado, id, h } = enJuego()
    for (const valor of [0, 4, 2.5, 'x', null]) {
      expect(registrarPunto(estado, id, { jugadorId: h[0].id, valor }).error).toBe('valor_invalido')
    }
  })

  it('cuarta falta avisa, quinta elimina y ya no puede anotar ni recibir faltas', () => {
    let { estado, id, h } = enJuego()
    for (let i = 0; i < 5; i++) estado = registrarFalta(estado, id, { jugadorId: h[0].id }).estado
    expect(registrarFalta(estado, id, { jugadorId: h[0].id }).error).toBe('jugador_eliminado')
    expect(registrarPunto(estado, id, { jugadorId: h[0].id, valor: 2 }).error).toBe('jugador_eliminado')
  })

  it('la falta descalificante elimina al jugador', () => {
    let { estado, id, h } = enJuego()
    estado = registrarFalta(estado, id, { jugadorId: h[0].id, clase: 'descalificante' }).estado
    expect(registrarPunto(estado, id, { jugadorId: h[0].id, valor: 2 }).error).toBe('jugador_eliminado')
    expect(registrarFalta(estado, id, { jugadorId: h[2].id, clase: 'inventada' }).error).toBe('falta_invalida')
  })

  it('deshacer: borra un punto o una falta, pero no un cambio', () => {
    let { estado, id, h } = enJuego()
    const punto = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 3 })
    expect(eliminarEvento(punto.estado, id, punto.evento.id).partido.vivo.eventos).toHaveLength(0)
    const cambio = registrarCambio(estado, id, { saleId: h[2].id, entraId: h[5].id })
    expect(eliminarEvento(cambio.estado, id, cambio.evento.id).error).toBe('evento_no_borrable')
    expect(eliminarEvento(estado, id, 'nada').error).toBe('evento_inexistente')
  })
})

describe('cambios y quinteto', () => {
  it('un cambio actualiza quién está en cancha', () => {
    const { estado, id, h } = enJuego()
    const r = registrarCambio(estado, id, { saleId: h[4].id, entraId: h[5].id })
    expect(r.ok).toBe(true)
    const cancha = r.partido.vivo.enCancha.local
    expect(cancha).toContain(h[5].id)
    expect(cancha).not.toContain(h[4].id)
    expect(registrarPunto(r.estado, id, { jugadorId: h[5].id, valor: 2 }).ok).toBe(true)
    expect(registrarPunto(r.estado, id, { jugadorId: h[4].id, valor: 2 }).error).toBe('jugador_no_en_cancha')
  })

  it('valida quién sale y quién entra', () => {
    const { estado, id, h, t } = enJuego()
    expect(registrarCambio(estado, id, { saleId: h[5].id, entraId: h[6].id }).error).toBe('jugador_no_en_cancha')
    expect(registrarCambio(estado, id, { saleId: h[4].id, entraId: h[3].id }).error).toBe('jugador_en_cancha')
    expect(registrarCambio(estado, id, { saleId: h[4].id, entraId: t[5].id }).error).toBe('jugador_ajeno')
  })

  it('no puede entrar un jugador eliminado', () => {
    let { estado, id, h } = enJuego()
    for (let i = 0; i < 5; i++) {
      estado = registrarFalta(estado, id, { jugadorId: h[4].id }).estado
    }
    estado = registrarCambio(estado, id, { saleId: h[3].id, entraId: h[5].id }).estado
    // h[4] sigue en cancha (eliminado) y no puede volver a entrar si saliera
    const salida = registrarCambio(estado, id, { saleId: h[4].id, entraId: h[6].id })
    expect(salida.ok).toBe(true)
    expect(registrarCambio(salida.estado, id, { saleId: h[2].id, entraId: h[4].id }).error).toBe('jugador_eliminado')
  })

  it('un cambio no puede dejar más de 2 federados en cancha', () => {
    // federados: 1, 2 y 6 → h[5] es federado. En cancha ya están h[0] y h[1].
    const { estado, id, h } = enJuego({ federados: [1, 2, 6] })
    expect(registrarCambio(estado, id, { saleId: h[4].id, entraId: h[5].id }).error).toBe('federados_en_cancha')
    // si sale un federado, el que entra puede ser federado
    expect(registrarCambio(estado, id, { saleId: h[0].id, entraId: h[5].id }).ok).toBe(true)
  })

  it('definir quinteto corrige la cancha y respeta los federados', () => {
    const { estado, id, h } = enJuego({ federados: [1, 2, 6] })
    const ok = definirQuinteto(estado, id, h[0].equipoId, [h[0].id, h[2].id, h[3].id, h[4].id, h[5].id])
    expect(ok.ok).toBe(true)
    const mal = definirQuinteto(estado, id, h[0].equipoId, [h[0].id, h[1].id, h[5].id, h[3].id, h[4].id])
    expect(mal.error).toBe('federados_en_cancha')
    expect(definirQuinteto(estado, id, h[0].equipoId, ids(h, 0, 4)).error).toBe('quinteto_incompleto')
  })

  it('los mensajes de error se entienden', () => {
    expect(textoErrorVivo('federados_en_cancha')).toContain('2 federados')
    expect(textoErrorVivo('marcador_empatado')).toMatch(/no hay empates/)
  })
})

describe('revisión y cierre', () => {
  function partidoTerminado() {
    let { estado, id, h, t, equipos } = enJuego()
    estado = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 3 }).estado
    estado = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 2 }).estado
    estado = registrarPunto(estado, id, { jugadorId: h[1].id, valor: 1 }).estado
    estado = registrarPunto(estado, id, { jugadorId: t[0].id, valor: 3 }).estado
    estado = registrarFalta(estado, id, { jugadorId: t[1].id }).estado
    estado = irARevision(estado, id).estado
    return { estado, id, h, t, equipos }
  }

  it('en revisión se puede cargar a cualquier jugador, eligiendo el cuarto', () => {
    let { estado, id, h } = partidoTerminado()
    const r = registrarPunto(estado, id, { jugadorId: h[6].id, valor: 2, periodo: 1 })
    expect(r.ok).toBe(true)
    expect(r.evento.periodo).toBe(1)
    expect(registrarPunto(estado, id, { jugadorId: h[6].id, valor: 2, periodo: 3 }).error).toBe('periodo_invalido')
  })

  it('finalizar carga resultado y planilla automáticamente', () => {
    const { estado, id, h, t } = partidoTerminado()
    const r = finalizarPartido(estado, id)
    expect(r.ok).toBe(true)
    expect(r.partido).toMatchObject({ estado: 'finalizado', marcador: { local: 6, visita: 3 }, noPresentado: null })
    expect(r.partido.planilla).toHaveLength(4)
    expect(r.partido.planilla.find((l) => l.jugadorId === h[0].id)).toEqual({ jugadorId: h[0].id, puntos: 5, triples: 1, faltas: 0 })
    expect(r.partido.planilla.find((l) => l.jugadorId === t[1].id)).toEqual({ jugadorId: t[1].id, puntos: 0, triples: 0, faltas: 1 })
  })

  it('el resultado alimenta la tabla, los goleadores y los triples sin cargar nada más', () => {
    const { estado, id, h, t, equipos } = partidoTerminado()
    const fin = finalizarPartido(estado, id).estado

    const tabla = calcularTabla(fin.equipos, fin.partidos)
    expect(tabla[0]).toMatchObject({ equipoId: equipos[0].id, pts: 2, pf: 6, pc: 3 })
    expect(tabla[1]).toMatchObject({ equipoId: equipos[1].id, pts: 1 })

    const goleadores = rankingGoleadores(fin)
    expect(goleadores[0]).toMatchObject({ jugadorId: h[0].id, puntos: 5, posicion: 1 })
    const triples = rankingTriples(fin)
    expect(triples.map((f) => f.jugadorId).sort()).toEqual([h[0].id, t[0].id].sort())
  })

  it('no se puede finalizar sin puntos ni empatado', () => {
    let { estado, id, h, t } = enJuego()
    expect(finalizarPartido(estado, id).error).toBe('partido_no_en_juego') // todavía no está en revisión
    estado = irARevision(estado, id).estado
    expect(finalizarPartido(estado, id).error).toBe('sin_puntos')
    estado = registrarPunto(estado, id, { jugadorId: h[0].id, valor: 2, periodo: 1 }).estado
    estado = registrarPunto(estado, id, { jugadorId: t[0].id, valor: 2, periodo: 1 }).estado
    expect(finalizarPartido(estado, id).error).toBe('empate_en_revision')
  })

  it('se puede reabrir un partido finalizado en vivo, corregir y finalizar de nuevo', () => {
    const { estado, id, h } = partidoTerminado()
    const fin = finalizarPartido(estado, id).estado
    const reabierto = reabrirEnRevision(fin, id)
    expect(reabierto.partido).toMatchObject({ estado: 'en_revision', marcador: null, planilla: null })
    const corregido = registrarPunto(reabierto.estado, id, { jugadorId: h[0].id, valor: 3, periodo: 1 }).estado
    expect(finalizarPartido(corregido, id).partido.marcador).toEqual({ local: 9, visita: 3 })
  })

  it('un partido cargado a mano no se puede reabrir en vivo', () => {
    let { estado, id } = escenario()
    estado = cargarResultado(estado, id, { tipo: 'jugado', local: 50, visita: 40 }).estado
    expect(reabrirEnRevision(estado, id).error).toBe('no_se_puede_reabrir')
  })
})

describe('convivencia con el resto del fixture', () => {
  it('mientras el partido está en curso no se puede cargar resultado, planilla, editar el cruce ni quitarlo', () => {
    const { estado, id, equipos } = enJuego()
    expect(cargarResultado(estado, id, { tipo: 'jugado', local: 1, visita: 0 }).error).toBe('partido_en_curso')
    expect(cargarPlanilla(estado, id, []).error).toBe('partido_en_curso')
    expect(editarPartido(estado, id, { jornada: 2 }).error).toBe('partido_en_curso')
    expect(editarPartido(estado, id, { fecha: '2026-12-20' }).ok).toBe(true)
    expect(eliminarPartido(estado, id).error).toBe('partido_en_curso')
    expect(equipos).toHaveLength(2)
  })

  it('descartar el partido en curso lo devuelve a programado sin datos', () => {
    const { estado, id } = enJuego()
    expect(anularResultado(estado, id).partido).toMatchObject({ estado: 'programado', vivo: null, planilla: null })
  })

  it('corregir a mano un partido jugado en vivo descarta el detalle del vivo', () => {
    const { estado, id, h, t } = (() => {
      let e = enJuego()
      let est = registrarPunto(e.estado, e.id, { jugadorId: e.h[0].id, valor: 3 }).estado
      est = registrarPunto(est, e.id, { jugadorId: e.t[0].id, valor: 2 }).estado
      est = irARevision(est, e.id).estado
      return { ...e, estado: finalizarPartido(est, e.id).estado }
    })()
    const corregido = cargarPlanilla(estado, id, [
      { jugadorId: h[0].id, puntos: 12 }, { jugadorId: t[0].id, puntos: 10 },
    ])
    expect(corregido.partido).toMatchObject({ vivo: null, marcador: { local: 12, visita: 10 } })
  })

  it('un jugador que participó en un partido en vivo no se puede quitar', () => {
    const { estado, h } = enJuego()
    expect(eliminarJugador(estado, h[0].id).error).toBe('jugador_con_estadisticas') // está en el quinteto
    expect(eliminarJugador(estado, h[6].id).ok).toBe(true) // nunca jugó
  })
})

describe('tiempos muertos', () => {
  const RANGO = 30 // segundos

  it('cada equipo tiene uno por cuarto, y no se puede pedir dos veces en el mismo', () => {
    const { estado, id } = enJuego()
    const a = pedirTiempoMuerto(estado, id, 'local', 2000)
    expect(a.ok).toBe(true)
    const cerrado = cerrarTiempoMuerto(a.estado, id)
    expect(pedirTiempoMuerto(cerrado.estado, id, 'local', 5000)).toMatchObject({ ok: false, error: 'tiempo_muerto_usado' })
    // el otro equipo tiene el suyo
    expect(pedirTiempoMuerto(cerrado.estado, id, 'visita', 5000).ok).toBe(true)
  })

  it('no acumulable: lo que no se usa en un cuarto no pasa al siguiente', () => {
    const { estado, id } = enJuego()
    const c1 = cerrarTiempoMuerto(pedirTiempoMuerto(estado, id, 'local', 1000).estado, id).estado
    // cuarto 1 usado; en el cuarto 2 vuelve a tener uno, pero sólo uno
    const t = terminarPeriodo(c1, id, 2000).estado
    expect(partidoDe(t, id).vivo.cuarto).toBe(2)
    const pedido = pedirTiempoMuerto(t, id, 'local', 3000)
    expect(pedido.ok).toBe(true)
    expect(partidoDe(pedido.estado, id).vivo.tiemposMuertos.local).toEqual([1, 2])
  })

  it('pausa el reloj y dura 30 segundos', () => {
    const { estado, id } = enJuego()
    const corriendo = controlarReloj(estado, id, 'iniciar', null, 1000).estado
    const r = pedirTiempoMuerto(corriendo, id, 'local', 11000)
    const vivo = partidoDe(r.estado, id).vivo
    expect(vivo.reloj.corriendo).toBe(false)
    expect(segundosTiempoMuerto(vivo, 11000)).toBe(RANGO)
    expect(segundosTiempoMuerto(vivo, 21000)).toBe(20)
    expect(segundosTiempoMuerto(vivo, 41000)).toBe(0)
  })

  it('mientras dura no se puede reanudar el reloj ni pedir otro', () => {
    const { estado, id } = enJuego()
    const { estado: con } = pedirTiempoMuerto(estado, id, 'local', 1000)
    expect(controlarReloj(con, id, 'iniciar', null, 2000)).toMatchObject({ ok: false, error: 'tiempo_muerto_en_curso' })
    expect(pedirTiempoMuerto(con, id, 'visita', 2000)).toMatchObject({ ok: false, error: 'tiempo_muerto_en_curso' })
    const cerrado = cerrarTiempoMuerto(con, id).estado
    expect(controlarReloj(cerrado, id, 'iniciar', null, 3000).ok).toBe(true)
  })

  it('terminar el cuarto o pasar a revisión corta el tiempo muerto', () => {
    const { estado, id } = enJuego()
    const con = pedirTiempoMuerto(estado, id, 'local', 1000).estado
    expect(partidoDe(terminarPeriodo(con, id, 2000).estado, id).vivo.tiempoMuertoActivo).toBeNull()
    expect(partidoDe(irARevision(con, id, 2000).estado, id).vivo.tiempoMuertoActivo).toBeNull()
  })

  it('cerrar sin uno en curso da error', () => {
    const { estado, id } = enJuego()
    expect(cerrarTiempoMuerto(estado, id)).toMatchObject({ ok: false, error: 'sin_tiempo_muerto' })
  })
})

describe('siguiente partido de la jornada', () => {
  const p = (id, jornada, estado) => ({ id, jornada, estado })

  it('devuelve el siguiente sin jugar de la misma jornada, primero los programados', () => {
    const estado = { partidos: [p('a', 1, 'en_revision'), p('b', 1, 'en_juego'), p('c', 1, 'programado'), p('d', 2, 'programado')] }
    expect(siguientePartidoDeLaJornada(estado, estado.partidos[0]).id).toBe('c')
  })

  it('si no quedan pendientes en la jornada devuelve null (y no mira otras jornadas)', () => {
    const estado = { partidos: [p('a', 1, 'en_revision'), p('b', 1, 'finalizado'), p('d', 2, 'programado')] }
    expect(siguientePartidoDeLaJornada(estado, estado.partidos[0])).toBeNull()
  })
})

describe('técnicas al banco', () => {
  const contar = (estado, id, equipoId) => tecnicasBancoDe(partidoDe(estado, id).vivo.eventos, equipoId)

  it('se cuentan por equipo, sin límite, y no suman faltas de equipo', () => {
    const { estado, id, equipos, h } = enJuego()
    let e = estado
    for (let i = 0; i < 3; i++) e = registrarTecnicaBanco(e, id, { equipoId: equipos[0].id, periodo: undefined }, 2000).estado
    expect(contar(e, id, equipos[0].id)).toBe(3)
    expect(contar(e, id, equipos[1].id)).toBe(0)
    // no es falta de equipo del cuarto
    expect(faltasDeEquipo(partidoDe(e, id).vivo.eventos, new Map(h.map((j) => [j.id, equipos[0].id])), equipos[0].id, 1)).toBe(0)
  })

  it('se puede borrar como cualquier evento que no sea un cambio', () => {
    const { estado, id, equipos } = enJuego()
    const r = registrarTecnicaBanco(estado, id, { equipoId: equipos[1].id }, 2000)
    const borrado = eliminarEvento(r.estado, id, r.evento.id)
    expect(contar(borrado.estado, id, equipos[1].id)).toBe(0)
  })

  it('no acepta un equipo que no juega el partido', () => {
    const { estado, id } = enJuego()
    expect(registrarTecnicaBanco(estado, id, { equipoId: 'otro' })).toMatchObject({ ok: false, error: 'equipo_inexistente' })
  })
})

describe('expulsión por técnicas y antideportivas', () => {
  const falta = (estado, id, jugadorId, clase) => registrarFalta(estado, id, { jugadorId, clase }, 2000).estado
  const stat = (estado, id, jugadorId) => estadisticasDeEventos(partidoDe(estado, id).vivo.eventos).get(jugadorId)

  it('dos técnicas expulsan al jugador', () => {
    const { estado, id, h } = enJuego()
    let e = falta(estado, id, h[0].id, 'tecnica')
    expect(stat(e, id, h[0].id).eliminado).toBe(false)
    e = falta(e, id, h[0].id, 'tecnica')
    expect(stat(e, id, h[0].id)).toMatchObject({ eliminado: true, motivo: 'expulsado', claseExpulsion: 'tecnica' })
    expect(registrarFalta(e, id, { jugadorId: h[0].id, clase: 'personal' }).error).toBe('jugador_eliminado')
  })

  it('dos antideportivas expulsan al jugador', () => {
    const { estado, id, h } = enJuego()
    const e = falta(falta(estado, id, h[1].id, 'antideportiva'), id, h[1].id, 'antideportiva')
    expect(stat(e, id, h[1].id)).toMatchObject({ eliminado: true, motivo: 'expulsado', claseExpulsion: 'antideportiva' })
  })

  it('una técnica y una antideportiva expulsan al jugador', () => {
    const { estado, id, h } = enJuego()
    let e = falta(estado, id, h[2].id, 'tecnica')
    expect(stat(e, id, h[2].id).eliminado).toBe(false)
    e = falta(e, id, h[2].id, 'antideportiva')
    expect(stat(e, id, h[2].id)).toMatchObject({ eliminado: true, motivo: 'expulsado', claseExpulsion: 'combinada' })
    expect(registrarFalta(e, id, { jugadorId: h[2].id, clase: 'personal' }).error).toBe('jugador_eliminado')
  })

  it('el orden no importa: antideportiva y después técnica también expulsa', () => {
    const { estado, id, h } = enJuego()
    const e = falta(falta(estado, id, h[2].id, 'antideportiva'), id, h[2].id, 'tecnica')
    expect(stat(e, id, h[2].id)).toMatchObject({ eliminado: true, claseExpulsion: 'combinada' })
  })

  it('una sola técnica o una sola antideportiva no expulsan', () => {
    const { estado, id, h } = enJuego()
    expect(stat(falta(estado, id, h[2].id, 'tecnica'), id, h[2].id).eliminado).toBe(false)
    expect(stat(falta(estado, id, h[3].id, 'antideportiva'), id, h[3].id).eliminado).toBe(false)
  })

  it('la 5ª falta personal sigue eliminando como antes', () => {
    const { estado, id, h } = enJuego()
    let e = estado
    for (let i = 0; i < 5; i++) e = falta(e, id, h[3].id, 'personal')
    expect(stat(e, id, h[3].id)).toMatchObject({ eliminado: true, motivo: 'faltas' })
  })
})

describe('quinteto en el tiempo muerto', () => {
  it('pedirlo deja el quinteto pendiente, también después de que termina, hasta confirmarlo', () => {
    const { estado, id } = enJuego()
    const pedido = pedirTiempoMuerto(estado, id, 'local', 1000).estado
    const cerrado = cerrarTiempoMuerto(pedido, id).estado
    expect(partidoDe(cerrado, id).vivo.quintetoPendiente).toBe('tiempo_muerto')
    const r = confirmarQuintetos(cerrado, id, partidoDe(cerrado, id).vivo.enCancha)
    expect(partidoDe(r.estado, id).vivo.quintetoPendiente).toBe(false)
  })
})

describe('quinteto al empezar cada cuarto', () => {
  it('al terminar un cuarto queda pendiente elegir los 5 de cada equipo', () => {
    let { estado, id } = enJuego()
    expect(partidoDe(estado, id).vivo.quintetoPendiente).toBe(false)
    estado = terminarPeriodo(estado, id).estado
    expect(partidoDe(estado, id).vivo).toMatchObject({ cuarto: 2, quintetoPendiente: true, reloj: { corriendo: false } })
  })

  it('confirmar el quinteto cambia la cancha y libera el partido', () => {
    let { estado, id, h, t } = enJuego()
    estado = terminarPeriodo(estado, id).estado
    const nuevo = { local: [h[2].id, h[3].id, h[4].id, h[5].id, h[6].id], visita: ids(t, 2, 7) }
    const r = confirmarQuintetos(estado, id, nuevo)
    expect(r.ok).toBe(true)
    expect(partidoDe(r.estado, id).vivo).toMatchObject({ quintetoPendiente: false, enCancha: nuevo })
  })

  it('no deja confirmar un quinteto incompleto ni cuando no hay nada pendiente', () => {
    let { estado, id, h, t } = enJuego()
    expect(confirmarQuintetos(estado, id, quintetos(h, t)).error).toBe('quinteto_no_pendiente')
    estado = terminarPeriodo(estado, id).estado
    const mal = confirmarQuintetos(estado, id, { local: ids(h, 0, 4), visita: ids(t, 0, 5) })
    expect(mal.error).toBe('quinteto_incompleto')
    expect(partidoDe(estado, id).vivo.quintetoPendiente).toBe(true)
  })
})
