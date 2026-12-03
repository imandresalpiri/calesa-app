import { puede } from '@/modules/equipo'
import { leerFichaPorTrabajo, leerLeadParaEnlazar } from '@/modules/leads'
import {
  clienteDeLaCabecera,
  type ClienteDeLaCabecera,
  type ProyectoDetallado,
} from '@/modules/repuestos'
import { datosO } from '@/shared/lib/errores'
import type { Permisos } from '@/shared/lib/permisos'

// El cliente de un proyecto para quien mira: la cabecera de `/repuestos/<id>`, la tarjeta «Vehículo y cliente» del panel del ítem y la cabecera de sus
// cotizaciones. El lead se lee sólo si lo hay y con `leads.ver`; si no llegó y el proyecto está abierto, con `repuestos.cliente.ver` se intenta la ficha del
// cliente por trabajo (docs/GLOSARIO.md). Una lectura que falla sube al `error.tsx`.
export async function leerClienteDelProyecto(
  proyecto: Pick<ProyectoDetallado, 'leadId' | 'clienteNombre' | 'cerradoEn'>,
  permisos: Permisos,
): Promise<ClienteDeLaCabecera> {
  const { leadId, clienteNombre, cerradoEn } = proyecto
  const lead =
    leadId !== null && puede(permisos, 'leads.ver')
      ? datosO(await leerLeadParaEnlazar(leadId))
      : null
  const porTrabajo =
    leadId !== null &&
    lead === null &&
    cerradoEn === null &&
    puede(permisos, 'repuestos.cliente.ver')
      ? await porSuTrabajo(leadId)
      : null
  return clienteDeLaCabecera({ leadId, clienteNombre, lead, porTrabajo })
}

// La lectura trae los teléfonos completos: de aquí sólo salen el id y el nombre, lo que hace falta para enlazar.
async function porSuTrabajo(leadId: string) {
  const ficha = datosO(await leerFichaPorTrabajo(leadId))
  return ficha?.estado === 'lead'
    ? { estado: ficha.estado, id: ficha.id, nombre: ficha.nombre }
    : ficha
}
