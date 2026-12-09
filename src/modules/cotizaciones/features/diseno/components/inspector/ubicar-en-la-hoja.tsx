'use client'

import { Button } from '@/shared/ui/button'
import { esPrincipalSinNivel } from '../../../../entities/diseno/total-de-la-hoja'
import type { ApoyoDelInspector } from './apoyo-del-inspector'

export const SIN_SECCION_PARA_LA_TARJETA =
  'Ninguna sección la admite: suma una sección principal que vean todos.'

// Una tarjeta del total o del vehículo que todavía no está en una sección (un diseño de antes): dónde se dibuja así y «Ubicar en la hoja», apagado si ninguna
// sección la admite (las dos van en una principal sin nivel).
export function UbicarEnLaHoja({
  apoyo,
  sinLugar,
  alUbicar,
}: {
  apoyo: ApoyoDelInspector
  // Dónde va sin lugar y qué hace «Ubicar en la hoja».
  sinLugar: string
  alUbicar: () => void
}) {
  const hayDonde = apoyo.editor.trabajo.secciones.some(esPrincipalSinNivel)
  return (
    <div className="grid min-w-0 gap-2 rounded-(--radius-md) bg-(--color-surface-2) p-3">
      <p className="text-(length:--text-sm) text-(--color-ink-soft)">
        {hayDonde ? sinLugar : SIN_SECCION_PARA_LA_TARJETA}
      </p>
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        disabled={apoyo.editor.ocupado || !hayDonde}
        onClick={alUbicar}
      >
        Ubicar en la hoja
      </Button>
    </div>
  )
}
