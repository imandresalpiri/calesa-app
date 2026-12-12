'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import {
  useFocoTrasMover,
  type Movimiento,
} from '@/shared/ui/lista-de-catalogo/use-foco-tras-mover'
import { avisarError } from '@/shared/ui/toasts'
import { useUnEnvioALaVez } from '@/shared/ui/use-un-envio-a-la-vez'
import type { TablaDeAyuda } from '../../../entities/cotizador/ayuda'
import { moverTablaDeAyuda } from '../actions/mover-tabla-de-ayuda'

/** El prefijo de los ids de cada «⋯» (`<prefijo>-<id>-mas`): tras mover, el foco vuelve al de la tabla movida. */
export const PREFIJO_DE_TABLAS_DE_AYUDA = 'tabla-de-ayuda'

const MENSAJE_DE_VALIDACION = 'No pudimos mover la tabla de ayuda.'

// «Subir» y «Bajar» una tabla de ayuda desde su «⋯»: una a la vez, con la versión que se ve (PT409 dice «Recargar»). Lo que se mueve lo trae la
// página revalidada; el foco vuelve al «⋯» de la tabla movida.
export function useMoverTablaDeAyuda() {
  const { mandar, enCurso } = useUnEnvioALaVez()
  const [movimiento, setMovimiento] = useState<Movimiento | null>(null)
  useFocoTrasMover(PREFIJO_DE_TABLAS_DE_AYUDA, movimiento)

  async function mover(tabla: TablaDeAyuda, hacia: 'arriba' | 'abajo') {
    const envio = await mandar(() =>
      enviarAccion(
        moverTablaDeAyuda({ id: tabla.id, hacia, actualizadoEn: tabla.actualizadoEn }),
        MENSAJE_DE_VALIDACION,
      ),
    )
    if (envio === null) return
    if (!envio.ok) {
      avisarError(envio.error)
      return
    }
    const direccion = hacia === 'arriba' ? 'subir' : 'bajar'
    setMovimiento((antes) => ({ id: tabla.id, direccion, veces: (antes?.veces ?? 0) + 1 }))
  }

  return { mover, enCurso }
}
