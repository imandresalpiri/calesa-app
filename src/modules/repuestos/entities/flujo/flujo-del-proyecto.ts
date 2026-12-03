import { z } from 'zod'
import {
  esquemaDelFlujoDelProyecto,
  nombreDelFlujoEnFrase,
  type FlujoDeRepuestos,
  type FlujoPorConfigurar,
} from '../nucleo/flujo'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { ORIGEN_SIN_VEHICULO, rutaDelFlujoDeRepuestos } from '@/shared/lib/rutas'

// Qué flujo de repuestos recorre un proyecto (`docs/GLOSARIO.md` › «Flujo de repuestos») y cuáles se ven. Cada origen tiene el suyo y los proyectos sin vehículo, otro; cuál se
// mira en `/repuestos` lo resuelve `origen-de-repuestos.ts`. Puro: las lecturas son de `infra/flujo/flujos-visibles.ts` (los que se ven) y del proyecto, que guarda su flujo.

/** `?origen=` en `/repuestos`: el id de un origen o `sin-vehiculo`. */
export const CLAVE_DE_ORIGEN_DE_LA_CADENA = 'origen'

/** Un flujo de los que se ven en `/repuestos`: además, si conserva proyectos abiertos (un origen apagado sigue por ellos). */
export type FlujoVisible = FlujoDeRepuestos & { tieneAbiertos: boolean }

/** El valor de `?origen=` de un flujo. */
export function claveDelFlujo(flujo: Pick<FlujoDeRepuestos, 'origenId'>): string {
  return flujo.origenId ?? ORIGEN_SIN_VEHICULO
}

/** El flujo de un proyecto: el de repuestos del origen de su vehículo; sin vehículo (`origenId` nulo), el de «Sin vehículo». */
export function flujoDelProyecto<F extends Pick<FlujoDeRepuestos, 'origenId'>>(
  flujos: readonly F[],
  origenId: string | null,
): F | null {
  return flujos.find((flujo) => flujo.origenId === origenId) ?? null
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
    tiene_abiertos: z.boolean(),
  }),
)

/** Las filas de `repuestos_flujos_visibles()`, en su orden; nulo si no tienen la forma esperada. */
export function flujosVisiblesDesde(filas: unknown): FlujoVisible[] | null {
  const leidas = esquemaDeVisibles.safeParse(filas)
  return leidas.success
    ? leidas.data.map((f) => ({
        flujoId: f.flujo_id,
        origenId: f.origen_id,
        nombre: f.nombre,
        color: f.color,
        usaRepuestos: f.usa_repuestos,
        tieneAbiertos: f.tiene_abiertos,
      }))
    : null
}

/** El flujo embebido de la fila de un proyecto; nulo si la fila no está o no tiene la forma esperada. */
export function flujoDeUnProyectoDesde(fila: unknown): FlujoDeRepuestos | null {
  const leida = z.object({ flujo: esquemaDelFlujoDelProyecto }).safeParse(fila)
  return leida.success ? leida.data.flujo : null
}
