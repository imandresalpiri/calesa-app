import { CLAVE_DE_LEAD } from '@/modules/cotizaciones'
import { barraDelClienteEnElLive, type EstadoDelLive } from '@/modules/equipo'
import { leerClienteElegido, leerNombresDeLeads, type ClienteElegido } from '@/modules/leads'
import { datosO } from '@/shared/lib/errores'
import { SIN_NUMEROS } from '@/shared/lib/numeros-de-lead'
import { puede, type Permisos } from '@/shared/lib/permisos'

// El paso «Cliente» de una hoja (la nueva y la de una preventa guardada): el lead que se lee para él y lo que quien mira puede hacer en su panel.
type Quien = { permisos: Permisos; live: EstadoDelLive }

// El lead de la URL (o el guardado) para la barra del cliente (4.14-3b), con la sesión de quien mira: null si no vino, si quien mira no ve los leads o si la lectura no lo
// encontró (no existe, está en la papelera o no se ve: la hoja y las pestañas de origen lo sueltan, y guardar pide elegir otro). Un error de la lectura sube al
// `error.tsx`: no es «no se ve». Con el Modo Live que oculta los clientes, null sin leer; con «Sólo nombres», sólo su nombre (sin tipo ni números).
export async function clienteDeLaUrl(
  quien: Quien,
  id: string | null,
): Promise<ClienteElegido | null> {
  const enElLive = barraDelClienteEnElLive(quien.live)
  if (id === null || enElLive === 'apagado') {
    return null
  }
  if (enElLive === 'nombres') {
    const nombre = datosO(await leerNombresDeLeads([id])).get(id)
    return nombre === undefined ? null : { id, nombre, tipoId: null, numeros: SIN_NUMEROS }
  }
  return puede(quien.permisos, 'leads.ver') ? datosO(await leerClienteElegido(id)) : null
}

// Lo que la barra del cliente ofrece a quien mira. Con el Modo Live, como dice su ajuste: apagada con los clientes ocultos; con «Sólo nombres», el panel busca por nombre
// (con el Live encendido, `leads.ver` no llega en `permisos`).
export function barraDelCliente({ permisos, live }: Quien) {
  const enElLive = barraDelClienteEnElLive(live)
  return {
    enElLive,
    puedeVer: puede(permisos, 'leads.ver') || enElLive === 'nombres',
    numeroGlobal: puede(permisos, 'leads.numero_global.ver'),
    puedeCrear: puede(permisos, 'leads.crear'),
    claveDeLaUrl: CLAVE_DE_LEAD,
  }
}
