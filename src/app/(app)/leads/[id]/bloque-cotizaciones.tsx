import type { RanuraReservada } from '@/modules/cotizaciones'
import { cn } from 'cn'
import { CalculatorIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { buttonVariants } from '@/shared/ui/button'
import { CotizacionesDelLeadConLupa } from './cotizaciones-con-lupa'

type Props = {
  leadId: string
  // La hoja de cotizar con este lead en el primer origen donde quien mira cotiza (la misma de «Cotizar lead» del «⋯» de la cabecera), o null
  // sin `cotizaciones.crear`: la cabecera y el vacío van sin «Cotizar».
  cotizar: string | null
  // Lo que se reserva de la ranura fija mientras llegan las tarjetas.
  ranura: RanuraReservada
}

const ID_DEL_TITULO = 'cotizaciones-titulo'

// El botón principal del bloque: en su cabecera y en su vacío (ahí con `nombre`).
function Cotizar({ destino, nombre }: { destino: string; nombre?: string }) {
  return (
    <Link
      href={destino as Route}
      aria-label={nombre}
      className={cn(buttonVariants({ size: 'sm' }), 'min-h-11 md:min-h-8')}
    >
      <CalculatorIcon aria-hidden />
      Cotizar
    </Link>
  )
}

// «Cotizaciones» de la ficha del lead: la cabecera con su lupa y su botón principal, «Cotizar» (el primer `h2` del bloque, el que enfoca el índice; se ve antes de
// leer), y debajo la fila de tarjetas que lee las 10 más recientes al acercarse. `leads` no conoce `cotizaciones`: lo
// compone esta ruta, como la ficha del vehículo. La `key` empieza de cero con otro lead.
export function BloqueCotizacionesDelLead({ leadId, cotizar, ranura }: Props) {
  return (
    <section aria-labelledby={ID_DEL_TITULO} className="grid min-w-0 gap-2">
      <CotizacionesDelLeadConLupa
        leadId={leadId}
        ranura={ranura}
        idDelTitulo={ID_DEL_TITULO}
        accion={cotizar === null ? null : <Cotizar destino={cotizar} />}
        salidaDelVacio={
          cotizar === null ? null : <Cotizar destino={cotizar} nombre="Cotizar este lead" />
        }
      />
    </section>
  )
}
