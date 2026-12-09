'use client'

import { Bloque } from '@/shared/ui/bloque'
import type { LeadDeTelefonos } from '../../../entities/telefonos'
import { useAgregarExtraEnPanel } from '../hooks/use-agregar-extra-en-panel'
import { NumeroDeTelefono } from './numero-de-telefono'
import { TelefonosExtra } from './telefonos-extra'

type Props = {
  lead: LeadDeTelefonos
  puedeEditarExtras: boolean
  puedeConfigurar: boolean
  // Después de agregar, rotular o quitar uno (sin esto, la ficha se relee).
  alCambiar?: () => void
}

// Los teléfonos dentro del drawer de «Editar teléfonos»: el principal y los extras, con el mismo componente y las mismas reglas que el bloque
// de la ficha. Se guardan al momento.
export function TelefonosDelPanel({ lead, puedeEditarExtras, puedeConfigurar, alCambiar }: Props) {
  const apertura = useAgregarExtraEnPanel()
  return (
    <Bloque titulo="Teléfonos">
      <ul className="grid gap-2 text-(length:--text-sm) text-(--color-ink)">
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <NumeroDeTelefono
            numero={lead.telefono}
            codigoDePais={lead.telefonoCc}
            llamable={lead.enCartera}
          />
          <span className="text-(length:--text-xs) text-(--color-ink-soft)">Principal</span>
        </li>
        <TelefonosExtra
          lead={lead}
          puedeAdministrar={puedeEditarExtras}
          apertura={apertura}
          puedeConfigurar={puedeConfigurar}
          alCambiar={alCambiar}
        />
      </ul>
      {puedeEditarExtras ? (
        <p className="mt-3 text-(length:--text-xs) text-(--color-ink-soft)">
          Los extras se guardan al momento.
        </p>
      ) : null}
    </Bloque>
  )
}
