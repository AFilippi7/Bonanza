import { describe, it, expect } from 'vitest'
import { estadoVacio, crearEquipo, eliminarEquipo } from '../services/equipos.js'
import {
  crearPartido, editarPartido, eliminarPartido, cargarResultado, anularResultado,
  resumenFixture, jornadasAgrupadas, textoErrorPartido,
} from '../services/partidos.js'

// Estado con N equipos: A, B, C...
function conEquipos(cantidad) {
  let estado = estadoVacio()
  const ids = []
  for (let i = 0; i < cantidad; i++) {
    const r = crearEquipo(estado, { nombre: `Equipo ${String.fromCharCode(65 + i)}` })
    estado = r.estado
    ids.push(r.equipo.id)
  }
  return { estado, ids }
}
const cruce = (jornada, localId, visitaId, extra = {}) => ({ jornada, localId, visitaId, ...extra })

describe('cruces del fixture', () => {
  it('crea un partido programado de la fase liga', () => {
    const { estado, ids } = conEquipos(3)
    const r = crearPartido(estado, cruce('1', ids[0], ids[1], { fecha: '2026-12-12', hora: '21:30' }))
    expect(r.ok).toBe(true)
    expect(r.partido).toMatchObject({
      fase: 'liga', jornada: 1, estado: 'programado', marcador: null, fecha: '2026-12-12', hora: '21:30',
    })
  })

  it('rechaza equipos inexistentes, repetidos y jornada inválida', () => {
    const { estado, ids } = conEquipos(3)
    expect(crearPartido(estado, cruce(1, ids[0], 'nada')).error).toBe('equipo_inexistente')
    expect(crearPartido(estado, cruce(1, ids[0], ids[0])).error).toBe('mismo_equipo')
    for (const j of ['', 0, -2, 1.5, 'x', null]) {
      expect(crearPartido(estado, cruce(j, ids[0], ids[1])).error).toBe('jornada_invalida')
    }
  })

  it('cada par de equipos se enfrenta una sola vez (ida sola), sin importar quién es local', () => {
    const { estado, ids } = conEquipos(3)
    const primero = crearPartido(estado, cruce(1, ids[0], ids[1])).estado
    expect(crearPartido(primero, cruce(2, ids[0], ids[1])).error).toBe('cruce_repetido')
    expect(crearPartido(primero, cruce(2, ids[1], ids[0])).error).toBe('cruce_repetido')
  })

  it('un equipo no puede jugar dos veces en la misma jornada', () => {
    const { estado, ids } = conEquipos(4)
    const primero = crearPartido(estado, cruce(1, ids[0], ids[1])).estado
    expect(crearPartido(primero, cruce(1, ids[0], ids[2])).error).toBe('equipo_ocupado')
    expect(crearPartido(primero, cruce(1, ids[2], ids[3])).ok).toBe(true)
  })

  it('valida fecha y hora, que son opcionales', () => {
    const { estado, ids } = conEquipos(2)
    expect(crearPartido(estado, cruce(1, ids[0], ids[1], { fecha: '2026-02-31' })).error).toBe('fecha_invalida')
    expect(crearPartido(estado, cruce(1, ids[0], ids[1], { fecha: 'mañana' })).error).toBe('fecha_invalida')
    expect(crearPartido(estado, cruce(1, ids[0], ids[1], { hora: '25:00' })).error).toBe('hora_invalida')
    expect(crearPartido(estado, cruce(1, ids[0], ids[1])).ok).toBe(true)
  })

  it('edita un partido programado y permite quedarse con su propio cruce', () => {
    const { estado, ids } = conEquipos(3)
    const creado = crearPartido(estado, cruce(1, ids[0], ids[1]))
    const r = editarPartido(creado.estado, creado.partido.id, { jornada: 2, visitaId: ids[2], fecha: '2026-12-20' })
    expect(r.ok).toBe(true)
    expect(r.partido).toMatchObject({ jornada: 2, visitaId: ids[2], fecha: '2026-12-20' })
    expect(editarPartido(creado.estado, creado.partido.id, { hora: '20:00' }).ok).toBe(true)
  })

  it('no deja cambiar el cruce de un partido finalizado, pero sí la fecha', () => {
    const { estado, ids } = conEquipos(3)
    const creado = crearPartido(estado, cruce(1, ids[0], ids[1]))
    const fin = cargarResultado(creado.estado, creado.partido.id, { tipo: 'jugado', local: 50, visita: 40 }).estado
    expect(editarPartido(fin, creado.partido.id, { visitaId: ids[2] }).error).toBe('partido_finalizado')
    expect(editarPartido(fin, creado.partido.id, { fecha: '2026-12-13' }).ok).toBe(true)
  })

  it('no se puede quitar un partido con resultado', () => {
    const { estado, ids } = conEquipos(2)
    const creado = crearPartido(estado, cruce(1, ids[0], ids[1]))
    expect(eliminarPartido(creado.estado, creado.partido.id).estado.partidos).toHaveLength(0)
    const fin = cargarResultado(creado.estado, creado.partido.id, { tipo: 'jugado', local: 1, visita: 0 }).estado
    expect(eliminarPartido(fin, creado.partido.id).error).toBe('partido_finalizado')
  })

  it('un equipo con partidos en el fixture no se puede eliminar', () => {
    const { estado, ids } = conEquipos(2)
    const conPartido = crearPartido(estado, cruce(1, ids[0], ids[1])).estado
    expect(eliminarEquipo(conPartido, ids[0]).error).toBe('equipo_con_partidos')
    expect(eliminarEquipo(estado, ids[0]).ok).toBe(true)
  })
})

