import { z } from 'zod'
import { LARGO_MAXIMO_DE_LAS_NOTAS_DE_TRANSPORTE } from '../../../entities/transporte/transporte'

// Lo que cruza al servidor al guardar el transporte de una unidad (6.08-2). La base vuelve a revisarlo todo (`_transporte_cambios`, `_transporte_validar`); acá se corta lo que no tiene la forma.
const fecha = z.iso.date()

// Sólo las claves que `transporte_guardar` admite: una de más da 22023. Una clave ausente no cambia; `null` vacía el dato. El contenedor y el booking los normaliza la base. Sin la
// regla de «al menos una», para que el transporte de un ítem (`transporte-del-item.ts`) elija las suyas.
export const camposDeCambios = z.strictObject({
  naviera_id: z.guid().nullable().optional(),
  puerto_origen_id: z.guid().nullable().optional(),
  puerto_destino_id: z.guid().nullable().optional(),
  contenedor: z.string().max(80).nullable().optional(),
  booking: z.string().max(80).nullable().optional(),
  zarpe_el: fecha.nullable().optional(),
  eta_el: fecha.nullable().optional(),
  arribo_el: fecha.nullable().optional(),
  notas: z.string().max(LARGO_MAXIMO_DE_LAS_NOTAS_DE_TRANSPORTE).nullable().optional(),
})

export const algoQueGuardar = (c: object) => Object.keys(c).length > 0
export const NADA_QUE_GUARDAR = 'No hay nada que guardar.'

const esquemaDeCambios = camposDeCambios.refine(algoQueGuardar, { message: NADA_QUE_GUARDAR })

// Crear lleva la versión nula; editar, la que se leyó.
export const esquemaGuardarTransporte = z.object({
  vehiculoId: z.guid(),
  actualizadoEnEsperado: z.string().min(1).nullable(),
  // Las del embarque y el contenedor leídos (nulas si iba suelta).
  embarqueEsperado: z.string().min(1).nullable(),
  contenedorEsperado: z.string().min(1).nullable(),
  cambios: esquemaDeCambios,
})
