import type { AccionDeMenu } from '@/shared/ui/lista'
import { accionesDelPago, type AccionesDelPago } from '../../../entities/dinero/acciones-del-pago'
import type { Pago } from '../../../entities/dinero/pago'
import type { PropsDeLaListaDePagos } from './props-de-la-lista-de-pagos'
import { verComprobante } from './ver-comprobante'

export type AccionesDelMenuDelPago = {
  pago: Pago
  // Lo decide `accionesDelPago`: un confirmado nunca ofrece editar ni eliminar.
  acciones: AccionesDelPago
  // Abre el panel del pago: su formulario o, si no se puede editar, su lectura.
  alEditar: () => void
  alEliminar: () => void
  alConfirmar: () => void
  alAnular: () => void
}

// El orden del «⋯»: lo que hace avanzar el pago, lo que lo cambia, mirarlo y, al final, lo destructivo.
export function accionesDeMenuDelPago({
  pago,
  acciones,
  alEditar,
  alEliminar,
  alConfirmar,
  alAnular,
}: AccionesDelMenuDelPago): AccionDeMenu[] {
  const menu: AccionDeMenu[] = []
  if (acciones.confirmar) {
    menu.push({
      tipo: 'accion',
      clave: 'confirmar',
      etiqueta: 'Confirmar pago',
      alElegir: alConfirmar,
      despuesDeCerrar: true,
    })
  }
  if (acciones.editar) {
    menu.push({
      tipo: 'accion',
      clave: 'editar',
      etiqueta: 'Editar',
      alElegir: alEditar,
      despuesDeCerrar: true,
    })
  }
  const ruta = pago.comprobanteRuta
  if (ruta) {
    menu.push({
      tipo: 'accion',
      clave: 'ver-comprobante',
      etiqueta: 'Ver comprobante',
      alElegir: () => void verComprobante(ruta),
    })
  }
  if (acciones.eliminar) {
    menu.push({
      tipo: 'accion',
      clave: 'eliminar',
      etiqueta: 'Eliminar',
      alElegir: alEliminar,
      despuesDeCerrar: true,
      destructiva: true,
    })
  }
  if (acciones.anular) {
    menu.push({
      tipo: 'accion',
      clave: 'anular',
      etiqueta: 'Anular pago',
      alElegir: alAnular,
      despuesDeCerrar: true,
      destructiva: true,
    })
  }
  return menu
}

/** El «⋯» de un pago de una lista por id (la tabla y las tarjetas de un proyecto): lo que pasa, según su estado y el permiso de quien mira. */
export function menuDeLaFilaDePago(
  pago: Pago,
  { permisos, alEditar, alEliminar, alConfirmar, alAnular }: PropsDeLaListaDePagos,
): AccionDeMenu[] {
  return accionesDeMenuDelPago({
    pago,
    acciones: accionesDelPago(pago, permisos),
    alEditar: () => {
      alEditar(pago.id)
    },
    alEliminar: () => {
      alEliminar(pago.id)
    },
    alConfirmar: () => {
      alConfirmar(pago.id)
    },
    alAnular: () => {
      alAnular(pago.id)
    },
  })
}
