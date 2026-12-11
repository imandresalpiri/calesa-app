'use client'

import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import type { FilaDeCompra } from '../../../entities/compras/compra'

// El monto en su moneda y, si no es la base, el equivalente que guardó la base (`monto_base`: acá nunca se calcula).
export function MontoDeLaCompra({ compra }: { compra: FilaDeCompra }) {
  const { monedaBase } = useRegional()
  return (
    <span className="grid justify-items-end tabular-nums">
      <Monto valor={compra.monto} moneda={compra.moneda} className="font-medium" />
      {compra.moneda !== monedaBase && compra.montoBase !== null ? (
        <span className="text-(length:--text-xs) text-(--color-ink-soft)">
          Equivale a <Monto valor={compra.montoBase} />
        </span>
      ) : null}
    </span>
  )
}
