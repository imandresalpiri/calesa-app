import 'server-only'
import { ok, type Resultado } from '@/shared/lib/errores'
import { leerAjustesDeLeads, leerLayoutDeLeads } from '../../composicion'
import { campoActivoDelPerfil } from '../../entities/campo-activo-del-alta'
import type { CampoActivoDelPerfil } from '../../entities/campo-activo-del-perfil'

// Lo que `/perfil` dice del campo que abre activo: lo propio (la preferencia, que la página ya trae en la sesión) y lo de la empresa, con sus
// etiquetas. Al documento viajan dos textos; las opciones del selector se leen en el navegador al abrir Preferencias.
export async function leerCampoActivoDelPerfil(
  propio: string | null,
): Promise<Resultado<CampoActivoDelPerfil>> {
  const [ajustes, layout] = await Promise.all([leerAjustesDeLeads(), leerLayoutDeLeads()])
  if (!ajustes.ok) {
    return ajustes
  }
  if (!layout.ok) {
    return layout
  }
  return ok(
    campoActivoDelPerfil({
      propio,
      deLaEmpresa: ajustes.data.alta.campoActivo,
      layout: layout.data,
    }),
  )
}
