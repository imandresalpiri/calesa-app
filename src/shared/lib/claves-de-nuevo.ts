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

// El `?panel=` del modal para elegir la acción rápida: lo abren el «⋯» del botón del menú lateral y la tarjeta «Acción rápida» de `/perfil`, y lo monta el marco.
export const PANEL_ACCION_RAPIDA = 'accion-rapida'

export type ClaveDeNuevo = (typeof CLAVES_DE_NUEVO)[number]

export function esClaveDeNuevo(valor: unknown): valor is ClaveDeNuevo {
  return CLAVES_DE_NUEVO.some((clave) => clave === valor)
}

// La guardada, si todavía es una de las que puede; si no (cambió su rol) o si nunca eligió, la primera que puede. Sin ninguna, nulo: no hay botón. No toca lo
// guardado: si el rol vuelve, vuelve la elegida.
export function accionRapidaEfectiva(
  opciones: readonly ClaveDeNuevo[],
  guardada: ClaveDeNuevo | null,
): ClaveDeNuevo | null {
  if (guardada !== null && opciones.includes(guardada)) {
    return guardada
  }
  return opciones[0] ?? null
}
