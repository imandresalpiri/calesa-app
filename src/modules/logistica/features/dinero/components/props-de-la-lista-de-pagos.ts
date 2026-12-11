import type { Pago } from '../../../entities/dinero/pago'

export type PropsDeLaListaDePagos = {
  pagos: readonly Pago[]
  // «Pagos de la unidad» o «Pagos del proyecto» (8.13-5).
  etiqueta: string
  permisos: { puedeEditar: boolean; puedeConfirmar: boolean }
  alEditar: (id: string) => void
  alEliminar: (id: string) => void
  alConfirmar: (id: string) => void
  alAnular: (id: string) => void
}
