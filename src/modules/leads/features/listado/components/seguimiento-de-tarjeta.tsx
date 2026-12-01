import type { Route } from 'next'
import Link from 'next/link'
import { IconoDelCatalogo } from '@/shared/ui/icono-del-catalogo/icono-del-catalogo'
import type { FilaDeLead } from '../../../entities/listado'
import { haceCuantoSeLeContacto } from '../../../entities/tarjeta-de-lead'
import {
  rutaDelSeguimientoDeFila,
  tipoDeSeguimientoDelCatalogo,
} from '../../../entities/ultimo-contacto'
import type { ParaUltimoContacto } from './ultimo-contacto'

// El último seguimiento en la tarjeta: arriba, en mayúsculas chicas y monoespaciado, «ÚLTIMO SEGUIMIENTO · HACE 21 DÍAS» (o «SIN SEGUIMIENTOS REGISTRADOS»);
// debajo, su tipo y su título, que llevan a los seguimientos de la ficha. Si el último es privado de otra persona sólo queda la fecha: nada debajo. La
// línea de abajo siempre ocupa su alto y se corta con «…»: todas las tarjetas miden lo mismo.
export function SeguimientoDeTarjeta({
  lead,
  contexto,
}: {
  lead: FilaDeLead
  contexto: ParaUltimoContacto
}) {
  const { ultimoSeguimientoEn: en, ultimoSeguimiento: detalle } = lead
  const tipo = detalle ? tipoDeSeguimientoDelCatalogo(contexto.tipos, detalle.tipoId) : null
  return (
    <div className="grid min-w-0 gap-1">
      <p className="font-mono text-(length:--text-xs) tracking-wide text-(--color-ink-soft) uppercase">
        {en === null
          ? 'Sin seguimientos registrados'
          : `Último seguimiento · ${haceCuantoSeLeContacto(en, contexto)}`}
      </p>
      <div className="min-h-5 min-w-0">
        {detalle ? (
          <Link
            href={rutaDelSeguimientoDeFila(lead.id) as Route}
            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1 rounded-(--radius-sm) text-(--color-ink) underline-offset-2 hover:underline focus-visible:underline"
            data-ultimo-seguimiento=""
          >
            <IconoDelCatalogo clave={tipo?.icono} className="size-3.5" deLista />
            <span className="min-w-0 truncate text-(length:--text-sm)">
              {tipo ? `${tipo.nombre}: ` : ''}
              {detalle.titulo}
            </span>
          </Link>
        ) : null}
      </div>
    </div>
  )
}
