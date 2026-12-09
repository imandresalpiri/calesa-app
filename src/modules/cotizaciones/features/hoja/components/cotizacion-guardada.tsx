'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { Button, buttonVariants } from '@/shared/ui/button'
import { MontoConDecimales } from '@/shared/ui/monto-con-decimales'
import type { CotizacionGuardada as Guardada } from '../../../entities/guardado'
import { rutaDeLaCotizacion, rutaDelPdf } from '../../../entities/ruta-de-la-hoja'
import { useFocoEnLoGuardado } from '../hooks/use-foco-en-lo-guardado'

type Props = {
  cotizacion: Guardada
  // Los «Decimales» de la celda del total de la hoja que se guardó: el total va como en su tarjeta.
  decimales: number | undefined
  // Lo que se guardó fue el pedido que había quedado sin confirmar, no lo de la hoja de ese momento.
  fueReenvio: boolean
  alCotizarOtra: () => void
}

// Lo que se ve al guardar (P1): el número y el total de **lo guardado** (la respuesta de la base, no lo tipeado), «Cotizar otra», «Abrir la cotización» (su página, 4.15-3) y
// «Descargar PDF» (4.18-3b, P6 del 4.18-3). El número es un identificador: va sin separador de miles.
export function CotizacionGuardada({ cotizacion, decimales, fueReenvio, alCotizarOtra }: Props) {
  const titulo = useFocoEnLoGuardado()
  return (
    <section
      aria-labelledby="cotizacion-guardada"
      data-cotizacion-guardada=""
      className="grid gap-3 rounded-(--radius-card) border border-(--color-line-strong) bg-(--color-surface) p-4"
    >
      <h2
        ref={titulo}
        id="cotizacion-guardada"
        tabIndex={-1}
        className="text-(length:--text-lg) font-semibold text-(--color-ink) outline-none"
      >
        Cotización n.º {String(cotizacion.numero)} guardada
      </h2>
      <p className="flex flex-wrap items-baseline gap-x-2 text-(--color-ink)">
        <span className="text-(length:--text-sm) text-(--color-ink-soft)">Total</span>
        <strong
          data-total-guardado=""
          className="text-(length:--text-xl) font-semibold tabular-nums"
        >
          {cotizacion.totalUsd === null ? (
            '—'
          ) : (
            <MontoConDecimales valor={cotizacion.totalUsd} moneda="USD" decimales={decimales} />
          )}
        </strong>
      </p>
      <div role="status">
        {cotizacion.repetido ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">
            Esta cotización ya se había guardado antes de que se cortara la conexión. Lo que ves es
            lo guardado; lo que tipeaste después no se guardó.
          </p>
        ) : fueReenvio ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">
            Se guardó el pedido que había quedado sin confirmar. Lo que tipeaste después no se
            guardó.
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11 md:min-h-8" onClick={alCotizarOtra}>
          Cotizar otra
        </Button>
        <Link
          href={rutaDeLaCotizacion(cotizacion.id) as Route}
          className={buttonVariants({ variant: 'outline', className: 'min-h-11 md:min-h-8' })}
        >
          Abrir la cotización
        </Link>
        {/* Un enlace simple, sin JS propio: el nombre del archivo lo da la ruta. No es un `Link`: la ruta es un route handler y no se precarga. */}
        <a
          href={rutaDelPdf(cotizacion.id)}
          download
          className={buttonVariants({ variant: 'outline', className: 'min-h-11 md:min-h-8' })}
        >
          Descargar PDF
        </a>
      </div>
    </section>
  )
}
