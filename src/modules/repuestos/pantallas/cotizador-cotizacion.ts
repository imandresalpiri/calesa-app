// Pantalla del área `cotizador` de `repuestos` (8.12-3; la hoja editable, 8.12-4): `/repuestos/[id]/cotizaciones/[cotizacion]`, la hoja de una cotización. Sólo `src/app` importa este
// archivo (`.claude/rules/modulos.md`): reexporta lo que esa pantalla dibuja y nada más.
export { HojaDeLectura } from '../features/cotizador/components/hoja-de-lectura'
export { HojaEditable } from '../features/cotizador/components/hoja-editable'
export { AccionesDeCotizacion } from '../features/cotizador/components/acciones-de-cotizacion'
export type { QueSeCotiza } from '../features/cotizador/components/cabecera-de-cotizacion'
