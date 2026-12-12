import 'server-only'
import { fallo, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { tablaDeAyudaDesde } from '../../entities/cotizador/ayuda'
import { rechazoDeAyuda } from '../../entities/cotizador/errores-de-ayuda'
import { NO_SE_LEYO_LA_RESPUESTA } from '../../entities/cotizador/errores-de-cotizacion'
import type { RepositorioDeAyuda } from '../../entities/cotizador/repositorio'

// Guardar y mover una tabla de ayuda al cotizar sólo por RPC (`repuestos_cotizador_ayuda_guardar|mover`), con el cliente de quien pide: la base vuelve
// a exigir `repuestos.configurar`, la versión (PT409), los topes y cada campo. `actualizadoEn` viaja como el texto que dio la base, nunca por `Date`.
// Con la versión nula, la RPC crea: el tipo generado no admite nulo (`timestamptz` sin default), la base sí.
const ESPERADA_NULA = null as unknown as string

export const ayudaSupabase: RepositorioDeAyuda = {
  guardar: async ({ id, moneda, titulo, activa, filas, actualizadoEn }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('repuestos_cotizador_ayuda_guardar', {
      p_id: id,
      p_moneda: moneda,
      p_titulo: titulo,
      p_activa: activa,
      p_filas: filas.map((f) => ({ texto: f.texto, monto: f.monto, hasta: f.hasta })),
      p_actualizado_en_esperado: actualizadoEn ?? ESPERADA_NULA,
    })
    if (error) return rechazoDeAyuda(error)
    const tabla = tablaDeAyudaDesde(data)
    return tabla ? ok(tabla) : fallo('inesperado', NO_SE_LEYO_LA_RESPUESTA)
  },
  mover: async ({ id, hacia, actualizadoEn }) => {
    const supabase = await createClient()
    const { error } = await supabase.rpc('repuestos_cotizador_ayuda_mover', {
      p_id: id,
      p_hacia: hacia,
      p_actualizado_en_esperado: actualizadoEn,
    })
    return error ? rechazoDeAyuda(error) : ok(undefined)
  },
}
