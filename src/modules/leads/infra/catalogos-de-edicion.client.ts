// Lo que «Editar lead» necesita y la ficha no manda: el layout de campos, los orígenes y tipos de lead (también los apagados: el lead que
// conserva uno lo sigue nombrando y el formulario lo ofrece marcado) y el acomodo de las tarjetas, el mismo de «Nuevo lead»
// (`ajustes_leads.alta_acomodo`; `lead_alta_contexto()` pide `leads.crear` y editar no). Se leen en el navegador, con la sesión de quien mira,
// cuando el modal se abre: hasta 100 orígenes, 100 tipos y todos los campos del layout viajaban con el documento de la ficha en
// cada visita, la use o no (`docs/RENDIMIENTO.md`). Es lo mismo que lee el servidor (`leads_campos` y `leads_catalogos()`):
// la RLS de las dos tablas la lee toda sesión y qué recibe de cada lead lo decide la base.
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/browser'
import { COLUMNAS_DE_CAMPO_DE_LEAD, camposDeLeadDesde, type CampoDeLead } from '../entities/campo'
import type { LecturaDelAcomodo } from '../entities/acomodo-del-alta'
import { catalogosDeLeadDesde, type CatalogosDeLead } from '../entities/catalogos'
import { acomodoDelContexto } from '../entities/validar-el-acomodo'

export type CatalogosDeEdicion = CatalogosDeLead & {
  campos: CampoDeLead[]
  acomodo: LecturaDelAcomodo
}

export async function leerCatalogosDeEdicion(): Promise<Resultado<CatalogosDeEdicion>> {
  const supabase = createClient()
  const [campos, catalogos, ajustes] = await Promise.all([
    supabase.from('leads_campos').select(COLUMNAS_DE_CAMPO_DE_LEAD),
    supabase.rpc('leads_catalogos'),
    // La fila única, por la PK (`ajustes_leads_pkey`).
    supabase.from('ajustes_leads').select('acomodo:alta_acomodo').eq('id', 1).limit(1),
  ])
  if (campos.error) {
    return { ok: false, error: errorDePostgrest(campos.error) }
  }
  if (catalogos.error) {
    return { ok: false, error: errorDePostgrest(catalogos.error) }
  }
  if (ajustes.error) {
    return { ok: false, error: errorDePostgrest(ajustes.error) }
  }
  const desde = catalogosDeLeadDesde(catalogos.data)
  return desde
    ? ok({
        campos: camposDeLeadDesde(campos.data),
        acomodo: acomodoDelContexto(ajustes.data[0]),
        ...desde,
      })
    : fallo(
        'inesperado',
        'No pudimos leer los orígenes y los tipos de lead. Recarga e intenta de nuevo.',
      )
}
