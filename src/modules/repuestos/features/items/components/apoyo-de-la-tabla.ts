import type { ReactNode } from 'react'
import type { AccionDeMenu } from '@/shared/ui/lista'
import type { FilaDeLaHoja, ProveedoresDeLaHoja } from '../../../entities/items/hoja'
import type { LlegadaDelVehiculo } from '../../../entities/items/resuelta'
import type { ContextoDeLaHoja } from './contexto-de-la-hoja'

// Lo que la tabla y las tarjetas de repuestos necesitan además de la fila: lo mismo para las dos vistas, así un dato no se arma dos veces.
export type ApoyoDeLaLista = {
  contexto: ContextoDeLaHoja
  // El proveedor de cada ítem; nulo sin `repuestos.costos.ver` (la columna no existe).
  proveedores: ProveedoresDeLaHoja | null
  // El instante de la lectura y la zona de la empresa: «hace N días» cuenta contra el servidor, no contra el reloj del navegador.
  ahora: string
  zona: string
  // Lo del proyecto que la hoja «Pedidos» repite en cada fila.
  apVenceEl: string | null
  llegadaDelVehiculo: LlegadaDelVehiculo | null
  alAbrir: (id: string) => void
  // El «⋯» de la fila, ya armado.
  acciones: (fila: FilaDeLaHoja) => readonly AccionDeMenu[]
  // El botón del siguiente (lo pone el hueco); nulo, sólo la fase.
  siguiente: (fila: FilaDeLaHoja) => ReactNode
  // Tocar una celda de transporte abre su popover pegado a ella; nulo, la celda sólo se lee.
  alAbrirTransporte: ((fila: FilaDeLaHoja, ancla: HTMLElement) => void) | null
}
