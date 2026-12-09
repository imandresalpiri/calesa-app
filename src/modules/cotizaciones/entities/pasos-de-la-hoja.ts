// Los pasos de la hoja (docs/GLOSARIO.md › «Pasos de la hoja»): la fila de tarjetas de arriba de la hoja, «Hoja · Preventa», «Cliente» y «Vista previa» (y, en la hoja nueva y a
// quien puede marcarla, «Privada», que dibuja la hoja misma). La hoja es el paso activo; el cliente se elige en su panel; la vista previa abre la tarjeta. Elegir el vehículo
// es de su tarjeta, de arriba de la hoja, y lo que falta lo dice el motivo de «Guardar». No hay «Oficina». Reglas puras, cero I/O.

export type ClaveDelPaso = 'hoja' | 'cliente' | 'vista_previa'

export type PasoDeLaHoja = {
  clave: ClaveDelPaso
  etiqueta: string
  // El panel que abre (`?panel=`); nulo en «Hoja» sin el modal del estado (el lienzo, las pruebas) y en «Cliente», cuyo panel lo trae su propia tarjeta.
  panel: string | null
}

const ETIQUETA_DE_LA_CLASE = { preventa: 'Preventa', final: 'Final' } as const

// Los pasos, en su orden: «Hoja · Preventa» (o «· Final»), que dice el estado de la cotización (su panel), «Cliente» y, si la hoja la tiene (su panel,
// `?panel=vista-previa`), «Vista previa».
export function pasosDeLaHoja({
  clase,
  vistaPrevia,
  estado = null,
}: {
  clase: keyof typeof ETIQUETA_DE_LA_CLASE
  // El nombre del panel de la vista previa; nulo sin ella.
  vistaPrevia: string | null
  // El nombre del panel del estado de la cotización; nulo sin él.
  estado?: string | null
}): PasoDeLaHoja[] {
  return [
    { clave: 'hoja', etiqueta: `Hoja · ${ETIQUETA_DE_LA_CLASE[clase]}`, panel: estado },
    { clave: 'cliente', etiqueta: 'Cliente', panel: null },
    ...(vistaPrevia === null
      ? []
      : [{ clave: 'vista_previa' as const, etiqueta: 'Vista previa', panel: vistaPrevia }]),
  ]
}
