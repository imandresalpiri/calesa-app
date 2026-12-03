import { leerAjustes } from '@/modules/empresa'
import { telefonoParaMostrar } from '@/modules/leads'
import { leerTelefonosDelCliente } from '@/modules/logistica'
import {
  TelefonosDelCliente,
  type EstadoDeTelefonosDelCliente,
} from '@/modules/logistica/pantallas/unidad-pagina'

// Los teléfonos del cliente del vehículo, tras su `Suspense` en la cabecera: los lee `logistica` (sólo por la RPC) y cada número se muestra con el
// código de país de la empresa (`leads`; `logistica` no depende de `leads`). Nada que mostrar (la base dice null): nada. Un fallo de la lectura
// deja el bloque en error con «Reintentar»; sin los ajustes, el número va con «+» y sin partir. `abreLaFicha`: quien mira tiene `logistica.cliente.ver` en el
// origen; el nombre y el número enlazan a la ficha del cliente.
export async function TelefonosDelClienteDeLaUnidad({
  id,
  abreLaFicha,
}: {
  id: string
  abreLaFicha: boolean
}) {
  const [leido, ajustes] = await Promise.all([leerTelefonosDelCliente(id), leerAjustes()])
  if (leido.ok && leido.data === null) return null
  const cc = ajustes.ok ? ajustes.data.ajustes.telefonoCc : null
  return <TelefonosDelCliente estado={estadoDe(leido, cc, abreLaFicha)} />
}

function estadoDe(
  leido: Awaited<ReturnType<typeof leerTelefonosDelCliente>>,
  cc: string | null,
  abreLaFicha: boolean,
): EstadoDeTelefonosDelCliente {
  if (!leido.ok || leido.data === null) return { tipo: 'error' }
  const datos = leido.data
  if (datos.estado !== 'cliente') return { tipo: datos.estado }
  return {
    tipo: 'cliente',
    nombre: datos.nombre,
    leadId: abreLaFicha ? (datos.lead_id ?? null) : null,
    telefonos: datos.telefonos.map((telefono) => ({
      ...telefono,
      mostrado: telefonoParaMostrar(telefono.numero, cc),
    })),
  }
}
