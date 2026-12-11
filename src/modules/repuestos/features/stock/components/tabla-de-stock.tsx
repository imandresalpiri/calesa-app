'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { formatearNumero } from '@/shared/lib/formato'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  AbrirResumen,
  CabeceraPegada,
  CeldaPegada,
  FilaDeLista,
  MasAcciones,
  TablaDeLista,
  type AccionDeMenu,
} from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import type { FilaDeStock } from '../../../entities/stock/listado'
import {
  clienteDelStock,
  haceCuantoEnStock,
  tipoYCondicionDelStock,
  vehiculoDelStock,
} from '../../../entities/stock/vista'
import { DondeEstaElStock } from './donde-esta-el-stock'

export type PropsDeLaListaDeStock = {
  filas: readonly FilaDeStock[]
  alAbrir: (fila: FilaDeStock) => void
  // El «⋯» de cada fila: siempre (sin permiso o sin red, con sus líneas apagadas y el motivo).
  menu: (fila: FilaDeStock) => readonly AccionDeMenu[]
  // «Reasignar», visible al pasar el mouse en escritorio; nulo si la persona no puede o no hay red.
  alReasignar: ((fila: FilaDeStock) => void) | null
  // El instante de la lectura, ISO (lo toma el servidor): «hace N días» se cuenta contra él.
  ahora: string
}

const SIN_DATO = '—'

type PropsDeLaFila = Omit<PropsDeLaListaDeStock, 'filas'> & { fila: FilaDeStock }

function CeldaDeAcciones({ fila, menu, alReasignar }: PropsDeLaFila) {
  return (
    <CeldaPegada lado="acciones">
      <div className="flex items-center justify-end gap-1">
        {alReasignar ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={`Reasignar ${fila.descripcion} a un proyecto`}
            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            onClick={() => {
              alReasignar(fila)
            }}
          >
            Reasignar
          </Button>
        ) : null}
        <MasAcciones nombre={fila.descripcion} id={fila.id} acciones={menu(fila)} />
      </div>
    </CeldaPegada>
  )
}

function CeldaDelVehiculo({ fila }: { fila: FilaDeStock }) {
  return (
    <TableCell className="max-w-60">
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate">
          <span className="tabular-nums">#{fila.proyectoNumero}</span> · {vehiculoDelStock(fila)}
        </span>
        {fila.proyectoCerradoEn ? <Badge variant="outline">Cerrado</Badge> : null}
      </span>
      {fila.vehiculoVin ? (
        <span className="block truncate text-(length:--text-xs) text-(--color-ink-soft)">
          {fila.vehiculoVin}
        </span>
      ) : null}
    </TableCell>
  )
}

function FilaDeStockEnLaTabla(props: PropsDeLaFila) {
  const { fila, alAbrir, ahora } = props
  const { zonaHoraria } = useRegional()
  const cliente = clienteDelStock(fila)
  const tipo = tipoYCondicionDelStock(fila)
  return (
    <FilaDeLista
      alAbrir={() => {
        alAbrir(fila)
      }}
    >
      <CeldaPegada lado="nombre">
        <AbrirResumen
          nombre={`ítem ${fila.descripcion}`}
          className="block max-w-60 truncate font-medium text-(--color-ink)"
        >
          {fila.descripcion}
        </AbrirResumen>
        {tipo ? (
          <span className="block max-w-60 truncate text-(length:--text-xs) text-(--color-ink-soft)">
            {tipo}
          </span>
        ) : null}
      </CeldaPegada>
      <TableCell className="text-right tabular-nums">
        {formatearNumero(fila.stockCantidad)}
      </TableCell>
      <TableCell className="whitespace-nowrap" title={haceCuantoEnStock(fila.enStockDesde, ahora)}>
        {formatearFecha(fila.enStockDesde, { zona: zonaHoraria })}
      </TableCell>
      <CeldaDelVehiculo fila={fila} />
      <TableCell className="max-w-44 truncate" title={cliente ?? undefined}>
        {cliente ?? SIN_DATO}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {fila.precioCliente === null ? (
          SIN_DATO
        ) : (
          <Monto valor={fila.precioCliente} {...(fila.moneda ? { moneda: fila.moneda } : {})} />
        )}
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <DondeEstaElStock fila={fila} />
      </TableCell>
      <TableCell className="max-w-52 truncate" title={fila.notas ?? undefined}>
        {fila.notas ?? SIN_DATO}
      </TableCell>
      <CeldaDeAcciones {...props} />
    </FilaDeLista>
  )
}

// El stock en escritorio, con el patrón de lista: lo que dice la hoja de la persona en el orden en que la lee (repuesto, cantidad, desde cuándo, de qué vehículo y cliente vino,
// precio, dónde está y qué hacer con él). El repuesto es el botón de la fila y abre su panel de stock en la hoja del proyecto; «Reasignar» y el «⋯» van pegados a la derecha.
export function TablaDeStock({ filas, ...resto }: PropsDeLaListaDeStock) {
  return (
    <TablaDeLista>
      <TableHeader>
        <TableRow>
          <CabeceraPegada lado="nombre">Repuesto</CabeceraPegada>
          <TableHead className="text-right whitespace-nowrap">En stock</TableHead>
          <TableHead className="whitespace-nowrap">Desde</TableHead>
          <TableHead className="whitespace-nowrap">Vehículo y VIN de origen</TableHead>
          <TableHead className="whitespace-nowrap">Cliente de origen</TableHead>
          <TableHead className="text-right whitespace-nowrap">Precio</TableHead>
          <TableHead className="whitespace-nowrap">Dónde está</TableHead>
          <TableHead className="whitespace-nowrap">Observaciones</TableHead>
          <CabeceraPegada lado="acciones" className="w-36">
            <span className="sr-only">Acciones</span>
          </CabeceraPegada>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((fila) => (
          <FilaDeStockEnLaTabla key={fila.id} fila={fila} {...resto} />
        ))}
      </TableBody>
    </TablaDeLista>
  )
}
