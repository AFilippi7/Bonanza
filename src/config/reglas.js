// src/config/reglas.js
// Única fuente de verdad de las reglas de la Bonanza Cup.
// Ningún otro archivo debe tener números "escritos a mano".

export const TORNEO = {
  nombre: 'Bonanza Cup',
  equiposIniciales: 8, // confirmado: el torneo se juega con 8 equipos
  maxEquipos: 8,
  fases: ['liga'], // los playoffs (ver PLAYOFFS) todavía no se juegan: la Mesa solo ve los cruces
  idaYVuelta: false, // confirmado: cada equipo juega una sola vez contra cada rival
}

export const PLANTEL = {
  minJugadores: 5, // mínimo para poder jugar
  maxJugadores: 15, // margen por las dudas (FIBA usa 12)
  maxFederadosPorEquipo: 3,
  maxFederadosEnCancha: 2,
  capitanesPorEquipo: 1,
  camiseta: { min: 0, max: 99, unicaPorEquipo: true },
}

export const PARTIDO = {
  jugadoresEnCancha: 5,
  cuartos: 4,
  minutosPorCuarto: 10, // confirmado
  minutosTiempoExtra: 5,
  reloj: 'corrido', // el reloj solo se detiene con la pausa manual
  puntosValidos: [1, 2, 3], // 1 = tiro libre, 2 = doble, 3 = triple
  estados: ['programado', 'en_juego', 'en_revision', 'finalizado'],
  // Hasta que el partido esté "finalizado" se pueden cargar o corregir
  // puntos y faltas aunque el reloj haya terminado o se haya desincronizado.
  edicionLibreHastaFinalizar: true,
  ajusteManualDeReloj: true,
  // Tiempo muerto: uno por equipo en cada cuarto; lo que no se usa en un cuarto no pasa al siguiente.
  tiempoMuerto: { porCuarto: 1, duracionSegundos: 30 },
}

export const FALTAS = {
  maxPorJugador: 5, // FIBA: eliminado con la 5ª
  avisoEn: 4, // la app avisa con la 4ª
  // Expulsión por acumular faltas de una misma clase: el jugador sale del partido.
  expulsaAlAcumular: { tecnica: 2, antideportiva: 2 },
  // Expulsión combinada: una técnica y una antideportiva también sacan al jugador.
  expulsaAlCombinar: { tecnica: 1, antideportiva: 1 },
  // Regla del torneo: con la 2ª técnica al banco queda expulsado el capitán de ese equipo.
  tecnicasBancoParaExpulsarCapitan: 2,
  faltasDeEquipoParaBonus: 5, // desde la 5ª falta de equipo del cuarto, tiros libres al rival
  reinicioDeEquipoPorCuarto: true, // las faltas de equipo vuelven a 0 en cada cuarto
  tiempoExtraContinuaCuarto4: true, // FIBA: en tiempo extra siguen sumando las faltas de equipo del 4° cuarto
  tipos: {
    personal: { etiqueta: 'Personal', cuentaParaEliminacion: true },
    tecnica: { etiqueta: 'Técnica', cuentaParaEliminacion: true },
    antideportiva: { etiqueta: 'Antideportiva', cuentaParaEliminacion: true },
    descalificante: { etiqueta: 'Descalificante', expulsaDirecto: true },
  },
}

export const TABLA = {
  puntosVictoria: 2,
  puntosDerrota: 1,
  puntosNoPresentacion: 0,
  resultadoNoPresentacion: { ganador: 20, perdedor: 0 }, // criterio FIBA
  // Orden de desempate
  desempate: ['puntos', 'diferenciaDePuntos', 'resultadoDirecto', 'puntosAFavor'],
}

// Eliminación a un solo partido por cruce, con las llaves fijas (como la NBA).
export const PLAYOFFS = {
  clasifican: 8,
  cuartos: [[1, 8], [4, 5], [2, 7], [3, 6]], // puestos de la tabla
  semifinales: [[0, 1], [2, 3]], // ganadores de qué cuartos (índices de la lista de arriba)
}

export const ESTADISTICAS = {
  rankings: ['goleadores', 'triples'],
  maxEnRanking: 8, // cada tabla muestra solo a los mejores 8
  // Rebotes y asistencias quedan fuera a propósito.
}

export const ALMACENAMIENTO = {
  prefijo: 'bonanza:',
  versionEsquema: 1,
  logo: { ladoMaxPx: 128, calidad: 0.8 }, // se reduce antes de guardar para cuidar el límite de localStorage
}
