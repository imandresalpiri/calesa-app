import type { ColumnaEditable } from './celda'

// El panel del ítem (`docs/UX.md` › «Panel del ítem»): lo del pedido se edita en su lugar (precio, tracking, fecha de pedido, N.º de orden, taller, bodega, vía y observaciones) y lo demás del
// ítem (qué es, cantidad y moneda, país de origen) en el modal de su grupo, que abre el «⋯» del panel. Debajo, las tarjetas que abren su drawer. Puro: qué grupos hay, qué columnas edita cada uno y
// qué tarjetas ve quien mira.

export const GRUPOS_DEL_ITEM = [
  {
    clave: 'que-es',
    titulo: 'Qué es',
    columnas: ['tipo_pieza_id', 'condicion_id', 'descripcion'],
  },
  {
    clave: 'cantidades',
    titulo: 'Cantidades y precios',
    columnas: ['cantidad', 'precio_cliente', 'moneda'],
  },
  {
    clave: 'origen',
    titulo: 'Origen y envío',
    columnas: ['pais_origen_id', 'modo_transporte_id', 'tracking'],
  },
] as const satisfies readonly {
  clave: string
  titulo: string
  columnas: readonly ColumnaEditable[]
}[]

// Las columnas editables que ningún modal de grupo edita: los datos de la hoja «Pedidos» (fecha de pedido, taller de destino, bodega y N.º de orden) y las observaciones se editan en su lugar,
// por celda (`guardarCelda`). Toda columna editable está en un grupo o acá, nunca en los dos (lo prueba `grupos-del-item.test.ts`): una nueva se ubica a propósito.
export const COLUMNAS_FUERA_DEL_PANEL = [
  'notas',
  'pedido_el',
  'taller_id',
  'bodega_id',
  'numero_de_orden',
] as const satisfies readonly ColumnaEditable[]

export type GrupoDelItem = (typeof GRUPOS_DEL_ITEM)[number]
export type ClaveDeGrupo = GrupoDelItem['clave']

/** El grupo de `?editar=<clave>`; nulo con cualquier otra cosa. */
export function grupoDe(clave: string | null): GrupoDelItem | null {
  return GRUPOS_DEL_ITEM.find((g) => g.clave === clave) ?? null
}

/** Los grupos que ofrecen «Editar»: todos con `repuestos.editar` y el proyecto abierto (`editable`, lo que la hoja ya calcula); si no, ninguno: se leen como texto. */
export function gruposQueSeEditan(editable: boolean): readonly ClaveDeGrupo[] {
  return editable ? GRUPOS_DEL_ITEM.map((g) => g.clave) : []
}

// Las tarjetas del final del panel, de alto fijo y en una fila: lo que se hace con el ítem (imágenes), lo que se consulta (documentos, notas), su stock y, sólo con `repuestos.costos.ver`, sus compras.
// El historial no es tarjeta: es la línea de tiempo del estado.
export const TARJETAS_DEL_ITEM = ['imagenes', 'documentos', 'notas', 'stock', 'compras'] as const
export type ClaveDeTarjeta = (typeof TARJETAS_DEL_ITEM)[number]

export function tarjetasDelItem({ costosVer }: { costosVer: boolean }): ClaveDeTarjeta[] {
  return TARJETAS_DEL_ITEM.filter((clave) => clave !== 'compras' || costosVer)
}
