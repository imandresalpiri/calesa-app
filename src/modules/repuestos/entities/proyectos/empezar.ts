import type { ProyectoDeVehiculo } from './resumen'
import { rutaDeNuevoItem, rutaDeNuevoProyectoConVehiculo } from './rutas'

/**
 * ¿El vehículo ofrece «Repuestos» (la tarjeta de la unidad en `logistica`, el enlace de su ficha)? Si su origen usa repuestos o si tiene un proyecto abierto: al apagarlo en el
 * origen, lo abierto se sigue viendo hasta cerrarse.
 */
export function ofreceRepuestos(pedido: {
  usaRepuestos: boolean
  proyecto: Pick<ProyectoDeVehiculo, 'cerradoEn'> | null
}): boolean {
  return pedido.usaRepuestos || (pedido.proyecto !== null && pedido.proyecto.cerradoEn === null)
}

export type AccionDeEmpezar = {
  clave: 'pedir' | 'agregar'
  etiqueta: string
  destino: { tipo: 'ruta'; href: string }
}

/**
 * Cómo empezar a pedirle repuestos a un vehículo que no espera ninguno (la tarjeta «Repuestos» de la unidad en `logistica`). Pide `repuestos.editar` (llega resuelto): con un
 * proyecto abierto del vehículo, «Agregar un repuesto»; sin proyecto, «Pedir repuestos para este vehículo». Con el proyecto cerrado, ninguna: no se le agregan ítems y el
 * vehículo no admite otro proyecto vivo. Sin I/O.
 */
export function accionDeEmpezar(pedido: {
  vehiculoId: string
  proyecto: ProyectoDeVehiculo | null
  puedeEditar: boolean
}): AccionDeEmpezar | null {
  const { proyecto, puedeEditar } = pedido
  if (!puedeEditar) return null
  if (proyecto === null) {
    const href = rutaDeNuevoProyectoConVehiculo(pedido.vehiculoId)
    return {
      clave: 'pedir',
      etiqueta: 'Pedir repuestos para este vehículo',
      destino: { tipo: 'ruta', href },
    }
  }
  if (proyecto.cerradoEn !== null) return null
  const href = rutaDeNuevoItem(proyecto.id)
  return { clave: 'agregar', etiqueta: 'Agregar un repuesto', destino: { tipo: 'ruta', href } }
}
