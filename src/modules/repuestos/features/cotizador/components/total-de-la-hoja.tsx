'use client'

import { Monto } from '@/shared/ui/monto'

// El TOTAL al pie de la hoja, en negrita y grande: el mismo número que el de la cabecera (el guardado en la hoja de lectura, el calculado en vivo en la borrador;
// nulo es «Sin total», nunca 0). Con ancho reservado: cambiar de cifra no mueve nada.
export function TotalDeLaHoja({ total, moneda }: { total: string | null; moneda: string }) {
  return (
    <div
      data-total-general=""
      className="flex items-center justify-end gap-6 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface-3) px-4 py-3"
    >
      <span className="text-(length:--text-lg) font-bold">TOTAL</span>
      <span className="inline-flex h-10 min-w-52 items-center justify-end tabular-nums">
        {total === null ? (
          <span className="text-(length:--text-lg) text-(--color-ink-soft)">Sin total</span>
        ) : (
          <Monto
            valor={Number(total)}
            moneda={moneda}
            className="text-(length:--text-2xl) font-bold"
          />
        )}
      </span>
    </div>
  )
}
