'use client'

import { costoPorFactor } from '../../../entities/cotizador/costo-por-factor'
import {
  totalDeLaCotizacion,
  type BloqueDeCotizacion,
  type LineaCalculada,
} from '../../../entities/cotizador/formula'
import type {
  ItemParaCotizar,
  LineaEditable as Linea,
} from '../../../entities/cotizador/hoja-editable'
import type { SnapshotDelCotizador } from '../../../entities/cotizador/snapshot'
import { BloqueDeLaHoja } from './bloque-de-la-hoja'
import { columnasDelBloque } from './columnas-de-la-hoja'
import { FilaDeAgregar } from './fila-de-agregar'
import { FilaEditable, type AccionesDeLinea } from './fila-editable'

type Props = {
  bloque: BloqueDeCotizacion
  titulo: string
  lineas: readonly Linea[]
  snapshot: SnapshotDelCotizador
  calculadas: Readonly<Record<string, LineaCalculada>>
  moneda: string
  cajas: readonly string[]
  items: readonly ItemParaCotizar[]
  errores: Readonly<Record<string, string>>
  bloqueada: string | undefined
  motivoParaNoAgregar: string | undefined
  acciones: AccionesDeLinea & {
    agregar: (bloque: BloqueDeCotizacion, item?: ItemParaCotizar) => void
  }
}

// Un bloque de la hoja editable: la tabla de la planilla con una fila por línea y, al final, «+ Agregar repuesto». «Total <bloque>» es la suma en vivo de los totales de
// sus líneas (sólo informa: el que vale es el que guarda la base).
export function BloqueEditable({
  bloque,
  titulo,
  lineas,
  snapshot,
  calculadas,
  moneda,
  cajas,
  items,
  errores,
  bloqueada,
  motivoParaNoAgregar,
  acciones,
}: Props) {
  const columnas = columnasDelBloque(bloque, true)
  const conFactor = bloque === 'importado'
  return (
    <BloqueDeLaHoja
      id={`bloque-${bloque}`}
      titulo={titulo}
      columnas={columnas}
      factorImportado={snapshot.config.factor_importado}
      recargoLocal={bloque === 'local' ? snapshot.config.recargo_local : null}
      moneda={moneda}
      total={totalDeLaCotizacion(lineas.map((l) => calculadas[l.id]?.total ?? null))}
    >
      {lineas.map((l, i) => (
        <FilaEditable
          key={l.id}
          linea={l}
          calculada={calculadas[l.id]}
          nombre={`Línea ${String(i + 1)} de ${titulo}`}
          moneda={moneda}
          cajas={cajas}
          costoPorFactor={conFactor ? costoPorFactor(snapshot, l.costo) : undefined}
          columnas={columnas.length}
          errores={errores}
          bloqueada={bloqueada}
          acciones={acciones}
        />
      ))}
      <FilaDeAgregar
        bloque={bloque}
        titulo={titulo}
        items={items}
        columnas={columnas.length}
        motivo={motivoParaNoAgregar}
        alAgregar={acciones.agregar}
      />
    </BloqueDeLaHoja>
  )
}
