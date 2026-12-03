// De dónde salen las listas de «Nuevo proyecto»: los vehículos (`vehiculos`) y los leads (`leads`) que quien mira ve, en la forma que `repuestos` dibuja. Lo
// compone `src/app` porque `repuestos` no importa otros módulos. Sólo llega con el formulario (`diferido()`).
import { interpretarBusqueda } from '@/modules/leads/client'
import {
  leadsParaElegir,
  leadsParaElegirPorIds,
  type LeadParaElegir,
} from '@/modules/leads/pantallas/proyecto-de-repuestos'
import type {
  FuentesDelAlta,
  LeadElegible,
  LectorDelLeadDelVehiculo,
  VehiculoElegible,
} from '@/modules/repuestos/pantallas/proyectos-nuevo'
import {
  leerLeadVinculado,
  vehiculoParaElegir,
  vehiculosParaElegir,
  type VehiculoParaElegir,
} from '@/modules/vehiculos/pantallas/proyecto-de-repuestos'
import { ok } from '@/shared/lib/errores'

export type LeadsDeQuienMira = {
  // `leads.ver`, si su alcance es «todos» y `leads.numero_global.ver`.
  ve: boolean
  todos: boolean
  numeroGlobal: boolean
}

const SIN_NOMBRE = 'Sin nombre'

function leadElegible(lead: LeadParaElegir): LeadElegible {
  return { ...lead, nombre: lead.nombre.trim() || SIN_NOMBRE }
}

// Cada vehículo con el nombre de su lead vinculado, sólo si quien mira lo ve. Es un dato de apoyo: si no llega, la fila se elige igual.
async function conClientes(
  vehiculos: readonly VehiculoParaElegir[],
  ve: boolean,
): Promise<VehiculoElegible[]> {
  const ids = ve ? [...new Set(vehiculos.flatMap((v) => (v.leadId ? [v.leadId] : [])))] : []
  const leidos = await leadsParaElegirPorIds(ids)
  const nombres = new Map(
    leidos.ok ? leidos.data.map((lead) => [lead.id, leadElegible(lead).nombre]) : [],
  )
  return vehiculos.map(({ leadId, creadoEn: _alta, ...v }) => ({
    ...v,
    cliente: (leadId && nombres.get(leadId)) || null,
  }))
}

export function fuentesDelAlta({ ve, todos, numeroGlobal }: LeadsDeQuienMira): FuentesDelAlta {
  return {
    vehiculos: {
      // Un número solo («#12») busca leads y cotizaciones, nunca vehículos: para un vehículo hace falta texto.
      interpretar: (texto) => {
        const buscado = interpretarBusqueda(texto)
        return buscado === null || buscado.soloNumero ? null : buscado.texto
      },
      leer: async (pedido) => {
        const leidos = await vehiculosParaElegir(pedido)
        return leidos.ok
          ? ok({ hayMas: leidos.data.hayMas, filas: await conClientes(leidos.data.filas, ve) })
          : leidos
      },
      leerUno: async (id) => {
        const leido = await vehiculoParaElegir(id)
        if (!leido.ok) return leido
        if (leido.data === null) return ok(null)
        const [vehiculo] = await conClientes([leido.data], ve)
        return ok(vehiculo ?? null)
      },
    },
    leads: {
      interpretar: (texto) => (interpretarBusqueda(texto) === null ? null : texto.trim()),
      leer: async ({ texto, signal }) => {
        const leidos = await leadsParaElegir({
          texto,
          signal,
          todos,
          conNumeroGlobal: numeroGlobal,
        })
        return leidos.ok
          ? ok({ hayMas: leidos.data.hayMas, filas: leidos.data.filas.map(leadElegible) })
          : leidos
      },
      leerUno: async (id) => {
        const leidos = await leadsParaElegirPorIds([id], { conAsesor: true })
        if (!leidos.ok) return leidos
        const [lead] = leidos.data
        return ok(lead ? leadElegible(lead) : null)
      },
    },
  }
}

// El lead vinculado al vehículo, como lo nombra el formulario. Estable (de módulo): el formulario lo usa como dependencia de su lectura.
export const leerLeadDelVehiculo: LectorDelLeadDelVehiculo = async (vehiculoId) => {
  const leido = await leerLeadVinculado(vehiculoId)
  if (!leido.ok) {
    return leido
  }
  return ok(
    leido.data === null ? null : { id: leido.data.id, titulo: leido.data.nombre || SIN_NOMBRE },
  )
}
