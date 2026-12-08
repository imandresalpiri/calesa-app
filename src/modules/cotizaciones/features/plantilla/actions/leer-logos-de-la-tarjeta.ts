'use server'

import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { actionClient } from '@/shared/lib/safe-action'
import { leerLogosParaElegir } from '../logos-para-elegir'
import type { LogoParaElegir } from '../../../entities/plantilla/edicion/logo'
import { MOTIVO_SIN_PERMISO_DE_PLANTILLA } from '../../../entities/plantilla/escritura-de-la-plantilla'
import { esquemaDeLeerLogos } from '../schemas/escritura'

// «Cuál logo» lee los logos de la empresa al abrirse (glosario «Variante del logo»): quien arma la tarjeta del origen (`cotizaciones.configurar`), con su sesión
// (`logos_empresa_leer()`). Sólo lee: no revalida.
export const leerLogosDeLaTarjeta = actionClient
  .inputSchema(esquemaDeLeerLogos)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<LogoParaElegir[]>> => {
    if (!puede(ctx.permisos, 'cotizaciones.configurar', parsedInput.origenId)) {
      return fallo('sin_permiso', MOTIVO_SIN_PERMISO_DE_PLANTILLA)
    }
    return leerLogosParaElegir()
  })
