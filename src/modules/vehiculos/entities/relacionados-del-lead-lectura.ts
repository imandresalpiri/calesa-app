// Lo que devuelven `lead_relacionados()` y `lead_relacionados_pagina()` (los vehículos de un lead), pasado por Zod y vuelto los tipos de `relacionados.ts`, con
// las piezas de `relacionados-lectura.ts`. Una forma rota da `null`: la pantalla dice «No pudimos cargar los relacionados» en vez de caerse.
import { z } from 'zod'
import {
  TOPE_DEL_CONTEO_DE_RELACIONADOS,
  type PaginaDeRelacionados,
  type RelacionadosDelLead,
  type TipoDeRelacion,
  type VehiculoRelacionado,
} from './relacionados'
import {
  corte,
  filasDe,
  grupoCrudo,
  grupoDe,
  grupoDeCotizados,
  propio,
} from './relacionados-lectura'
import { esquemaDeSituacion } from './situacion'

const vehiculo = z.object({
  id: z.guid(),
  numero: z.number(),
  titulo: z.string(),
  actualizado_en: z.string(),
  origen_id: z.guid(),
  origen_nombre: z.string().nullable(),
  portada: z.string().nullable(),
  situacion: esquemaDeSituacion,
  fase: z.object({ nombre: z.string(), color: z.string() }).nullable(),
  editable: z.boolean(),
})

const filaDeVehiculo = vehiculo.extend(propio)

function vehiculoDesde(crudo: z.infer<typeof vehiculo>): VehiculoRelacionado {
  return {
    vehiculoId: crudo.id,
    numero: crudo.numero,
    titulo: crudo.titulo,
    actualizadoEn: crudo.actualizado_en,
    origenId: crudo.origen_id,
    origenNombre: crudo.origen_nombre,
    portada: crudo.portada,
    situacion: crudo.situacion,
    fase: crudo.fase,
    editable: crudo.editable,
  }
}

const delLead = z.object({
  puedo_actuar: z.boolean(),
  vinculados: grupoCrudo(filaDeVehiculo),
  interesados: grupoCrudo(filaDeVehiculo),
  cotizados: grupoDeCotizados(filaDeVehiculo).nullable(),
})

type FilaDeVehiculoCruda = z.infer<typeof filaDeVehiculo>

// `lead_relacionados(p_lead, p_primeros, p_texto)`. Con término, la base lee ventanas de `TOPE_DEL_CONTEO_EN_LA_BUSQUEDA + 1` y el conteo se acota a ese
// `tope` («10+»).
export function relacionadosDelLeadDesde(
  leadId: string,
  crudo: unknown,
  tope: number = TOPE_DEL_CONTEO_DE_RELACIONADOS,
): RelacionadosDelLead | null {
  const leido = delLead.safeParse(crudo)
  if (!leido.success) {
    return null
  }
  const { vinculados, interesados, cotizados } = leido.data
  const deVehiculo = (fila: FilaDeVehiculoCruda) => vehiculoDesde(fila)
  const vinculado = grupoDe('vinculado', vinculados, deVehiculo, tope)
  const interesado = grupoDe('interesado', interesados, deVehiculo, tope)
  const cotizado = cotizados ? grupoDe('cotizado', cotizados, deVehiculo, tope) : null
  if (!vinculado || !interesado || (cotizados && !cotizado)) {
    return null
  }
  return {
    leadId,
    puedoActuar: leido.data.puedo_actuar,
    grupos: { vinculado, interesado, cotizado },
  }
}

const paginaDeVehiculos = z.object({
  filas: z.array(filaDeVehiculo),
  cortada: z.boolean(),
  siguiente: corte,
})

// `lead_relacionados_pagina()`: vehículos.
export function paginaDeVehiculosDesde(
  tipo: TipoDeRelacion,
  crudo: unknown,
): PaginaDeRelacionados<VehiculoRelacionado> | null {
  const leida = paginaDeVehiculos.safeParse(crudo)
  const filas = leida.success
    ? filasDe(tipo, leida.data.filas, (fila: FilaDeVehiculoCruda) => vehiculoDesde(fila))
    : null
  return leida.success && filas
    ? { filas, cortada: leida.data.cortada, siguiente: leida.data.siguiente ?? null }
    : null
}
