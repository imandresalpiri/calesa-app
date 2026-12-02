import 'server-only'
import { integracionActiva } from '@/modules/empresa'
import type { Sesion } from '@/modules/equipo'
import { getOrigenes, leerLayout } from '@/modules/origenes'
import {
  leerNuevoVehiculoDelPerfil,
  origenesDondeDaDeAlta,
  type NuevoVehiculoEnElPerfil,
} from '@/modules/vehiculos'
import { datosO } from '@/shared/lib/errores'

// «Nuevo vehículo abre en» de Preferencias: los orígenes activos donde la persona da de alta (nulo si ninguno: no hay fila). El layout se lee sólo
// de los orígenes con algo elegido (para saber si sigue en el alta y cómo se llama); la consulta de subastas, sólo si alguno es de subasta.
export async function leerNuevoVehiculo(sesion: Sesion): Promise<NuevoVehiculoEnElPerfil | null> {
  const origenes = origenesDondeDaDeAlta(sesion.permisos, datosO(await getOrigenes()))
  if (origenes.length === 0) {
    return null
  }
  const elegidos = sesion.preferencias.campoActivoDeVehiculos
  const [apibara, campos] = await Promise.all([
    origenes.some((origen) => origen.tipo === 'subasta')
      ? integracionActiva('apibara')
      : Promise.resolve(false),
    Promise.all(
      origenes.map(async (origen) =>
        elegidos[origen.id] === undefined
          ? null
          : datosO(await leerLayout(origen.id, { conUso: false })).campos,
      ),
    ),
  ])
  return datosO(
    await leerNuevoVehiculoDelPerfil(
      origenes.map((origen, i) => ({
        id: origen.id,
        nombre: origen.nombre,
        tipo: origen.tipo,
        propio: elegidos[origen.id] ?? null,
        campos: campos[i] ?? null,
      })),
      apibara,
    ),
  )
}
