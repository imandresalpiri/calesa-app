'use client'

import { parseAsStringLiteral, useQueryState } from 'nuqs'
import { useConsultaDeMedios } from '@/shared/ui/use-consulta-de-medios'

export const VISTAS_DEL_ACOMODO = ['escritorio', 'celular'] as const
export type VistaDelAcomodo = (typeof VISTAS_DEL_ACOMODO)[number]

export const NOMBRES_DE_LAS_VISTAS: Readonly<Record<VistaDelAcomodo, string>> = {
  escritorio: 'Escritorio',
  celular: 'Celular',
}

// A qué ancho se dibuja el formulario: el modal de un alta en una pantalla ancha (`ancho="extenso"`: 72 rem, 1.152 px con la letra de siempre; el lienzo
// la sigue) y un celular; el lienzo le pone el mismo relleno que su cuerpo.
export const ANCHO_DE_LA_VISTA: Readonly<Record<VistaDelAcomodo, number>> = {
  escritorio: 1152,
  celular: 412,
}

// El editor se usa desde 1.024 px; debajo, el formulario en sólo lectura.
export const ANCHO_DEL_EDITOR_DEL_ACOMODO = '(min-width: 1024px)'
export const SOLO_EN_PANTALLA_ANCHA = 'El acomodo se edita desde una pantalla de 1.024 px o más.'

// La vista del editor del acomodo (`?vista=escritorio|celular`; sin el parámetro, Escritorio). Elegir reemplaza la entrada del historial y no mueve el
// scroll. `editable` es falso por debajo de 1.024 px (y en el servidor, hasta hidratar).
export function useVistaDelAcomodo() {
  const [elegida, poner] = useQueryState(
    'vista',
    parseAsStringLiteral(VISTAS_DEL_ACOMODO).withOptions({ history: 'replace', scroll: false }),
  )
  const editable = useConsultaDeMedios(ANCHO_DEL_EDITOR_DEL_ACOMODO)
  return {
    vista: elegida ?? 'escritorio',
    editable,
    elegir: (vista: VistaDelAcomodo) => {
      void poner(vista)
    },
  }
}
