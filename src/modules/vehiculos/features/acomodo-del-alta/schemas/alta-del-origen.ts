import { z } from 'zod'
import { esquemaDelAcomodo } from '@/shared/lib/acomodo/forma'
import { MAXIMO_DE_ENLACES_POR_ALTA } from '../../../entities/enlaces-por-alta'

// Lo que cruza al guardar el alta de un origen (su pestaña «Alta»): el origen, lo guardado y la versión que se tenía en pantalla (el texto de la base,
// docs/LECCIONES.md). La base valida la forma, los topes y los obligatorios del acomodo (`_vehiculo_alta_acomodo_motivo()`) y que el campo activo
// esté en el alta. Nulo: vuelve el de fábrica.
export const esquemaGuardarAcomodoDelAlta = z.object({
  origenId: z.guid(),
  acomodo: esquemaDelAcomodo.nullable(),
  actualizadoEnEsperado: z.string().min(1),
})

// La clave de un control del alta (la misma forma que valida el acomodo).
const claveDeControl = z.string().regex(/^[a-z][a-z0-9_]{1,40}$/)

export const esquemaGuardarCampoActivoDelOrigen = z.object({
  origenId: z.guid(),
  campoActivo: claveDeControl.nullable(),
  actualizadoEnEsperado: z.string().min(1),
})

// Los enlaces por alta del origen: la base repite el rango (22023 con hint `enlaces`).
export const esquemaGuardarEnlacesPorAlta = z.object({
  origenId: z.guid(),
  enlacesPorAlta: z.int().min(1).max(MAXIMO_DE_ENLACES_POR_ALTA),
  actualizadoEnEsperado: z.string().min(1),
})

export type GuardarAcomodoDelAlta = z.input<typeof esquemaGuardarAcomodoDelAlta>
export type GuardarCampoActivoDelOrigen = z.input<typeof esquemaGuardarCampoActivoDelOrigen>
export type GuardarEnlacesPorAlta = z.input<typeof esquemaGuardarEnlacesPorAlta>
