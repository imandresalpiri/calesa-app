'use client'

import { type CSSProperties, type ReactNode } from 'react'
import { formatearNumero, formatearPorcentaje } from '@/shared/lib/formato'
import { CabeceraPegada, CeldaPegada, ListaConPie, TablaDeLista } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import {
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import { anchoDeLasColumnas, type Columna } from './columnas-de-la-hoja'

type Props = {
  // `bloque-importado` | `bloque-local`: el nombre accesible de la sección.
  id: string
  titulo: string
  columnas: readonly Columna[]
  // Lo que dicen el encabezado de «Costo × factor» y el de «Total» de «Local»: del snapshot de la cotización; nulos si no se pudo leer.
  factorImportado: string | null
  recargoLocal: string | null
  moneda: string
  // «Total <bloque>»: la suma de los totales de sus líneas; nulo si hay una sin total o ninguna línea.
  total: string | null
  // Las filas (`<tr>`) del cuerpo.
  children: ReactNode
}

const NUMERICAS = new Set(['cantidad', 'costo', 'costo_por_factor', 'logistica', 'total'])
const CELDA_DE_ENCABEZADO = 'border-r border-(--color-line) bg-(--color-surface-3) font-semibold'

type Textos = { factorImportado: string | null; recargoLocal: string | null }

function TituloDeLaColumna({ columna, textos }: { columna: Columna; textos: Textos }) {
  const { locale } = useRegional()
  switch (columna.clave) {
    case 'costo_por_factor':
      return (
        <span className="grid leading-tight">
          <span>{columna.titulo}</span>
          <span className="text-(length:--text-xs) font-normal tabular-nums">
            {textos.factorImportado === null
              ? null
              : `× ${formatearNumero(Number(textos.factorImportado), { locale, decimales: 4 })}`}
          </span>
        </span>
      )
    case 'total':
      return textos.recargoLocal === null || Number(textos.recargoLocal) === 0
        ? columna.titulo
        : `Total (+${formatearPorcentaje(Number(textos.recargoLocal), { locale, decimales: 2 })})`
    case 'quitar':
      return <span className="sr-only">{columna.titulo}</span>
    case 'repuesto':
    case 'cantidad':
    case 'costo':
    case 'logistica':
    case 'caja':
      return columna.titulo
  }
}

function Encabezados({ columnas, textos }: { columnas: readonly Columna[]; textos: Textos }) {
  return (
    <TableHeader>
      <TableRow className="h-12 hover:bg-transparent">
        {columnas.map((c) => {
          const clase = `${CELDA_DE_ENCABEZADO} ${NUMERICAS.has(c.clave) ? 'text-right' : ''}`
          const titulo = <TituloDeLaColumna columna={c} textos={textos} />
          return c.clave === 'repuesto' ? (
            <CabeceraPegada key={c.clave} lado="nombre" scope="col" className={clase}>
              {titulo}
            </CabeceraPegada>
          ) : (
            <TableHead key={c.clave} scope="col" className={clase}>
              {titulo}
            </TableHead>
          )
        })}
      </TableRow>
    </TableHeader>
  )
}

function PieDelBloque({
  id,
  titulo,
  columnas,
  moneda,
  total,
}: Pick<Props, 'id' | 'titulo' | 'columnas' | 'moneda' | 'total'>) {
  const posicionDelTotal = columnas.findIndex((c) => c.clave === 'total')
  return (
    <TableFooter className="border-t-2 border-(--color-line-strong) bg-(--color-surface-3)">
      <TableRow className="group h-11 bg-(--color-surface-3) even:bg-(--color-surface-3) hover:bg-(--color-surface-3)">
        <CeldaPegada
          lado="nombre"
          className="bg-(--color-surface-3) font-semibold group-even:bg-(--color-surface-3)"
        >
          Total {titulo}
        </CeldaPegada>
        <TableCell colSpan={posicionDelTotal - 1} />
        <TableCell
          data-total-del-bloque={id}
          className="py-1 text-right text-(length:--text-sm) font-semibold tabular-nums"
        >
          {total === null ? (
            <span className="text-(--color-ink-soft)">—</span>
          ) : (
            <Monto valor={Number(total)} moneda={moneda} />
          )}
        </TableCell>
        {columnas.length - 1 > posicionDelTotal ? <TableCell /> : null}
      </TableRow>
    </TableFooter>
  )
}

// La banda del bloque, los encabezados y el pie de una tabla de la hoja (la de lectura y la editable se ven igual): la banda con el nombre a todo el ancho,
// la fila de encabezados en negrita y con fondo, cuadrícula fina, cebra y «Total <bloque>» al pie. La tabla es de `TablaDeLista`: se desplaza de costado dentro de su
// tarjeta (nunca la página), «Repuesto» queda pegada a la izquierda y los encabezados siguen a la ventana al bajar. Anchos de columna fijos (`table-fixed` con el
// ancho de la suma de las columnas): nada se corre al escribir.
export function BloqueDeLaHoja({
  id,
  titulo,
  columnas,
  factorImportado,
  recargoLocal,
  moneda,
  total,
  children,
}: Props) {
  return (
    <section
      aria-labelledby={id}
      style={
        { '--ancho-de-la-hoja': `${String(anchoDeLasColumnas(columnas))}rem` } as CSSProperties
      }
      className="grid min-w-0 grid-cols-[minmax(0,1fr)]"
    >
      <h2
        id={id}
        className="rounded-t-(--radius-card) border border-(--color-line) bg-(--color-surface-3) px-3 py-1.5 text-(length:--text-sm) font-semibold tracking-wide uppercase"
      >
        {titulo}
      </h2>
      <ListaConPie>
        <TablaDeLista className="rounded-t-none border-t-0 [&_table]:w-(--ancho-de-la-hoja) [&_table]:table-fixed [&_table]:border-collapse">
          <caption className="sr-only">{`Repuestos de ${titulo}`}</caption>
          <colgroup>
            {columnas.map((c) => (
              <col key={c.clave} style={{ width: `${String(c.ancho)}rem` }} />
            ))}
          </colgroup>
          <Encabezados columnas={columnas} textos={{ factorImportado, recargoLocal }} />
          <TableBody>{children}</TableBody>
          <PieDelBloque id={id} titulo={titulo} columnas={columnas} moneda={moneda} total={total} />
        </TablaDeLista>
      </ListaConPie>
    </section>
  )
}
