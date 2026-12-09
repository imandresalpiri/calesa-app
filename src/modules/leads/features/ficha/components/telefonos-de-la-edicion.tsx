'use client'

import { useId } from 'react'
import type { LeadDeTelefonos } from '../../../entities/telefonos'
import { useAgregarExtraEnPanel } from '../hooks/use-agregar-extra-en-panel'
import { CambiarElPrincipal } from './cambiar-el-principal'
import { ExtraEnLinea } from './extra-en-linea'
import { NumeroDeTelefono } from './numero-de-telefono'
import { TelefonosExtra } from './telefonos-extra'

const TITULO = 'text-(length:--text-sm) font-medium text-(--color-ink)'

// El principal en «Editar lead», en el lugar que le da el acomodo: no se escribe acá; se cambia con «Cambiar el principal» (nulo, no se
// ofrece: el modal abierto desde la lista).
export function PrincipalDeLaEdicion({
  lead,
  cambiar,
}: {
  lead: LeadDeTelefonos
  cambiar: { hayCambios: boolean; alCambiar: () => void } | null
}) {
  const titulo = useId()
  return (
    <div role="group" aria-labelledby={titulo} className="grid gap-1.5">
      <p id={titulo} className={TITULO}>
        Teléfono principal
      </p>
      <p className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 text-(length:--text-sm) text-(--color-ink) md:min-h-9">
        <span>
          <NumeroDeTelefono
            numero={lead.telefono}
            codigoDePais={lead.telefonoCc}
            llamable={lead.enCartera}
          />
        </span>
        {cambiar ? <CambiarElPrincipal {...cambiar} /> : null}
      </p>
    </div>
  )
}

type Props = {
  lead: LeadDeTelefonos
  puedeEditarExtras: boolean
  puedeConfigurar: boolean
  alCambiar: () => void
  // Hay un teléfono escrito y sin agregar.
  alEscribir: (hayAlgo: boolean) => void
}

// Los teléfonos extra en «Editar lead»: la misma lista que la ficha, con «Agregar teléfono» en el lugar. Se guardan al momento.
export function ExtrasDeLaEdicion(props: Props) {
  const { lead, puedeEditarExtras, puedeConfigurar, alCambiar, alEscribir } = props
  const titulo = useId()
  const apertura = useAgregarExtraEnPanel()
  return (
    <div role="group" aria-labelledby={titulo} className="grid gap-2">
      <p id={titulo} className={TITULO}>
        Teléfonos extra
      </p>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 text-(length:--text-sm) text-(--color-ink)">
        <TelefonosExtra
          lead={lead}
          puedeAdministrar={puedeEditarExtras}
          apertura={apertura}
          puedeConfigurar={puedeConfigurar}
          alCambiar={alCambiar}
          enElLugar={{ Formulario: ExtraEnLinea, alEscribir }}
        />
      </ul>
      {puedeEditarExtras ? (
        <p className="text-(length:--text-xs) text-(--color-ink-soft)">
          Los extras se guardan al momento, sin esperar a «Guardar cambios».
        </p>
      ) : null}
    </div>
  )
}
