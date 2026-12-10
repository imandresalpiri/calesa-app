import type { Route } from 'next'
import Link from 'next/link'
import type { FilaDeLead } from '../../../entities/listado'
import { haceCuantoSeLeContacto } from '../../../entities/tarjeta-de-lead'
import { rutaDelSeguimientoDeFila } from '../../../entities/ultimo-contacto'
import type { ParaUltimoContacto } from './ultimo-contacto'

const LINEA = 'h-5 min-w-0 truncate text-(length:--text-sm) leading-5 text-(--color-ink)'

// El último seguimiento en una línea de la tarjeta: «Último: hace 21 días · Llamada · Hablamos del precio», que lleva a los seguimientos de la ficha. Si el
// último es privado de otra persona sólo queda cuándo, sin enlace. Sin seguimientos no se dibuja (lo dice la parte derecha).
export function SeguimientoDeTarjeta({
  lead,
  tipo,
  contexto,
}: {
  lead: FilaDeLead
  // El nombre del tipo del último seguimiento; nulo si no se ve o no está en el catálogo.
  tipo: string | null
  contexto: ParaUltimoContacto
}) {
  const { ultimoSeguimientoEn: en, ultimoSeguimiento: detalle } = lead
  if (en === null) {
    return null
  }
  const texto = [`Último: ${haceCuantoSeLeContacto(en, contexto)}`, tipo, detalle?.titulo]
    .filter(Boolean)
    .join(' · ')
  return detalle ? (
    <Link
      href={rutaDelSeguimientoDeFila(lead.id) as Route}
      title={texto}
      className={`${LINEA} block rounded-(--radius-sm) underline-offset-2 hover:underline focus-visible:underline`}
      data-ultimo-seguimiento=""
    >
      {texto}
    </Link>
  ) : (
    <p className={LINEA}>{texto}</p>
  )
}
