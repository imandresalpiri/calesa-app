'use client'

import { Monto } from '@/shared/ui/monto'
import type { FaltaEnLaHoja } from '../../../entities/cotizador/hoja-de-lectura'

/** Por qué una línea no tiene total (la hoja de lectura y la editable dicen lo mismo). */
export const MOTIVO: Readonly<Record<Exclude<FaltaEnLaHoja, 'desconocida'>, string>> = {
  costo: 'Falta el costo',
  logistica: 'Falta la logística',
  caja: 'Falta la caja',
  no_cabe: 'No cabe',
}

type Props = {
  total: string | null
  falta: FaltaEnLaHoja | null | undefined
  moneda: string
}

// El total de una línea: su `<Monto>` o «Sin total · <motivo>», nunca 0. En una línea (el ancho de la columna es fijo): un motivo largo se corta con «…» y se lee entero
// en `title`.
export function TotalDeLaLinea({ total, falta, moneda }: Props) {
  if (total !== null) {
    return <Monto valor={Number(total)} moneda={moneda} className="font-medium" />
  }
  const motivo = falta && falta !== 'desconocida' ? MOTIVO[falta] : null
  const texto = `Sin total${motivo ? ` · ${motivo}` : ''}`
  return (
    <span title={texto} className="block truncate text-(--color-ink-soft)">
      {texto}
    </span>
  )
}
