// Las cotizaciones de la ficha del lead desde el navegador, con la sesión de quien mira: las últimas `TARJETAS_EN_LA_FICHA` por `cotizaciones_listado(p_lead)` (invocadora: la RLS decide;
// por `cotizaciones_lead_creado_idx`, una de más para saber si hay otras) y, en paralelo y sólo de esas, quién hizo cada una (`perfiles` por la PK), el nombre de su modo
// (`cotizaciones_modos_de()`) y cuáles son la aprobada de su vehículo (`cotizaciones_aprobadas` por `cotizacion_id`). Sin cursor: «Ver más» va al listado filtrado.
// Sin texto, además, sus destacadas (`cotizaciones_destacadas_del_lead()`: las finales y las aprobadas, aunque sean anteriores a las diez), que van delante; si esa lectura
// falla, falla la fila (sin ellas mostraría otra cosa como si no hubiera final).
// Con `texto` (la lupa del bloque, `?buscar_cotizaciones=`), las que coinciden por número, título o vehículo: `cotizaciones_buscar(p_lead)`, su ruta dentro de un lead
// (el mismo índice, el mismo tamaño y la misma fila de más).
import { z } from 'zod'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { textoDeLaLectura } from '@/shared/lib/filtros/busqueda-en-un-bloque'
import { TARJETAS_EN_LA_FICHA } from '@/shared/lib/paginacion'
import { createClient } from '@/shared/lib/supabase/browser'
import { filasDeLaFichaDelLead } from '../../entities/listado/destacadas-del-lead'
import {
  esFinalVigente,
  tarjetasALaVista,
  type DatosDeLaTarjeta,
} from '../../entities/tarjetas-de-la-ficha'
import type { FilaDelListado } from '../../entities/listado/listado'
import { esquemaDeFila, filaDesde } from './fila-del-listado'
import { leerAutoresYModos } from './grupo-del-listado.client'

const NO_PUDIMOS = 'No pudimos cargar las cotizaciones.'
const esquemaDeAprobadas = z.array(z.object({ cotizacion_id: z.guid() }))
const esquemaDeDestacadas = z.array(esquemaDeFila.extend({ aprobada: z.boolean() }))

// `finales`: las finales vigentes leídas (acotadas), para «+N finales»; con la lupa, cero.
export type TarjetasDelLead = { filas: DatosDeLaTarjeta[]; hayMas: boolean; finales: number }

type Supabase = ReturnType<typeof createClient>

// Las de la ficha, o las que coinciden con el texto: cada lectura con su RPC.
function leerLasFilas(supabase: Supabase, leadId: string, texto: string | undefined) {
  return texto === undefined
    ? supabase.rpc('cotizaciones_listado', { p_tamano: TARJETAS_EN_LA_FICHA, p_lead: leadId })
    : supabase.rpc('cotizaciones_buscar', {
        p_texto: texto,
        p_tamano: TARJETAS_EN_LA_FICHA,
        p_lead: leadId,
      })
}

// Las destacadas del lead; con la lupa no se piden: lo que se ve es lo que coincide.
function leerLasDestacadas(supabase: Supabase, leadId: string, texto: string | undefined) {
  return texto === undefined
    ? supabase.rpc('cotizaciones_destacadas_del_lead', {
        p_lead: leadId,
        p_tamano: TARJETAS_EN_LA_FICHA,
      })
    : Promise.resolve({ data: [], error: null })
}

type Leidas = {
  listado: z.infer<typeof esquemaDeFila>[]
  destacadas: z.infer<typeof esquemaDeDestacadas>
}

// Las dos lecturas, a la vez y validadas.
async function pedirLasFilas(
  supabase: Supabase,
  leadId: string,
  texto: string | undefined,
): Promise<Resultado<Leidas>> {
  const [listado, aparte] = await Promise.all([
    leerLasFilas(supabase, leadId, texto),
    leerLasDestacadas(supabase, leadId, texto),
  ])
  const error = listado.error ?? aparte.error
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const leidas = z.array(esquemaDeFila).safeParse(listado.data)
  const destacadas = esquemaDeDestacadas.safeParse(aparte.data)
  return leidas.success && destacadas.success
    ? ok({ listado: leidas.data, destacadas: destacadas.data })
    : fallo('inesperado', NO_PUDIMOS)
}

export async function leerTarjetasDelLead(
  leadId: string,
  texto?: string | null,
): Promise<Resultado<TarjetasDelLead>> {
  const conTexto = textoDeLaLectura(texto)
  if (!z.guid().safeParse(leadId).success || conTexto === null) {
    return fallo('validacion', NO_PUDIMOS)
  }
  const supabase = createClient()
  const pedidas = await pedirLasFilas(supabase, leadId, conTexto.p_texto)
  if (!pedidas.ok) {
    return pedidas
  }
  const { listado, destacadas } = pedidas.data
  const recientes = listado.slice(0, TARJETAS_EN_LA_FICHA).map(filaDesde)
  const hayOtraPagina = listado.length > TARJETAS_EN_LA_FICHA
  const yaAprobadas = new Set(destacadas.filter((f) => f.aprobada).map((f) => f.id))
  const conAprobada = (fila: FilaDelListado) => ({ ...fila, aprobada: yaAprobadas.has(fila.id) })
  const delante = destacadas.map((f) => conAprobada(filaDesde(f)))
  const alaVista =
    conTexto.p_texto === undefined
      ? filasDeLaFichaDelLead(delante, recientes.map(conAprobada), hayOtraPagina)
      : tarjetasALaVista(recientes.map(conAprobada), hayOtraPagina)
  // Sólo de las que se dibujan: cuáles son la aprobada de su vehículo (las destacadas ya lo traen), quién las hizo y su modo.
  const porMirar = alaVista.filas.filter((f) => !f.aprobada).map((f) => f.id)
  const [{ autores, modos }, aprobadas] = await Promise.all([
    leerAutoresYModos(supabase, alaVista.filas),
    porMirar.length === 0
      ? null
      : supabase
          .from('cotizaciones_aprobadas')
          .select('cotizacion_id')
          .in('cotizacion_id', porMirar)
          .limit(porMirar.length),
  ])
  const lasAprobadas = esquemaDeAprobadas.safeParse(aprobadas?.error ? null : aprobadas?.data)
  const delasRecientes = new Set(
    (lasAprobadas.success ? lasAprobadas.data : []).map((a) => a.cotizacion_id),
  )
  return ok({
    filas: alaVista.filas.map((fila) => ({
      id: fila.id,
      numero: fila.numero,
      titulo: fila.titulo,
      vehiculo: null,
      clase: fila.clase,
      estado: fila.estado,
      aprobada: fila.aprobada || delasRecientes.has(fila.id),
      totalBase: fila.totalBase,
      modo: modos.get(fila.id) ?? null,
      autor: autores.get(fila.creadoPor) ?? 'Sin nombre',
      creadoEn: fila.creadoEn,
      venceEl: fila.venceEl,
      vencida: fila.vencida,
      cliente: null,
      leadId: fila.leadId,
      privada: fila.privada,
    })),
    hayMas: alaVista.hayMas,
    finales: delante.filter(esFinalVigente).length,
  })
}
