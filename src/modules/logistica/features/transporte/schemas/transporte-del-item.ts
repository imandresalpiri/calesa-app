import { z } from 'zod'
import { NADA_QUE_GUARDAR, algoQueGuardar, camposDeCambios } from './transporte'

// Lo que cruza al servidor al guardar el transporte de un ítem de repuesto desde la tabla de su proyecto: lo de la hoja «Pedidos» (contenedor, salida, llegada estimada, arribo y
// notas), con los mismos validadores que el de un vehículo. Naviera, puertos y booking no se escriben desde ahí. La base vuelve a revisarlo todo.
export const esquemaGuardarTransporteDelItem = z.object({
  repuestoId: z.guid(),
  // Crear lleva la versión nula; editar, la que se leyó (`transporte.actualizadoEn` de la fila resuelta).
  actualizadoEnEsperado: z.string().min(1).nullable(),
  embarqueEsperado: z.string().min(1).nullable(),
  contenedorEsperado: z.string().min(1).nullable(),
  cambios: camposDeCambios
    .pick({ contenedor: true, zarpe_el: true, eta_el: true, arribo_el: true, notas: true })
    .refine(algoQueGuardar, { message: NADA_QUE_GUARDAR }),
})

export type EntradaGuardarTransporteDelItem = z.input<typeof esquemaGuardarTransporteDelItem>

// Marcar o desmarcar «Viaja con el vehículo»: con la versión del transporte del ítem que se leyó (nula si no tenía).
export const esquemaSeguirAlVehiculo = z.object({
  repuestoId: z.guid(),
  sigue: z.boolean(),
  actualizadoEnEsperado: z.string().min(1).nullable(),
})

export type EntradaSeguirAlVehiculo = z.input<typeof esquemaSeguirAlVehiculo>
