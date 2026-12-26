import escudoProdas from '../assets/escudo-prodas.webp'

// El de Prodas llegó después de la carga de equipos: viene con la app. Si la Mesa sube uno, gana el subido.
export const logoDe = (equipo) => equipo.logo || (/prodas/i.test(equipo.nombre) ? escudoProdas : null)
