import type { AccionDeMenu } from '@/shared/ui/lista'
import type { FilaDeCompra } from '../../../entities/compras/compra'

export type AccionesDeLaCompra = {
  // Sin `repuestos.costos.editar` o con el proyecto cerrado, la fila no abre ni ofrece «⋯».
  alEditar?: ((compra: FilaDeCompra) => void) | null
  alEliminar?: ((compra: FilaDeCompra) => void) | null
}

/** Las líneas del «⋯» de una compra: Editar y, al final, Eliminar (destructiva). Vacío sin permiso. */
export function accionesDeLaCompra(
  compra: FilaDeCompra,
  { alEditar, alEliminar }: AccionesDeLaCompra,
): AccionDeMenu[] {
  const acciones: AccionDeMenu[] = []
  if (alEditar) {
    acciones.push({
      tipo: 'accion',
      clave: 'editar',
      etiqueta: 'Editar',
      alElegir: () => {
        alEditar(compra)
      },
      despuesDeCerrar: true,
    })
  }
  if (alEliminar) {
    acciones.push({
      tipo: 'accion',
      clave: 'eliminar',
      etiqueta: 'Eliminar',
      alElegir: () => {
        alEliminar(compra)
      },
      despuesDeCerrar: true,
      destructiva: true,
    })
  }
  return acciones
}

/** El nombre de una compra para el lector de pantalla: «compra de X del 3 dic». */
export function nombreDeLaCompra(compra: FilaDeCompra, fecha: string): string {
  return `compra de ${compra.proveedor ?? 'Sin proveedor'} del ${fecha}`
}
