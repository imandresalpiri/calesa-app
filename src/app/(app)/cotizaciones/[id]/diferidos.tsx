'use client'

import { diferido } from '@/shared/ui/diferido'
import { CLASE_DE_LA_TARJETA_DE_PASO } from '@/shared/ui/tarjeta-de-paso'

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

// El paso «Cliente» de una preventa guardada, también aparte: sólo lo paga quien puede cambiarlo. Mientras llega, la tarjeta vacía.
export const BarraDelClienteDeLaGuardadaDiferida = diferido(
  () =>
    import('./barra-del-cliente-de-la-guardada').then(
      (modulo) => modulo.BarraDelClienteDeLaGuardada,
    ),
  { esqueleto: <div aria-hidden className={`${CLASE_DE_LA_TARJETA_DE_PASO} flex-1`} /> },
)
