import type { Route } from 'next'
import Link from 'next/link'
import { RUTAS } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoVacio } from '@/shared/ui/estados'
import { MENSAJE_DE_LEAD_NO_DISPONIBLE } from '../../../entities/ficha'
import { MENSAJE_DE_LEAD_YA_NO_DISPONIBLE } from '../../../entities/ficha-por-trabajo'

// Un lead que no existe, uno en la papelera, uno sin dueño y uno al que no se tiene acceso se ven
// igual: decir «no tienes permiso» confirmaría que existe. `sinLeads`: quien mira no tiene `leads.ver` (llegó por el trabajo y la razón se terminó, o nunca
// la hubo); no hay listado al que mandarlo. El texto depende de quién mira, nunca del lead.
export function LeadNoDisponible({ sinLeads = false }: { sinLeads?: boolean }) {
  if (sinLeads) {
    return (
      <EstadoVacio
        titulo={MENSAJE_DE_LEAD_YA_NO_DISPONIBLE}
        accion={
          <Link href={RUTAS.inicio as Route} className={buttonVariants({ variant: 'outline' })}>
            Ir a Inicio
          </Link>
        }
      />
    )
  }
  return (
    <EstadoVacio
      titulo={MENSAJE_DE_LEAD_NO_DISPONIBLE}
      descripcion="Vuelve al listado para buscarlo."
      accion={
        <Link href={RUTAS.leads as Route} className={buttonVariants({ variant: 'outline' })}>
          Ir a Leads
        </Link>
      }
    />
  )
}
