// Las columnas de la tabla de repuestos de un proyecto (`/repuestos/[id]`, glosario: «Tabla de repuestos»), en el orden de la hoja «Pedidos» de la persona. «Proveedor» es un costo:
// sin `repuestos.costos.ver` la columna no existe. Texto de interfaz, no regla: ningún nombre de fase ni de catálogo entra acá. Puro.

export const COLUMNAS_DE_LA_TABLA = [
  { clave: 'repuesto', titulo: 'Repuesto' },
  { clave: 'precio', titulo: 'Precio' },
  { clave: 'tracking', titulo: 'Tracking' },
  { clave: 'estado', titulo: 'Estado' },
  { clave: 'pedido', titulo: 'Fecha de pedido' },
  { clave: 'taller', titulo: 'Taller' },
  { clave: 'bodega', titulo: 'Bodega' },
  { clave: 'proveedor', titulo: 'Proveedor', soloConCostos: true },
  { clave: 'via', titulo: 'Vía' },
  { clave: 'contenedor', titulo: 'Contenedor' },
  { clave: 'salida', titulo: 'Salida' },
  { clave: 'llegada_estimada', titulo: 'Llegada estimada' },
  { clave: 'llegada_del_vehiculo', titulo: 'Llegada del vehículo' },
  { clave: 'vencimiento_ap', titulo: 'Vencimiento AP' },
  { clave: 'orden', titulo: 'N.º de orden' },
  { clave: 'observaciones', titulo: 'Observaciones' },
] as const

export type ClaveDeColumnaDeLaTabla = (typeof COLUMNAS_DE_LA_TABLA)[number]['clave']

type Columna = { clave: ClaveDeColumnaDeLaTabla; titulo: string; soloConCostos?: true }

/** Las columnas que ve quien mira: todas, y sin «Proveedor» si no puede ver costos. */
export function columnasDeLaTabla(conCostos: boolean): readonly Columna[] {
  return COLUMNAS_DE_LA_TABLA.filter((c) => conCostos || !('soloConCostos' in c))
}
