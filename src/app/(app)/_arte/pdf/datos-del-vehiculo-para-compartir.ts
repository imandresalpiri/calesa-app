// Los datos con que se llena un arte al compartir un vehículo **sin cotización**: todos reales, leídos con la sesión de quien pide (la RLS y el Modo Live). El vehículo
// con la ficha de su origen y sus fotos, el asesor (quien comparte) y la empresa; sin cotización ni cliente (el arte y el texto saltan lo que los nombra).
//
// `null` si el vehículo ya no se ve; sin lo común del origen o el vehículo por un error de lectura, el fallo.
import 'server-only'
import type { requerirSesion } from '@/modules/equipo'
import type { Vehiculo } from '@/modules/vehiculos'
import { ok, type Resultado } from '@/shared/lib/errores'
import { leerVehiculoDelArte } from '../leer-vehiculo-del-arte'
import { datosParaElPdf, leerLoComunDelPdf, type DatosParaElPdf } from './datos-para-el-pdf'

type Sesion = Awaited<ReturnType<typeof requerirSesion>>

export async function leerDatosDelVehiculoParaCompartir(
  sesion: Sesion,
  { id, origenId }: Pick<Vehiculo, 'id' | 'origenId'>,
): Promise<Resultado<DatosParaElPdf | null>> {
  const [comun, vehiculo] = await Promise.all([
    leerLoComunDelPdf(origenId),
    leerVehiculoDelArte(sesion, { id, origen: origenId, conLeads: false }),
  ])
  if (!comun.ok) {
    return comun
  }
  if (!vehiculo.ok || vehiculo.data === null) {
    return vehiculo.ok ? ok(null) : vehiculo
  }
  const { asesor, empresa } = comun.data.fijos
  return ok(
    datosParaElPdf(comun.data, {
      datos: {
        deEjemplo: false,
        vehiculo: vehiculo.data.respuesta.vehiculo,
        cotizacion: null,
        lead: null,
        asesor,
        empresa,
      },
      fotos: vehiculo.data.fotos,
    }),
  )
}
