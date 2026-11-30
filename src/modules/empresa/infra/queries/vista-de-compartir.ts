import 'server-only'
import { cache } from 'react'
import { esVistaDeCompartir } from '@/shared/lib/vista-de-compartir'
import { createClient } from '@/shared/lib/supabase/server'
import type { LectorDeVistaDeCompartir } from '../../entities/repositorios'

// La vista por defecto de compartir de la empresa, para mostrarla en `/perfil` («La de la empresa (Imagen)»). La lee cualquier cuenta con
// sesión; una fila por la PK (`ajustes_empresa_pkey`, id = 1). Si no se puede leer, nula: el perfil dice «La de la empresa» sin nombrarla.
export const getVistaDeCompartir: LectorDeVistaDeCompartir = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('ajustes_empresa')
    .select('compartir_vista')
    .eq('id', 1)
    .limit(1)
    .maybeSingle()
  if (error || !data) {
    console.error('No se pudo leer la vista por defecto de compartir', error)
    return null
  }
  return esVistaDeCompartir(data.compartir_vista) ? data.compartir_vista : null
})
