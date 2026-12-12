'use client'

import type { ReactNode } from 'react'
import { XCell } from '@/shared/ui/xcell'
import { TableCell } from '@/shared/ui/table'
import { claveDeCelda, type CampoDeLinea } from '../../../entities/cotizador/errores'
import type { LineaEditable } from '../../../entities/cotizador/hoja-editable'
import { celdaDeLaHoja } from '../hooks/use-celda-elegida'
import { CELDA_DE_TEXTO } from './columnas-de-la-hoja'

type Props = {
  linea: LineaEditable
  sugerida: string | null
  moneda: string
  errores: Readonly<Record<string, string>>
  bloqueada: string | undefined
  // «Costo × factor» (sólo en «Importado»): su celda va entre la del costo y la de la logística.
  costoPorFactor?: ReactNode
  acciones: {
    alConfirmarNumero: (id: string, valor: number | null) => void
    alReiniciar: (id: string) => void
  }
}

function numero(texto: string | null): number | null {
  return texto === null ? null : Number(texto)
}

// Las celdas con `XCell` de una fila: cantidad, costo, la cifra «Costo × factor» (si el bloque la lleva) y logística. La logística muestra la escrita o la sugerida
// del tramo; ↺ vuelve a la sugerida. Sin tramo, la celda queda vacía y el total dice «Falta la logística». El texto exacto lo arma el hook: acá el `number` es sólo
// para dibujar.
export function CeldasDeLaLinea({
  linea,
  sugerida,
  moneda,
  errores,
  bloqueada,
  costoPorFactor,
  acciones,
}: Props) {
  const error = (campo: CampoDeLinea) => errores[claveDeCelda(linea.id, campo)]
  return (
    <>
      <TableCell className={CELDA_DE_TEXTO} {...celdaDeLaHoja(linea.id, 'cantidad')}>
        <XCell
          id={`${linea.id}:cantidad`}
          label="Cantidad"
          format="numero"
          decimals={0}
          value={linea.cantidad}
          suggested={false}
          overridden={false}
          disabledReason={bloqueada}
          error={error('cantidad')}
          onCommit={acciones.alConfirmarNumero}
          onReset={acciones.alReiniciar}
        />
      </TableCell>
      <TableCell className={CELDA_DE_TEXTO} {...celdaDeLaHoja(linea.id, 'costo')}>
        <XCell
          id={`${linea.id}:costo`}
          label="Costo"
          format="monto"
          currency={moneda}
          value={numero(linea.costo)}
          suggested={false}
          overridden={false}
          disabledReason={bloqueada}
          error={error('costo')}
          onCommit={acciones.alConfirmarNumero}
          onReset={acciones.alReiniciar}
        />
      </TableCell>
      {costoPorFactor}
      <TableCell className={CELDA_DE_TEXTO} {...celdaDeLaHoja(linea.id, 'logistica')}>
        <XCell
          id={`${linea.id}:logistica`}
          label="Logística"
          format="monto"
          currency={moneda}
          value={numero(linea.logistica ?? sugerida)}
          suggested={linea.logistica === null && sugerida !== null}
          overridden={linea.logistica !== null && sugerida !== null}
          disabledReason={bloqueada}
          error={error('logistica')}
          onCommit={acciones.alConfirmarNumero}
          onReset={acciones.alReiniciar}
        />
      </TableCell>
    </>
  )
}
