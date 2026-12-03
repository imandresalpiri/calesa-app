import { z } from 'zod'
import {
  esquemaDelFlujoDelProyecto,
  nombreDelFlujoEnFrase,
  type FlujoDeRepuestos,
  type FlujoPorConfigurar,
} from '../nucleo/flujo'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { rutaDelFlujoDeRepuestos } from '@/shared/lib/rutas'

// Qué flujo de repuestos recorre un proyecto (`docs/GLOSARIO.md` › «Flujo de repuestos») y cuál dibujan la Cadena y los números del Modo Live. Cada origen tiene el suyo y los proyectos sin
// vehículo, otro. Puro: las lecturas son de `infra/flujo/flujos-visibles.ts` (los que se ven) y del proyecto, que guarda su flujo.

/** `?origen=` en la Cadena y en los números: el id de un origen o `sin-vehiculo`. */
export const CLAVE_DE_ORIGEN_DE_LA_CADENA = 'origen'
export const SIN_VEHICULO = 'sin-vehiculo'

/** El valor de `?origen=` de un flujo. */
export function claveDelFlujo(flujo: Pick<FlujoDeRepuestos, 'origenId'>): string {
  return flujo.origenId ?? SIN_VEHICULO
}

/** El flujo de un proyecto: el de repuestos del origen de su vehículo; sin vehículo (`origenId` nulo), el de «Sin vehículo». */
export function flujoDelProyecto<F extends Pick<FlujoDeRepuestos, 'origenId'>>(
  flujos: readonly F[],
  origenId: string | null,
): F | null {
  return flujos.find((flujo) => flujo.origenId === origenId) ?? null
}

/**
 * El flujo que dibuja la Cadena: con `?proyecto=`, el de ese proyecto (aunque su origen ya no se ofrezca); si no, el de `?origen=` entre los que se ven; si falta o no está, el primero
 * (los orígenes van antes que «Sin vehículo»). Nulo sólo si no hay ninguno.
 */
export function flujoDeLaCadena(pedido: {
  visibles: readonly FlujoDeRepuestos[]
  delProyecto: FlujoDeRepuestos | null
  origen: string | null | undefined
}): FlujoDeRepuestos | null {
  const { visibles, delProyecto, origen } = pedido
  if (delProyecto) return delProyecto
  const elegido =
    origen === SIN_VEHICULO
      ? flujoDelProyecto(visibles, null)
      : z.guid().safeParse(origen).success
        ? flujoDelProyecto(visibles, origen ?? null)
        : null
  return elegido ?? visibles[0] ?? null
}

/** A dónde va «Configurar» ese flujo, o nulo si quien mira no puede: el de un origen pide `flujos.configurar` ahí; el de «Sin vehículo», `repuestos.configurar`. */
export function rutaParaConfigurarElFlujo(
  permisos: Permisos,
  flujo: Pick<FlujoDeRepuestos, 'origenId'>,
): string | null {
  const permitido =
    flujo.origenId === null
      ? puede(permisos, 'repuestos.configurar')
      : puede(permisos, 'flujos.configurar', flujo.origenId)
  return permitido ? rutaDelFlujoDeRepuestos(flujo.origenId) : null
}

/** El flujo para los estados que dicen que no tiene fases, resuelto en el servidor: ni las claves ni `puede()` viajan al navegador. */
export function flujoPorConfigurar(
  permisos: Permisos,
  flujo: Pick<FlujoDeRepuestos, 'origenId' | 'nombre'>,
): FlujoPorConfigurar {
  return { frase: nombreDelFlujoEnFrase(flujo), href: rutaParaConfigurarElFlujo(permisos, flujo) }
}

const esquemaDeVisibles = z.array(
  z.object({
    flujo_id: z.guid(),
    origen_id: z.guid().nullable(),
    nombre: z.string(),
    color: z.string().nullable(),
    usa_repuestos: z.boolean(),
  }),
)

/** Las filas de `repuestos_flujos_visibles()`, en su orden; nulo si no tienen la forma esperada. */
export function flujosVisiblesDesde(filas: unknown): FlujoDeRepuestos[] | null {
  const leidas = esquemaDeVisibles.safeParse(filas)
  return leidas.success
    ? leidas.data.map((f) => ({
        flujoId: f.flujo_id,
        origenId: f.origen_id,
        nombre: f.nombre,
        color: f.color,
        usaRepuestos: f.usa_repuestos,
      }))
    : null
}

/** El flujo embebido de la fila de un proyecto; nulo si la fila no está o no tiene la forma esperada. */
export function flujoDeUnProyectoDesde(fila: unknown): FlujoDeRepuestos | null {
  const leida = z.object({ flujo: esquemaDelFlujoDelProyecto }).safeParse(fila)
  return leida.success ? leida.data.flujo : null
}
