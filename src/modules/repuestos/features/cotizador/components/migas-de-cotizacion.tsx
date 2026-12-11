import { ChevronRightIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { RUTAS } from '@/shared/lib/rutas'

const ENLACE =
  'inline-flex min-h-11 items-center rounded-(--radius-md) px-1 text-(--color-ink-soft) outline-none hover:text-(--color-ink) hover:underline focus-visible:shadow-(--shadow-focus) md:min-h-8'

type Props = {
  proyecto: { id: string; numero: number }
  numero: number
}

// El camino de vuelta de la hoja: «Repuestos › Proyecto N.º 12 › Cotización N.º 3». Los dos primeros son enlaces; «Proyecto» vuelve a la pestaña «Cotizaciones» del proyecto
// (de donde se llega) y el último es donde se está.
export function MigasDeCotizacion({ proyecto, numero }: Props) {
  const separador = (
    <li aria-hidden>
      <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-(--color-ink-faint)" />
    </li>
  )
  return (
    <nav aria-label="Migas" className="min-w-0">
      <ol className="flex min-w-0 flex-wrap items-center gap-0.5 text-(length:--text-sm)">
        <li>
          <Link href={RUTAS.repuestos} className={`-ml-1 ${ENLACE}`}>
            Repuestos
          </Link>
        </li>
        {separador}
        <li>
          <Link
            href={`${RUTAS.repuestos}/${proyecto.id}?pestana=cotizaciones` as Route}
            className={ENLACE}
          >
            Proyecto N.º {String(proyecto.numero)}
          </Link>
        </li>
        {separador}
        <li aria-current="page" className="px-1 font-medium">
          Cotización N.º {String(numero)}
        </li>
      </ol>
    </nav>
  )
}
