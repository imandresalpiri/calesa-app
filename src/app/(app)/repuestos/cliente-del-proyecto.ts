import { puede } from '@/modules/equipo'
import {
  leerFichaPorTrabajo,
  leerLeadParaEnlazar,
  telefonoParaMostrar,
  type LeadParaEnlazar,
} from '@/modules/leads'
import {
  clienteDeLaCabecera,
  type ClienteDeLaCabecera,
  type LeadDeLaCabecera,
  type ProyectoDetallado,
} from '@/modules/repuestos'
import { datosO } from '@/shared/lib/errores'
import type { Permisos } from '@/shared/lib/permisos'

// El cliente de un proyecto para quien mira: la cabecera de `/repuestos/<id>`, la tarjeta «Vehículo y cliente» del panel del ítem y la cabecera de sus
// cotizaciones. El lead se lee sólo si lo hay y con `leads.ver` (de `leads_vista`: su teléfono llega enmascarado fuera de la cartera, como en su ficha). Con el
// proyecto abierto y `repuestos.cliente.ver`, si el lead no llegó o se ve fuera de la cartera, se lee la ficha del cliente por trabajo (docs/GLOSARIO.md), que da
// el teléfono completo. Una lectura que falla sube al `error.tsx`.
export async function leerClienteDelProyecto(
  proyecto: Pick<ProyectoDetallado, 'leadId' | 'clienteNombre' | 'clienteTelefono' | 'cerradoEn'>,
  permisos: Permisos,
): Promise<ClienteDeLaCabecera> {
  const { leadId, clienteNombre, clienteTelefono, cerradoEn } = proyecto
  const lead =
    leadId !== null && puede(permisos, 'leads.ver')
      ? datosO(await leerLeadParaEnlazar(leadId))
      : null
  const porTrabajo =
    leadId !== null &&
    (lead === null || !lead.enCartera) &&
    cerradoEn === null &&
    puede(permisos, 'repuestos.cliente.ver')
      ? await porSuTrabajo(leadId)
      : null
  return clienteDeLaCabecera({
    leadId,
    clienteNombre,
    clienteTelefono,
    lead: lead === null ? null : delLead(lead),
    porTrabajo,
  })
}

const conCodigo = (numero: string | null, cc: string | null) =>
  numero === null || numero === '' ? null : telefonoParaMostrar(numero, cc)

function delLead(lead: LeadParaEnlazar): LeadDeLaCabecera {
  return {
    id: lead.id,
    nombre: lead.nombre,
    numeros: lead.numeros,
    enCartera: lead.enCartera,
    telefono: conCodigo(lead.telefono, lead.telefonoCc),
  }
}

// La lectura trae todo el lead: de aquí sólo salen el id, el nombre y el teléfono, lo que la cabecera dice.
async function porSuTrabajo(leadId: string) {
  const ficha = datosO(await leerFichaPorTrabajo(leadId))
  return ficha?.estado === 'lead'
    ? {
        estado: ficha.estado,
        id: ficha.id,
        nombre: ficha.nombre,
        telefono: conCodigo(ficha.telefono, ficha.telefonoCc),
      }
    : ficha
}
