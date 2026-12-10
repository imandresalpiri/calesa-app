// El layout activo de un origen, leído desde el navegador con la sesión de quien mira: lo que pide el alta de un vehículo abierta desde la hoja de cotizar.
// Va por el navegador y no por la página porque la hoja no tiene que cargar el layout (un origen de subasta tiene 106 campos, ≈ 69 KB sin comprimir en
// su documento) en cada apertura, se abra o no el alta. Cualquier cuenta lee el layout (como `getLayout`); sólo los activos: el alta no usa los apagados.
// Trae además los datos clave del origen ya resueltos (los pide la ficha completa de un vehículo), con los campos que ya leyó.
import { z } from 'zod'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/browser'
import { COLUMNAS_DE_CAMPO, camposDesde, type CampoDeLayout } from '../../entities/campo'
import { categoriasDesde, type Categoria } from '../../entities/categoria'
import {
  datosClaveDesde,
  resolverDatosClave,
  type DatoClaveResuelto,
} from '../../entities/datos-clave'
import { TIPOS_DE_ORIGEN } from '../../entities/origen'

export type LayoutActivo = {
  campos: CampoDeLayout[]
  categorias: Categoria[]
  datosClave: DatoClaveResuelto[]
}

const esquemaDelOrigen = z.object({ tipo: z.enum(TIPOS_DE_ORIGEN), datos_clave: z.unknown() })

export async function leerLayoutActivo(origenId: string): Promise<Resultado<LayoutActivo>> {
  const supabase = createClient()
  const [campos, categorias, origen] = await Promise.all([
    supabase
      .from('origenes_campos')
      .select(COLUMNAS_DE_CAMPO)
      .eq('origen_id', origenId)
      .eq('activo', true),
    supabase.from('categorias').select('*').eq('origen_id', origenId).eq('activa', true),
    // origenes_pkey
    supabase.from('origenes').select('tipo, datos_clave').eq('id', origenId).limit(1).maybeSingle(),
  ])
  if (campos.error) {
    return { ok: false, error: errorDePostgrest(campos.error) }
  }
  if (categorias.error) {
    return { ok: false, error: errorDePostgrest(categorias.error) }
  }
  if (origen.error) {
    return { ok: false, error: errorDePostgrest(origen.error) }
  }
  if (!origen.data) {
    return fallo('no_encontrado', 'Ese origen ya no existe.')
  }
  try {
    const { tipo, datos_clave } = esquemaDelOrigen.parse(origen.data)
    const activos = camposDesde(campos.data)
    return ok({
      campos: activos,
      categorias: categoriasDesde(categorias.data, null),
      datosClave: resolverDatosClave(tipo, datosClaveDesde(datos_clave), activos),
    })
  } catch {
    return fallo('inesperado', 'No se pudo leer el formulario del origen.')
  }
}
