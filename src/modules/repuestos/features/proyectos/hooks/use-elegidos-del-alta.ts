'use client'

import type { EstadoDelFormulario } from '../../../entities/proyectos/cliente-del-formulario'
import type { LeadsParaElegir, VehiculosParaElegir } from '../../../entities/proyectos/elegibles'
import { useDetalleDelElegido } from './use-detalle-del-elegido'
import { useVehiculosConProyecto } from './use-vehiculos-con-proyecto'

// De dónde salen las listas del alta. Estables.
export type FuentesDelAlta = { vehiculos: VehiculosParaElegir; leads: LeadsParaElegir }

// Lo elegido en cada lista y lo que se sabe de ello además de su nombre. Sin `leads.ver` no se lee nada de leads.
export function useElegidosDelAlta(
  valores: EstadoDelFormulario,
  fuentes: FuentesDelAlta,
  puedeVerLeads: boolean,
) {
  const vehiculos = useVehiculosConProyecto(fuentes.vehiculos)
  const detalleDelVehiculo = useDetalleDelElegido(
    valores.origen === 'vehiculo' ? valores.vehiculoId : '',
    vehiculos.leerUno,
  )
  const detalleDelLead = useDetalleDelElegido(
    puedeVerLeads ? valores.leadId : '',
    fuentes.leads.leerUno,
  )
  return {
    vehiculos,
    detalleDelVehiculo,
    detalleDelLead,
    vehiculo:
      valores.vehiculoId === '' ? null : { id: valores.vehiculoId, titulo: valores.vehiculoTitulo },
    cliente: valores.leadId === '' ? null : { id: valores.leadId, titulo: valores.leadTitulo },
  }
}
