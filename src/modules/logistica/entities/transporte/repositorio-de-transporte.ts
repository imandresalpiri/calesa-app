// Guardar el transporte de una unidad, dicho como interfaz (6.08-2), y marcar que un ítem de repuesto viaja con su vehículo. La implementación (Supabase, por `transporte_guardar` y
// `transporte_seguir_al_vehiculo`, con la versión) vive en `infra/transporte/guardar.ts` y se la entrega `areas/transporte/composicion.ts`.
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import type { CambiosDeTransporte } from './transporte'

// La unidad cuyo transporte se guarda: un vehículo o un ítem de repuesto.
export type UnidadDelTransporte = { tipo: 'vehiculo' | 'repuesto'; id: string }

export type PedidoDeTransporte = {
  unidad: UnidadDelTransporte
  // La versión leída; nula = crear (si ya existía, la base dice `PT409`).
  actualizadoEnEsperado: string | null
  // Las versiones del embarque y del contenedor en que iba al leer (nulas si no iba en uno): un cambio de lo del embarque o del booking de un contenedor los escribe
  // para todos, y la base rechaza con `PT409` si cambiaron desde la lectura.
  embarqueEsperado: string | null
  contenedorEsperado: string | null
  cambios: CambiosDeTransporte
}

export type TransporteGuardado = { id: string; actualizadoEn: string; sinCambios: boolean }

// «Viaja con el vehículo» de un ítem de repuesto (`transporte_seguir_al_vehiculo`): la versión leída del transporte del ítem (nula si no tenía: crea).
export type PedidoDeSeguirAlVehiculo = {
  repuestoId: string
  sigue: boolean
  actualizadoEnEsperado: string | null
}

// La versión nueva del transporte del ítem. Sin transporte y pidiendo que no siga, no hay nada que escribir: `id` y `actualizadoEn` nulos y `sinCambios`.
export type SeguimientoDelVehiculo = {
  id: string | null
  actualizadoEn: string | null
  sinCambios: boolean
}

export type RepositorioDeTransporte = {
  guardar: (pedido: PedidoDeTransporte) => Promise<ResultadoDeAccion<TransporteGuardado>>
  // Al marcarlo, la base vacía el contenedor, el embarque, la naviera, los puertos y las fechas propios del ítem (las notas quedan).
  seguirAlVehiculo: (
    pedido: PedidoDeSeguirAlVehiculo,
  ) => Promise<ResultadoDeAccion<SeguimientoDelVehiculo>>
}
