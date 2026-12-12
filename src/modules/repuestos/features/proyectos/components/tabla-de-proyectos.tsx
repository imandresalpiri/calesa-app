'use client'

import { Fragment } from 'react'
import { SeparadorEnTabla } from '@/shared/ui/filtros'
import {
  AbrirResumen,
  CabeceraPegada,
  CeldaPegada,
  FilaDeLista,
  SufijoDeVisto,
  TablaDeLista,
} from '@/shared/ui/lista'
import { useRegional } from '@/shared/ui/regional'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import {
  clienteDeLaFila,
  textoDelUltimoMovimiento,
} from '../../../entities/proyectos/fila-del-listado'
import {
  estadoDeLaFila,
  textoDeItems,
  vehiculoDeLaFila,
  type FilaDeProyecto,
} from '../../../entities/proyectos/listado'
import type { OrdenDelListado } from '../../../entities/proyectos/pagina-ordenada'
import { AvisoDelAp } from './aviso-del-ap'
import { BarraDeFases } from './barra-de-fases'
import { EstadoDelProyecto } from './estado-del-proyecto'

export type PropsDeLaListaDeProyectos = {
  proyectos: readonly FilaDeProyecto[]
  // Cuántos de la página, los primeros, cumplen los filtros; nulo si los filtros filtran.
  orden: OrdenDelListado | null
  alAbrir: (id: string) => void
  // El instante contra el que se cuenta lo relativo («AP vence en 12 días», «hace 3 días»): uno por lista, nunca un reloj por fila.
  ahora: Date
  // El teléfono de cada cliente ya escrito para mostrar (`src/app` conoce cómo se escribe), por id de proyecto; sin teléfono, sin clave.
  telefonos: Readonly<Record<string, string>>
}

const COLUMNAS = 8
const SIN_DATO = <span className="text-(--color-ink-faint)">—</span>

type PropsDeLaFila = Pick<PropsDeLaListaDeProyectos, 'alAbrir' | 'ahora' | 'telefonos'> & {
  proyecto: FilaDeProyecto
}

function FilaDeProyectoEnLaTabla({ proyecto, alAbrir, ahora, telefonos }: PropsDeLaFila) {
  const { zonaHoraria } = useRegional()
  const cliente = clienteDeLaFila(proyecto)
  const telefono = telefonos[proyecto.id]
  return (
    <FilaDeLista
      idDeVisto={proyecto.id}
      className={proyecto.cerradoEn === null ? undefined : 'opacity-70'}
      alAbrir={() => {
        alAbrir(proyecto.id)
      }}
    >
      <CeldaPegada lado="nombre" className="max-w-56">
        <AbrirResumen
          nombre={`proyecto ${String(proyecto.numero)} de ${cliente.texto}`}
          className="block max-w-full truncate font-medium text-(--color-ink)"
        >
          {cliente.texto}
        </AbrirResumen>
        {/* Fuera del botón: su `aria-label` tapa a los hijos. */}
        <SufijoDeVisto id={proyecto.id} />
        <span className="block text-(length:--text-xs) text-(--color-ink-soft) tabular-nums">
          #{proyecto.numero}
        </span>
      </CeldaPegada>
      <TableCell className="whitespace-nowrap tabular-nums">{telefono ?? SIN_DATO}</TableCell>
      <TableCell className="max-w-64">
        <span className="block truncate">{vehiculoDeLaFila(proyecto).titulo}</span>
      </TableCell>
      <TableCell className="whitespace-nowrap tabular-nums">{proyecto.vin ?? SIN_DATO}</TableCell>
      <TableCell>
        <span className="flex items-center gap-2">
          <BarraDeFases fases={proyecto.resumenPorFase} descriptiva className="w-24" />
          <span className="tabular-nums">{textoDeItems(proyecto.items)}</span>
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <AvisoDelAp fila={proyecto} ahora={ahora} zona={zonaHoraria} />
        {proyecto.apVenceEl === null ? SIN_DATO : null}
      </TableCell>
      <TableCell className="whitespace-nowrap">
        {textoDelUltimoMovimiento(proyecto, { ahora, zona: zonaHoraria })}
      </TableCell>
      <TableCell>
        <EstadoDelProyecto estado={estadoDeLaFila(proyecto)} />
      </TableCell>
    </FilaDeLista>
  )
}

// Los proyectos de la página en escritorio: quién es el cliente, su teléfono, qué vehículo y su VIN, cómo van sus repuestos, cuándo vence el AP y cuándo se movió por última vez. La
// primera columna (el cliente con su N.º) queda a la vista y abre el proyecto; la fila entera también. Un cerrado se atenúa. Sin «⋯»: cerrar y eliminar viven en el proyecto.
export function TablaDeProyectos({ proyectos, orden, ...resto }: PropsDeLaListaDeProyectos) {
  return (
    <TablaDeLista etiqueta="Proyectos de repuestos">
      <TableHeader>
        <TableRow>
          <CabeceraPegada lado="nombre">Cliente</CabeceraPegada>
          <TableHead>Teléfono</TableHead>
          <TableHead>Vehículo</TableHead>
          <TableHead>VIN</TableHead>
          <TableHead>Repuestos</TableHead>
          <TableHead>AP</TableHead>
          <TableHead>Último movimiento</TableHead>
          <TableHead>Estado del proyecto</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {proyectos.map((proyecto, indice) => (
          <Fragment key={proyecto.id}>
            {orden?.cumplen === indice ? <SeparadorEnTabla columnas={COLUMNAS} /> : null}
            <FilaDeProyectoEnLaTabla proyecto={proyecto} {...resto} />
          </Fragment>
        ))}
      </TableBody>
    </TablaDeLista>
  )
}
