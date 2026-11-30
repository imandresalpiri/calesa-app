// Las cosas que «Nuevo» (la barra superior) puede crear (docs/GLOSARIO.md › «Nuevo (barra superior)»). La misma lista es la de la «Acción rápida» de
// cada persona (preferencia `menu.accion_rapida`, docs/GLOSARIO.md › «Acción rápida»): la lee `equipo` para validar lo que guarda y la lee el
// shell para dibujarla, por eso vive aquí. Los mismos valores que el `check` de la preferencia.

export const CLAVES_DE_NUEVO = [
  'lead',
  'vehiculo',
  // Quien sólo da de alta vehículos desde la hoja de cotizar: lo que hace hoy «Nuevo» apagado en el inventario.
  'vehiculo-al-cotizar',
  'cotizacion',
  'proyecto',
  'seguimiento',
  'recordatorio',
  'evento',
  'tarea',
] as const

export type ClaveDeNuevo = (typeof CLAVES_DE_NUEVO)[number]

export function esClaveDeNuevo(valor: unknown): valor is ClaveDeNuevo {
  return CLAVES_DE_NUEVO.some((clave) => clave === valor)
}
