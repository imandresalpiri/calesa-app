// La API de servidor del área `final` de `cotizaciones` (4.15-4): la llena su paso. Sale por el `index.ts` de la raíz.
//
// Quién ve «Marcar final» y por qué está apagado: las reglas puras que la página de `src/app` une para el «⋯» de cada fila del listado. El diálogo y su botón salen por
// `pantallas/final-cotizacion.ts` (la guardada) y `pantallas/final-listado.ts` (el listado).
export { puedeMarcarLaFinal, puedeQuitarLaFinal } from '../../entities/final/acceso'

// Los efectos de la final, leídos en el servidor: la action de `src/app` les pone el nombre del lead y del vehículo.
export { leerEfectosDeLaFinal } from './composicion'
export type { EfectosConNombres, EfectosDeLaFinal } from '../../entities/final/efectos'
