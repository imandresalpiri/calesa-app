import 'server-only'
import { fallo, ok, type Resultado } from '@/shared/lib/errores'
import { leerAltaDelOrigen } from '../../composicion'
import type { AltaDelOrigen } from '../../entities/alta-por-origen'
import type { DatosDelModelo } from '../../entities/modelo-del-alta'
import { campoActivoDeLaPestana, type CampoActivoDeLaPestana } from './campo-activo-de-la-pestana'

export type PestanaAlta = { alta: AltaDelOrigen; campoActivo: CampoActivoDeLaPestana }

// Lo que la pestaña «Alta» de un origen lee: su fila del alta (el acomodo y el campo activo con sus versiones) y, armado acá, lo que dice la tarjeta del
// campo activo. Sin la fila (nace con el origen: no debería faltar), un error: la página lo sube al `error.tsx` («Reintentar»).
export async function leerLaPestanaAlta(
  origenId: string,
  datos: DatosDelModelo,
): Promise<Resultado<PestanaAlta>> {
  const leida = await leerAltaDelOrigen(origenId)
  if (!leida.ok) {
    return leida
  }
  if (leida.data === null) {
    return fallo('no_encontrado', 'No se pudo leer el alta de este origen.')
  }
  return ok({ alta: leida.data, campoActivo: campoActivoDeLaPestana(leida.data, datos) })
}
