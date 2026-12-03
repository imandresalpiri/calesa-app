import 'server-only'
import { puede } from '@/modules/equipo'
import {
  accionDeEmpezar,
  esperasQueDestraban,
  ofreceRepuestos,
  proyectoDe,
  resumenDeLasEsperas,
  type ResumenDeLaTarjetaDeEsperas,
} from '@/modules/repuestos'
import type { Permisos } from '@/shared/lib/permisos'

// El resumen de la tarjeta «Repuestos» de la página de la unidad: las esperas del vehículo (área `flujo` de `repuestos`, tope 50) y su proyecto vivo (área `proyectos`, con
// `cache()`), en paralelo y con la sesión de quien mira. Las une `src/app` porque en `repuestos` un área no importa otra. Un fallo de las esperas lo dice en su línea; uno del
// proyecto sólo apaga «empezar».
export async function leerResumenDeRepuestos(
  vehiculoId: string,
  { puedeEditar }: { puedeEditar: boolean },
): Promise<ResumenDeLaTarjetaDeEsperas> {
  const [esperas, proyecto] = await Promise.all([
    esperasQueDestraban(vehiculoId),
    proyectoDe(vehiculoId),
  ])
  return resumenDeLasEsperas({
    esperas: esperas.ok ? esperas.data : null,
    empezar: accionDeEmpezar({
      vehiculoId,
      proyecto: proyecto.ok ? proyecto.data : null,
      puedeEditar: puedeEditar && proyecto.ok,
    }),
  })
}

// ¿La unidad dibuja «Repuestos»? El proyecto del vehículo se lee sólo si su origen no los usa y quien mira los ve; si esa lectura falla, se dibuja (la tarjeta dice el error).
export async function laUnidadOfreceRepuestos(pedido: {
  vehiculoId: string
  usaRepuestos: boolean
  permisos: Permisos
}): Promise<boolean> {
  const { vehiculoId, usaRepuestos, permisos } = pedido
  if (usaRepuestos || !puede(permisos, 'repuestos.ver')) return true
  const proyecto = await proyectoDe(vehiculoId)
  return !proyecto.ok || ofreceRepuestos({ usaRepuestos, proyecto: proyecto.data })
}
