'use client'

import { NumeroDeLead } from '@/shared/ui/numero-de-lead'
import type { LeadElegible } from '../../../../entities/proyectos/elegibles'

// El número (el que quien mira ve) y el asesor de un lead. Nunca el teléfono.
export function DatosDeLead({ lead }: { lead: LeadElegible }) {
  return (
    <span className="flex min-w-0 flex-wrap gap-x-2">
      <NumeroDeLead numeros={lead.numeros} />
      {lead.asesor ? <span className="break-words">Asesor: {lead.asesor}</span> : null}
    </span>
  )
}
