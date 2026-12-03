import { z } from 'zod'

// El flujo de repuestos de un proyecto (`docs/GLOSARIO.md` › «Flujo de repuestos»): el de un origen o el de «Sin vehículo». Vive en el núcleo porque lo leen dos áreas (`proyectos`, con el proyecto;
// `flujo`, con los que se ven) y un área no importa otra. Puro.

/** Un flujo de repuestos para nombrarlo: el de un origen, o el de los proyectos sin vehículo (`origenId` nulo y «Sin vehículo» de nombre). */
export type FlujoDeRepuestos = {
  flujoId: string
  origenId: string | null
  nombre: string
  color: string | null
  usaRepuestos: boolean
}

export const NOMBRE_SIN_VEHICULO = 'Sin vehículo'

/** «El flujo de repuestos de Copart USA», o el de los proyectos sin vehículo: cómo se nombra en una frase. */
export function nombreDelFlujoEnFrase(
  flujo: Pick<FlujoDeRepuestos, 'origenId' | 'nombre'>,
): string {
  return flujo.origenId === null
    ? 'El flujo de los proyectos sin vehículo'
    : `El flujo de repuestos de ${flujo.nombre}`
}

/** Lo que necesita un «no tiene fases»: el flujo en una frase y a dónde se configura (nulo si quien mira no puede). Lo arma el servidor. */
export type FlujoPorConfigurar = { frase: string; href: string | null }

/** El flujo embebido en un proyecto. `flujos` apunta dos veces a `origenes`: el embebido nombra su FK. */
export const COLUMNAS_DEL_FLUJO_DEL_PROYECTO =
  'flujo:flujos!inner(id, origen:origenes!flujos_origen_repuestos_id_fkey(id, nombre, color, usa_repuestos))'

export const esquemaDelFlujoDelProyecto = z
  .object({
    id: z.guid(),
    origen: z
      .object({ id: z.guid(), nombre: z.string(), color: z.string(), usa_repuestos: z.boolean() })
      .nullable(),
  })
  .transform(({ id, origen }): FlujoDeRepuestos => ({
    flujoId: id,
    origenId: origen?.id ?? null,
    nombre: origen?.nombre ?? NOMBRE_SIN_VEHICULO,
    color: origen?.color ?? null,
    usaRepuestos: origen?.usa_repuestos ?? true,
  }))
