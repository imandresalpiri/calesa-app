'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useId, type ReactNode } from 'react'
import { Monto } from '@/shared/ui/monto'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  ROTULO_DEL_COSTO_ESTIMADO,
  type CotizacionAprobadaDeLaFila,
} from '../../../entities/cotizacion-aprobada-de-la-fila'
import {
  encabezadoDePrecio,
  precioDeLaFila,
  type ColumnaDePrecio,
} from '../../../entities/precio-de-la-fila'
import type { Vehiculo } from '../../../entities/vehiculo'
import { CuentaRegresivaDelCierre } from '../../subasta/components/cuenta-regresiva-del-cierre'
import { CostoEstimado } from '../../listado/components/costo-estimado'
import {
  ProveedorDeCompartirLaAprobada,
  type CompartirLaAprobada,
} from '../../listado/hooks/compartir-de-la-aprobada'

const VACIO = <span className="text-(--color-ink-faint)">—</span>

type Props = {
  vehiculo: Pick<
    Vehiculo,
    'precio' | 'atributos' | 'estadoSubasta' | 'situacion' | 'cierreSubastaEn'
  >
  // El precio o la puja: lo resuelve la página con el layout del origen (como la tarjeta de la lista). Con puja no hay fila.
  columnaPrecio: ColumnaDePrecio
  // En un origen de subasta, el instante del servidor con el que se cuenta el cierre; null = no es de subasta.
  cuenta: { ahora: string } | null
  // La fila «Costo estimado», sólo con `cotizaciones.ver` del origen: la aprobada que quien mira ve (o null) y la hoja de cotizar con este vehículo (o null sin `cotizaciones.crear`).
  costo: { aprobada: CotizacionAprobadaDeLaFila | null; cotizar: string | null } | null
  // Qué hace el «Costo estimado»: abrir «Compartir la cotización» de la aprobada (lo da `src/app`: el diálogo es de `cotizaciones`). Null: queda como texto.
  compartir: CompartirLaAprobada | null
}

function Fila({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <>
      <dt className="min-w-0 truncate text-(length:--text-sm) text-(--color-ink-soft)">{rotulo}</dt>
      <dd className="flex min-w-0 items-baseline justify-end gap-2 text-right text-(length:--text-sm) text-(--color-ink)">
        {children}
      </dd>
    </>
  )
}

// «Costo estimado»: la aprobada; sin ella, «—» y «Cotizar» si se puede.
function FilaDelCosto({ aprobada, cotizar }: NonNullable<Props['costo']>) {
  return (
    <Fila rotulo={ROTULO_DEL_COSTO_ESTIMADO}>
      {aprobada === null ? (
        <>
          {VACIO}
          {cotizar === null ? null : (
            <Link
              href={cotizar as Route}
              className="relative text-(--color-primary) underline underline-offset-2 max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-3 max-md:after:content-['']"
            >
              Cotizar
            </Link>
          )}
        </>
      ) : (
        <CostoEstimado aprobada={aprobada} />
      )}
    </Fila>
  )
}

// El nombre del bloque (el de su región, que sólo lee quien usa lector): lo que dicen sus filas.
function nombreDelBloque(deSubasta: boolean, conCosto: boolean): string {
  const base = deSubasta ? 'Subasta' : 'Precio'
  return conCosto ? `${base} y costo` : base
}

// Lo que dice la tarjeta de la lista sobre la subasta y el costo, en la ficha, arriba de «Datos principales»: la cuenta regresiva del cierre (sólo en un vehículo en
// subasta; sin fecha lo dice) y, en filas fijas, el «Precio» (no en un origen con puja: la puja y la compra directa se ven sólo en la tabla) y el «Costo estimado» (el
// botón que abre Compartir de la aprobada; sin aprobada, «—» y «Cotizar» si se puede). Sin nada que decir, no se dibuja. Todo reusa lo de la lista.
export function CostoYSubasta(props: Props) {
  const { vehiculo, columnaPrecio, cuenta, costo, compartir } = props
  const idDelTitulo = useId()
  const precio = precioDeLaFila(vehiculo, columnaPrecio)
  const conCuenta = cuenta !== null && vehiculo.situacion === 'en_subasta'
  const conPrecio = columnaPrecio.tipo === 'precio'
  const conFilas = conPrecio || costo !== null
  if (!conCuenta && !conFilas) return null
  return (
    <ProveedorDeCompartirLaAprobada compartir={costo === null ? null : compartir}>
      <section aria-labelledby={idDelTitulo} className="grid min-w-0 gap-2">
        <h2 id={idDelTitulo} className="sr-only">
          {nombreDelBloque(cuenta !== null, costo !== null)}
        </h2>
        {conCuenta ? (
          <CuentaRegresivaDelCierre
            cierre={vehiculo.cierreSubastaEn}
            ahora={cuenta.ahora}
            className="text-(length:--text-lg) font-semibold"
          />
        ) : null}
        {conFilas ? (
          <dl
            className={`grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 ${conCuenta ? 'border-t border-(--color-line) pt-2' : ''}`}
          >
            {conPrecio ? (
              <Fila rotulo={encabezadoDePrecio(columnaPrecio)}>
                <span className="whitespace-nowrap">
                  {precio === null ? VACIO : <Monto valor={precio.valor} />}
                </span>
              </Fila>
            ) : null}
            {costo === null ? null : <FilaDelCosto {...costo} />}
          </dl>
        ) : null}
      </section>
    </ProveedorDeCompartirLaAprobada>
  )
}

// Mientras se lee la aprobada: la cuenta y la fila del costo, del alto que tendrán.
export function EsqueletoDeCostoYSubasta() {
  return (
    <div aria-hidden className="grid gap-2">
      <Skeleton className="h-7 w-48" />
      <div className="grid gap-2 border-t border-(--color-line) pt-2">
        <Skeleton className="h-5 w-full" />
      </div>
    </div>
  )
}
