import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import type {
  CatalogosDeLaHoja,
  FilaDeLaHoja,
  MonedaDeLaHoja,
  ProveedoresDeLaHoja,
} from '../../../entities/items/hoja'
import type { LlegadaDelVehiculo } from '../../../entities/items/resuelta'
import type { HuecoDeLaHoja } from './hueco-de-la-hoja'

export type PropsDeLaHoja = {
  proyectoId: string
  filas: readonly FilaDeLaHoja[]
  hayMas: boolean
  catalogos: CatalogosDeLaHoja
  // Las monedas activas, en su orden: la primera es la por defecto (D52).
  monedas: readonly MonedaDeLaHoja[]
  // `puede(permisos, 'repuestos.editar')`, calculado en el servidor.
  puedeEditar: boolean
  cerrado: boolean
  // El lugar de cada fase en el orden del flujo (la hoja ordena y cuenta por paso con él); nulo = flujo sin fases o ilegible. Lo pasa `src/app` (de `IndiceDelFlujo.lugar`): `items` no importa `flujo`.
  ordenDeLasFases: ReadonlyMap<string, number> | null
  // El proveedor de cada ítem; nulo sin `repuestos.costos.ver` (la columna no existe).
  proveedores: ProveedoresDeLaHoja | null
  // El instante de la lectura (ISO) y la zona de la empresa: «hace N días» cuenta contra el servidor.
  ahora: string
  zona: string
  // Lo del proyecto que la hoja «Pedidos» repite en cada fila: el vencimiento AP y la llegada del vehículo.
  apVenceEl: string | null
  llegadaDelVehiculo: LlegadaDelVehiculo | null
  // «Tabla» o «Tarjetas», lo que la persona eligió la última vez (`repuestos.items_vista`).
  vistaPreferida: VistaDeLista | null
  // Lo que otra área pone en cada fila y su panel (8.10-2); lo llena `src/app`.
  hueco?: HuecoDeLaHoja
  // Otra pestaña del proyecto está abierta: la hoja sigue montada (sus filas vivas alimentan la barra de progreso y volver no la relee) pero no se ve.
  oculta?: boolean
}
