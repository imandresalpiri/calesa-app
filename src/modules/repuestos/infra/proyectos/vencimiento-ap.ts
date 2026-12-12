import 'server-only'
import { z } from 'zod'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { createClient } from '@/shared/lib/supabase/server'
import { NO_SE_LEYO_EL_PROYECTO } from '../../entities/proyectos/errores'
import {
  rechazoDelVencimientoAp,
  type PedidoDelVencimientoAp,
  type VencimientoAp,
} from '../../entities/proyectos/vencimiento-ap'

// El vencimiento AP de un proyecto, sólo por RPC (`repuesto_proyecto_ap_guardar`): pide `repuestos.editar` y `repuestos.ver`, el proyecto vivo y abierto y la versión que se vio
// (`PT409` si otra persona lo cambió). El mismo día no escribe y devuelve la versión de siempre.
const esquema = z.object({
  id: z.guid(),
  actualizado_en: z.string(),
  ap_vence_el: z.iso.date().nullable(),
})

// Los tipos generados no dicen que un `date` acepta nulo: el `null` va igual (vacía el día).
const nuloParaLaBase = (valor: string | null) => valor as string

export async function guardarVencimientoAp({
  proyectoId,
  apVenceEl,
  actualizadoEn,
}: PedidoDelVencimientoAp): Promise<ResultadoDeAccion<VencimientoAp>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('repuesto_proyecto_ap_guardar', {
    p_proyecto: proyectoId,
    p_ap_vence_el: nuloParaLaBase(apVenceEl),
    p_actualizado_en_esperado: actualizadoEn,
  })
  if (error) {
    return rechazoDelVencimientoAp(error)
  }
  const leido = esquema.safeParse(data)
  if (!leido.success) {
    return { ok: false, error: { codigo: 'inesperado', mensaje: NO_SE_LEYO_EL_PROYECTO } }
  }
  return {
    ok: true,
    data: {
      id: leido.data.id,
      actualizadoEn: leido.data.actualizado_en,
      apVenceEl: leido.data.ap_vence_el,
    },
  }
}
