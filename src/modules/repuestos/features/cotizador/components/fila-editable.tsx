'use client'

import { XIcon } from 'lucide-react'
import { memo } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { CeldaPegada } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { TableCell, TableRow } from '@/shared/ui/table'
import { claveDeCelda } from '../../../entities/cotizador/errores'
import { celdaDeLaHoja } from '../hooks/use-celda-elegida'
import type { LineaCalculada } from '../../../entities/cotizador/formula'
import {
  LARGO_DE_LA_DESCRIPCION,
  type LineaEditable as Linea,
} from '../../../entities/cotizador/hoja-editable'
import { CajaDeLaLinea } from './caja-de-la-linea'
import { CeldasDeLaLinea } from './celdas-de-la-linea'
import { CELDA_DE_TEXTO, CELDA_NUMERICA } from './columnas-de-la-hoja'
import { TotalDeLaLinea } from './total-de-la-linea'

export type AccionesDeLinea = {
  alConfirmarNumero: (id: string, valor: number | null) => void
  alReiniciar: (id: string) => void
  alCambiarTexto: (id: string, campo: 'descripcion' | 'caja', valor: string | null) => void
  quitar: (id: string) => void
}

type Props = {
  linea: Linea
  calculada: LineaCalculada | undefined
  nombre: string
  moneda: string
  cajas: readonly string[]
  // Lo que dice «Costo × factor» de esta línea (sólo «Importado»): nulo es «—». `undefined`: el bloque no lleva la columna.
  costoPorFactor: string | null | undefined
  columnas: number
  errores: Readonly<Record<string, string>>
  bloqueada: string | undefined
  acciones: AccionesDeLinea
}

function CifraDelFactor({ valor, moneda }: { valor: string | null; moneda: string }) {
  return (
    <TableCell className={`${CELDA_NUMERICA} text-(--color-ink-soft)`}>
      {valor === null ? <span>—</span> : <Monto valor={Number(valor)} moneda={moneda} />}
    </TableCell>
  )
}

function CeldaDeQuitar({ bloqueada, quitar }: { bloqueada: boolean; quitar: () => void }) {
  return (
    <TableCell className="py-1 text-center">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Quitar línea"
        title="Quitar línea"
        disabled={bloqueada}
        onClick={quitar}
      >
        <XIcon aria-hidden />
      </Button>
    </TableCell>
  )
}

function FilaDelError({ columnas, texto }: { columnas: number; texto: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={columnas}
        role="alert"
        className="py-1 text-(length:--text-sm) text-(--color-peligro-ink)"
      >
        {texto}
      </TableCell>
    </TableRow>
  )
}

// Una fila de la hoja editable: la descripción (en la columna pegada), `XCell` para cantidad, costo y logística, «Costo × factor» (sólo para ver, nunca se manda), la caja de
// las del snapshot, el total en vivo con `<Monto>` y «Quitar». Una línea con error en la descripción o en la caja lo dice en una fila debajo (el de una `XCell` va en su celda).
export const FilaEditable = memo(function FilaEditable({
  linea,
  calculada,
  nombre,
  moneda,
  cajas,
  costoPorFactor,
  columnas,
  errores,
  bloqueada,
  acciones,
}: Props) {
  const error = (campo: Parameters<typeof claveDeCelda>[1]) =>
    errores[claveDeCelda(linea.id, campo)]
  const textoDelError = error('descripcion') ?? error('caja')
  return (
    <>
      <TableRow aria-label={nombre} className="group h-11">
        <CeldaPegada
          lado="nombre"
          className={CELDA_DE_TEXTO}
          {...celdaDeLaHoja(linea.id, 'descripcion')}
        >
          <Input
            aria-label="Repuesto"
            value={linea.descripcion}
            maxLength={LARGO_DE_LA_DESCRIPCION}
            autoComplete="off"
            disabled={bloqueada !== undefined}
            aria-invalid={error('descripcion') ? true : undefined}
            className="h-8 px-2 text-(length:--text-sm)"
            onChange={(evento) => {
              acciones.alCambiarTexto(linea.id, 'descripcion', evento.target.value)
            }}
          />
        </CeldaPegada>
        <CeldasDeLaLinea
          linea={linea}
          sugerida={calculada?.logisticaSugerida ?? null}
          moneda={moneda}
          errores={errores}
          bloqueada={bloqueada}
          costoPorFactor={
            costoPorFactor === undefined ? null : (
              <CifraDelFactor valor={costoPorFactor} moneda={moneda} />
            )
          }
          acciones={acciones}
        />
        <TableCell className={CELDA_DE_TEXTO} {...celdaDeLaHoja(linea.id, 'caja')}>
          <CajaDeLaLinea
            lineaId={linea.id}
            valor={linea.caja}
            cajas={cajas}
            moneda={moneda}
            invalida={error('caja') !== undefined}
            deshabilitada={bloqueada !== undefined}
            alCambiar={acciones.alCambiarTexto}
          />
        </TableCell>
        <TableCell className={`${CELDA_NUMERICA} text-(length:--text-sm)`}>
          <TotalDeLaLinea
            total={calculada?.total ?? null}
            falta={calculada?.falta}
            moneda={moneda}
          />
        </TableCell>
        <CeldaDeQuitar
          bloqueada={bloqueada !== undefined}
          quitar={() => {
            acciones.quitar(linea.id)
          }}
        />
      </TableRow>
      {textoDelError ? <FilaDelError columnas={columnas} texto={textoDelError} /> : null}
    </>
  )
})
