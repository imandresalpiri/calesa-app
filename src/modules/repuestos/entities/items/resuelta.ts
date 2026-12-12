import { z } from 'zod'
import { cortarAlTope } from '@/shared/lib/conteo'
import {
  TOPE_DE_ITEMS_DE_LA_HOJA,
  aFilaDeItem,
  esquemaDeFilaDeBase,
  type FilaDeItem,
} from '../nucleo/item'

// La fila resuelta del ítem: la `FilaDeItem` de la hoja más lo que la página del proyecto dibuja sin otra lectura —los seis valores de catálogo con su nombre y si siguen activos,
// y el transporte del ítem (contenedor, embarque y fechas; si viaja con el vehículo, los del vehículo)—. Sale sólo de `repuestos_items_del_proyecto` (una llamada por página);
// guardar y crear siguen devolviendo la `FilaDeItem`. Puro: la lectura (`infra/items/leer-resueltos.ts`) lo arma con `itemsResueltosDesde`.

// Los catálogos que trae resueltos, en el orden de `CATALOGOS_DE_REPUESTOS` (área `catalogos`, que esta no importa).
export const CATALOGOS_DEL_ITEM = [
  'tipo_pieza',
  'condicion',
  'pais_origen',
  'modo_transporte',
  'taller',
  'bodega',
] as const
export type ClaveDeCatalogoDelItem = (typeof CATALOGOS_DEL_ITEM)[number]

export type ValorResuelto = { id: string; nombre: string; activo: boolean }

export type ContenedorDelItem = {
  id: string
  numero: string
  actualizadoEn: string
  // El contenedor es de otro origen que el del proyecto (se guardó antes o se cambió el origen): se rotula, nunca se ofrece.
  deOtroOrigen: boolean
}

export type TransporteDelItem = {
  id: string
  actualizadoEn: string
  // Viaja con el vehículo: el contenedor y las fechas son los del vehículo (nulos si quien mira no lo ve) y nunca hay embarque propio.
  sigueAlVehiculo: boolean
  contenedor: ContenedorDelItem | null
  embarque: { id: string; actualizadoEn: string } | null
  // ISO `AAAA-MM-DD`.
  zarpeEl: string | null
  etaEl: string | null
  arriboEl: string | null
  notas: string | null
}

export type FilaDeItemResuelta = FilaDeItem & {
  valores: Record<ClaveDeCatalogoDelItem, ValorResuelto | null>
  transporte: TransporteDelItem | null
}

// La llegada del vehículo del proyecto: el arribo, o la ETA (`estimada`) si todavía no llegó. Nula sin vehículo, sin fechas o si quien mira no ve el vehículo.
export type LlegadaDelVehiculo = { fecha: string; estimada: boolean }

export type ItemsResueltosDelProyecto = {
  filas: FilaDeItemResuelta[]
  hayMas: boolean
  proyectoActualizadoEn: string
  apVenceEl: string | null
  llegadaDelVehiculo: LlegadaDelVehiculo | null
}

const fecha = z.iso.date().nullable()
const valor = z.object({ id: z.guid(), nombre: z.string(), activo: z.boolean() }).nullable()

const esquemaDeTransporte = z
  .object({
    id: z.guid(),
    actualizado_en: z.string(),
    sigue_al_vehiculo: z.boolean(),
    contenedor: z
      .object({
        id: z.guid(),
        numero: z.string(),
        actualizado_en: z.string(),
        de_otro_origen: z.boolean(),
      })
      .nullable(),
    embarque: z.object({ id: z.guid(), actualizado_en: z.string() }).nullable(),
    zarpe_el: fecha,
    eta_el: fecha,
    arribo_el: fecha,
    notas: z.string().nullable(),
  })
  .nullable()

const esquemaDeFilaResuelta = esquemaDeFilaDeBase.extend({
  valores: z.object({
    tipo_pieza: valor,
    condicion: valor,
    pais_origen: valor,
    modo_transporte: valor,
    taller: valor,
    bodega: valor,
  }),
  transporte: esquemaDeTransporte,
})

const esquemaDeLaLectura = z.object({
  proyecto: z.object({
    id: z.guid(),
    actualizado_en: z.string(),
    ap_vence_el: fecha,
    llegada_del_vehiculo: z.object({ fecha: z.iso.date(), estimada: z.boolean() }).nullable(),
  }),
  items: z.array(esquemaDeFilaResuelta),
})

type TransporteDeLaBase = z.infer<typeof esquemaDeTransporte>

function aTransporte(t: TransporteDeLaBase): TransporteDelItem | null {
  if (t === null) return null
  return {
    id: t.id,
    actualizadoEn: t.actualizado_en,
    sigueAlVehiculo: t.sigue_al_vehiculo,
    contenedor:
      t.contenedor === null
        ? null
        : {
            id: t.contenedor.id,
            numero: t.contenedor.numero,
            actualizadoEn: t.contenedor.actualizado_en,
            deOtroOrigen: t.contenedor.de_otro_origen,
          },
    embarque:
      t.embarque === null ? null : { id: t.embarque.id, actualizadoEn: t.embarque.actualizado_en },
    zarpeEl: t.zarpe_el,
    etaEl: t.eta_el,
    arriboEl: t.arribo_el,
    notas: t.notas,
  }
}

/** Lo que devuelve `repuestos_items_del_proyecto` (no nulo), con el tope de la hoja: hasta 200 filas y si había más (llegan 201). Nulo si no tiene la forma esperada. */
export function itemsResueltosDesde(dato: unknown): ItemsResueltosDelProyecto | null {
  const leido = esquemaDeLaLectura.safeParse(dato)
  if (!leido.success) return null
  const { proyecto, items } = leido.data
  const filas = items.map((f): FilaDeItemResuelta => ({
    ...aFilaDeItem(f),
    valores: f.valores,
    transporte: aTransporte(f.transporte),
  }))
  return {
    ...cortarAlTope(filas, TOPE_DE_ITEMS_DE_LA_HOJA),
    proyectoActualizadoEn: proyecto.actualizado_en,
    apVenceEl: proyecto.ap_vence_el,
    llegadaDelVehiculo: proyecto.llegada_del_vehiculo,
  }
}

/** El nombre de un valor resuelto: «Jesús», «Jesús (inactivo)» si ya no se ofrece (lo guardado no se pierde) o nulo sin valor. */
export function nombreDelValorResuelto(v: ValorResuelto | null): string | null {
  if (v === null) return null
  return v.activo ? v.nombre : `${v.nombre} (inactivo)`
}