describe('resultados', () => {
  function partidoListo() {
    const { estado, ids } = conEquipos(2)
    const r = crearPartido(estado, cruce(1, ids[0], ids[1]))
    return { estado: r.estado, id: r.partido.id }
  }

  it('carga un resultado jugado y lo deja finalizado', () => {
    const { estado, id } = partidoListo()
    const r = cargarResultado(estado, id, { tipo: 'jugado', local: '48', visita: '52' })
    expect(r.ok).toBe(true)
    expect(r.partido).toMatchObject({ estado: 'finalizado', marcador: { local: 48, visita: 52 }, noPresentado: null })
  })

  it('rechaza marcadores inválidos y empates', () => {
    const { estado, id } = partidoListo()
    for (const [local, visita] of [['', '40'], ['40', ''], [-1, 30], [1.5, 2], ['a', 3]]) {
      expect(cargarResultado(estado, id, { tipo: 'jugado', local, visita }).error).toBe('marcador_invalido')
    }
    expect(cargarResultado(estado, id, { tipo: 'jugado', local: 50, visita: 50 }).error).toBe('marcador_empatado')
    expect(cargarResultado(estado, id, { tipo: 'jugado', local: 0, visita: 1 }).ok).toBe(true)
  })

  it('no presentación: 20-0 para el rival', () => {
    const { estado, id } = partidoListo()
    const local = cargarResultado(estado, id, { tipo: 'no_presentado_local' })
    expect(local.partido).toMatchObject({ marcador: { local: 0, visita: 20 }, noPresentado: 'local' })
    const visita = cargarResultado(estado, id, { tipo: 'no_presentado_visita' })
    expect(visita.partido).toMatchObject({ marcador: { local: 20, visita: 0 }, noPresentado: 'visita' })
  })

  it('permite corregir un resultado ya cargado', () => {
    const { estado, id } = partidoListo()
    const uno = cargarResultado(estado, id, { tipo: 'jugado', local: 40, visita: 30 }).estado
    const dos = cargarResultado(uno, id, { tipo: 'jugado', local: 30, visita: 40 })
    expect(dos.partido.marcador).toEqual({ local: 30, visita: 40 })
  })

  it('anular el resultado devuelve el partido a programado', () => {
    const { estado, id } = partidoListo()
    const fin = cargarResultado(estado, id, { tipo: 'no_presentado_local' }).estado
    const r = anularResultado(fin, id)
    expect(r.partido).toMatchObject({ estado: 'programado', marcador: null, noPresentado: null })
  })

  it('ids inexistentes', () => {
    const { estado } = partidoListo()
    expect(cargarResultado(estado, 'nada', { tipo: 'jugado', local: 1, visita: 0 }).error).toBe('partido_inexistente')
    expect(anularResultado(estado, 'nada').error).toBe('partido_inexistente')
    expect(textoErrorPartido('marcador_empatado')).toMatch(/no hay empates/)
  })
})

describe('consultas del fixture', () => {
  it('con 7 equipos esperan 21 cruces (ida sola) y se cuentan los que faltan', () => {
    const { estado, ids } = conEquipos(7)
    expect(resumenFixture(estado)).toMatchObject({ esperados: 21, cargados: 0, faltan: 21 })
    const uno = crearPartido(estado, cruce(1, ids[0], ids[1])).estado
    expect(resumenFixture(uno)).toMatchObject({ cargados: 1, faltan: 20, conResultado: 0 })
  })

  it('con 8 equipos esperan 28 cruces', () => {
    expect(resumenFixture(conEquipos(8).estado).esperados).toBe(28)
  })

  it('agrupa por jornada, ordena por fecha y hora, e indica quién descansa', () => {
    const { estado, ids } = conEquipos(5)
    let e = estado
    e = crearPartido(e, cruce(2, ids[0], ids[2])).estado
    e = crearPartido(e, cruce(1, ids[0], ids[1], { fecha: '2026-12-12', hora: '22:00' })).estado
    e = crearPartido(e, cruce(1, ids[2], ids[3], { fecha: '2026-12-12', hora: '20:00' })).estado

    const jornadas = jornadasAgrupadas(e)
    expect(jornadas.map((j) => j.numero)).toEqual([1, 2])
    expect(jornadas[0].partidos.map((p) => p.hora)).toEqual(['20:00', '22:00'])
    expect(jornadas[0].descansan.map((x) => x.nombre)).toEqual(['Equipo E'])
    expect(jornadas[1].descansan).toHaveLength(3)
  })
})
