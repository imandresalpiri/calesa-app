'use client'

import { diferido } from '@/shared/ui/diferido'

// La barra del vehículo de una guardada (T307) se pide aparte: `/cotizaciones/[id]` está al borde de su presupuesto de JS. Mientras llega, un hueco del alto de la tarjeta
// (la caja de 4 rem) para que su lugar en la hoja no salte.
export const BarraDeLaGuardadaDiferida = diferido(
  () => import('./barra-de-la-guardada').then((modulo) => modulo.BarraDeLaGuardada),
  {
    esqueleto: (
      <div
        aria-hidden
        className="h-16 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface-3)"
      />
    ),
  },
)
