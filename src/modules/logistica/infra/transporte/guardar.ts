import 'server-only'
import { z } from 'zod'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { createClient } from '@/shared/lib/supabase/server'
import type {
  RepositorioDeTransporte,
  SeguimientoDelVehiculo,
  TransporteGuardado,
} from '../../entities/transporte/repositorio-de-transporte'
import { falloDeLaBase, inesperado, nuloParaLaBase } from './rpc'

// El transporte se escribe sólo por RPC (6.07-1: `transporte_guardar`), con el cliente de quien pide: la base exige `logistica.transporte.editar` del origen y las versiones (la fila,
// su embarque y su contenedor). Una versión nula crea (si ya existía, `PT409`); la clave ausente de `cambios` no cambia y `null` vacía.
const esquemaDeGuardado = z.object({
  id: z.guid(),
  actualizado_en: z.string(),
  sin_cambios: z.boolean().optional(),
})

function respuesta(datos: unknown): ResultadoDeAccion<TransporteGuardado> {
  const leido = esquemaDeGuardado.safeParse(datos)
  return leido.success
    ? {
        ok: true,
        data: {
          id: leido.data.id,
          actualizadoEn: leido.data.actualizado_en,
          sinCambios: leido.data.sin_cambios === true,
        },
      }
    : inesperado()
}

// `transporte_seguir_al_vehiculo`: sin transporte y sin seguir, la fila no se crea (id y versión nulos).
const esquemaDelSeguimiento = z.object({
  id: z.guid().nullable(),
  actualizado_en: z.string().nullable(),
  sin_cambios: z.boolean(),
})

function seguimiento(datos: unknown): ResultadoDeAccion<SeguimientoDelVehiculo> {
  const leido = esquemaDelSeguimiento.safeParse(datos)
  return leido.success
    ? {
        ok: true,
        data: {
          id: leido.data.id,
          actualizadoEn: leido.data.actualizado_en,
          sinCambios: leido.data.sin_cambios,
        },
      }
    : inesperado()
}

export const transporteSupabase: RepositorioDeTransporte = {
  guardar: async (p) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('transporte_guardar', {
      p_vehiculo: nuloParaLaBase(p.unidad.tipo === 'vehiculo' ? p.unidad.id : null),
      p_repuesto: nuloParaLaBase(p.unidad.tipo === 'repuesto' ? p.unidad.id : null),
      p_actualizado_en_esperado: nuloParaLaBase(p.actualizadoEnEsperado),
      p_embarque_esperado: nuloParaLaBase(p.embarqueEsperado),
      p_contenedor_esperado: nuloParaLaBase(p.contenedorEsperado),
      p_cambios: p.cambios,
    })
    return error ? falloDeLaBase(error) : respuesta(data)
  },
  // Pide `repuestos.editar` del ítem y la regla `transporte` del flujo; un proyecto sin vehículo es 23514 (`sigue_al_vehiculo`), con su texto.
  seguirAlVehiculo: async (p) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('transporte_seguir_al_vehiculo', {
      p_repuesto: p.repuestoId,
      p_sigue: p.sigue,
      p_actualizado_en_esperado: nuloParaLaBase(p.actualizadoEnEsperado),
    })
    return error ? falloDeLaBase(error) : seguimiento(data)
  },
}
