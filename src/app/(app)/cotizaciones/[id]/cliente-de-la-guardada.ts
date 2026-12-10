import { cambioDeVehiculo, leadParaGuardar } from '@/modules/cotizaciones'
import type { EstadoDelLive } from '@/modules/equipo'
import type { ClienteElegido } from '@/modules/leads'
import type { Permisos } from '@/shared/lib/permisos'
import { barraDelCliente, clienteDeLaUrl } from '../cliente-de-la-hoja'

type Guardada = {
  cotizacion: { clase: 'preventa' | 'final'; leadId: string | null }
  puedeGuardar: boolean
}

export type LoDelCliente = {
  // El de la barra: el elegido para ponerlo o cambiarlo, o el guardado; nulo si no tiene o quien mira no lo ve.
  elegido: ClienteElegido | null
  // El que «Guardar» pondría (`?lead=`); nulo = no se toca. Uno que no se puede ver no cuenta.
  nuevo: string | null
}

// El paso «Cliente» de una guardada: nulo si quien mira no lo puede cambiar (una final, una hermana abierta sola, quien sólo la ve o no ve los leads): sólo se muestra.
export async function leerLoDelCliente(
  sesion: { permisos: Permisos; live: EstadoDelLive },
  hoja: Guardada,
  de: { leadDeLaUrl: string | null; hermanaSola: boolean },
): Promise<LoDelCliente | null> {
  const cambio = cambioDeVehiculo({
    clase: hoja.cotizacion.clase,
    puedeGuardar: hoja.puedeGuardar,
    hermanaSola: de.hermanaSola,
  })
  const { enElLive, puedeVer } = barraDelCliente(sesion)
  if (cambio !== 'elige' || enElLive === 'apagado' || !puedeVer) {
    return null
  }
  const nuevo = await clienteDeLaUrl(
    sesion,
    leadParaGuardar(hoja.cotizacion, cambio, de.leadDeLaUrl),
  )
  return nuevo === null
    ? { elegido: await clienteDeLaUrl(sesion, hoja.cotizacion.leadId), nuevo: null }
    : { elegido: nuevo, nuevo: nuevo.id }
}
