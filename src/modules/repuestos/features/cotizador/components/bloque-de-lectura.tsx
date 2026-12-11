'use client'

import { formatearNumero } from '@/shared/lib/formato'
import { CeldaPegada } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import { TableCell, TableRow } from '@/shared/ui/table'
import { costoPorFactor } from '../../../entities/cotizador/costo-por-factor'
import { totalDeLaCotizacion } from '../../../entities/cotizador/formula'
import type { LineaDeLectura } from '../../../entities/cotizador/hoja-de-lectura'
import type { SnapshotDelCotizador } from '../../../entities/cotizador/snapshot'
import { BloqueDeLaHoja } from './bloque-de-la-hoja'
import { CELDA_NUMERICA, columnasDelBloque, type ClaveDeColumna } from './columnas-de-la-hoja'
import { TotalDeLaLinea } from './total-de-la-linea'

type Props = {
  id: string
  bloque: 'importado' | 'local'
  titulo: string
  lineas: readonly LineaDeLectura[]
  moneda: string
  // La configuración congelada de la cotización; nula si no tiene una válida (entonces «Costo × factor» y los encabezados que la citan quedan en «—»).
  snapshot: SnapshotDelCotizador | null
}

function MontoONada({ valor, moneda }: { valor: string | null; moneda: string }) {
  return valor === null ? <span>—</span> : <Monto valor={Number(valor)} moneda={moneda} />
}

function FilaDeLectura({
  linea: l,
  columnas,
  moneda,
  snapshot,
}: {
  linea: LineaDeLectura
  columnas: readonly ClaveDeColumna[]
  moneda: string
  snapshot: SnapshotDelCotizador | null
}) {
  const { locale } = useRegional()
  const conFactor = snapshot === null ? null : costoPorFactor(snapshot, l.costo)
  return (
    <TableRow className="group h-11">
      <CeldaPegada
        lado="nombre"
        className="border-r border-(--color-line) break-words whitespace-normal"
      >
        <span className="line-clamp-2 font-medium" title={l.descripcion}>
          {l.descripcion}
        </span>
      </CeldaPegada>
      <TableCell className={CELDA_NUMERICA}>
        {formatearNumero(l.cantidad, { locale, decimales: 0 })}
      </TableCell>
      <TableCell className={CELDA_NUMERICA}>
        <MontoONada valor={l.costo} moneda={moneda} />
      </TableCell>
      {columnas.includes('costo_por_factor') ? (
        <TableCell className={CELDA_NUMERICA}>
          <MontoONada valor={conFactor} moneda={moneda} />
        </TableCell>
      ) : null}
      <TableCell className={CELDA_NUMERICA}>
        <MontoONada valor={l.logistica} moneda={moneda} />
        {l.esSugerida ? <span className="text-(--color-ink-faint)"> · sugerida</span> : null}
      </TableCell>
      <TableCell className={CELDA_NUMERICA}>
        {l.caja !== null && Number(l.caja) === 0 ? (
          <span>Sin caja</span>
        ) : (
          <MontoONada valor={l.caja} moneda={moneda} />
        )}
      </TableCell>
      <TableCell className={`${CELDA_NUMERICA} border-r-0`}>
        <TotalDeLaLinea total={l.total} falta={l.falta} moneda={moneda} />
      </TableCell>
    </TableRow>
  )
}

// Un bloque de la hoja en sólo lectura: la misma tabla que la editable. Cada monto es el que guardó la base (nada se recalcula); «Costo × factor» sólo se ve (el
// factor es el del snapshot) y «Total <bloque>» suma los totales guardados de sus líneas.
export function BloqueDeLectura({ id, bloque, titulo, lineas, moneda, snapshot }: Props) {
  const columnas = columnasDelBloque(bloque, false)
  return (
    <BloqueDeLaHoja
      id={id}
      titulo={titulo}
      columnas={columnas}
      factorImportado={snapshot?.config.factor_importado ?? null}
      recargoLocal={bloque === 'local' ? (snapshot?.config.recargo_local ?? null) : null}
      moneda={moneda}
      total={totalDeLaCotizacion(lineas.map((l) => l.total))}
    >
      {lineas.length === 0 ? (
        <TableRow className="h-11 hover:bg-transparent">
          <TableCell colSpan={columnas.length} className="text-(--color-ink-soft)">
            Sin repuestos en este bloque
          </TableCell>
        </TableRow>
      ) : (
        lineas.map((l) => (
          <FilaDeLectura
            key={l.id}
            linea={l}
            columnas={columnas.map((c) => c.clave)}
            moneda={moneda}
            snapshot={snapshot}
          />
        ))
      )}
    </BloqueDeLaHoja>
  )
}
