'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDelMenuLateral } from '../../../composicion'
import { MOTIVO_SIN_PERMISO_AJUSTES } from '../../../entities/motivos'
import { esquemaGuardarMenuLateral } from '../schemas/menu-lateral'

// El logo del menú lateral y lo que muestra (docs/GLOSARIO.md › «Logo del menú lateral»). La base vuelve a exigir el permiso, un logo que exista, el
// «Mostrar» y la versión de la fila.
export const guardarMenuLateral = actionClient
  .inputSchema(esquemaGuardarMenuLateral)
  .action(async ({ parsedInput, ctx }) => {
    if (!puede(ctx.permisos, 'empresa.ajustes.gestionar')) {
      return fallo('sin_permiso', MOTIVO_SIN_PERMISO_AJUSTES)
    }
    const guardado = await repositorioDelMenuLateral.guardar({
      logo: parsedInput.logo,
      mostrar: parsedInput.mostrar,
      actualizadoEnEsperado: parsedInput.actualizadoEnEsperado,
    })
    if (guardado.ok) {
      // El marco de toda pantalla lo dibuja (y la versión de la fila la llevan todas las tarjetas de Empresa): cambia sin recargar.
      revalidatePath(RUTAS.inicio, 'layout')
    }
    return guardado
  })
