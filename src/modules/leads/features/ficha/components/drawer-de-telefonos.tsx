'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { SIN_NUMEROS } from '@/shared/lib/numeros-de-lead'
import { Button } from '@/shared/ui/button'
import { Drawer } from '@/shared/ui/drawer'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { useNumeroEscrito } from '@/shared/ui/numero-de-lead'
import { useUltimo } from '@/shared/ui/use-ultimo'
import type { LeadDeFicha } from '../../../entities/ficha'
import { telefonosDeLaFicha } from '../../../entities/telefonos'
import { TelefonosDelPanel } from './telefonos-del-panel'

type Props = {
  // Nula mientras no hay con qué (cargando, no se pudo o el lead ya no se ve): se dibuja `children`.
  ficha: LeadDeFicha | null
  abierto: boolean
  alCerrar: () => void
  puedeConfigurar: boolean
  children?: ReactNode
}

function SoloTelefonos({
  ficha,
  puedeConfigurar,
  alCerrar,
}: {
  ficha: LeadDeFicha
  puedeConfigurar: boolean
  alCerrar: () => void
}) {
  const router = useRouter()
  return (
    <div className="grid gap-4">
      <p className="text-(length:--text-sm) text-(--color-ink-soft)">
        Los demás datos los edita quien tiene el permiso.
      </p>
      <TelefonosDelPanel
        lead={telefonosDeLaFicha(ficha)}
        puedeEditarExtras
        puedeConfigurar={puedeConfigurar}
        alCambiar={router.refresh}
      />
      <div className="flex justify-end border-t border-(--color-line) pt-3">
        <Button type="button" variant="outline" className="min-h-11 md:min-h-9" onClick={alCerrar}>
          Cerrar
        </Button>
      </div>
    </div>
  )
}

// «Editar teléfonos» (`?panel=editar-lead` para quien sólo tiene `leads.telefonos_extra.editar`): los teléfonos y nada más, en un drawer; los
// extras se guardan al momento.
export function DrawerDeTelefonos(props: Props) {
  const { abierto, alCerrar, puedeConfigurar, children } = props
  // Mientras se cierra, sigue mostrando lo que tenía.
  const aLaVista = useUltimo(abierto ? props.ficha : null)
  const ficha = abierto ? props.ficha : aLaVista
  const numero = useNumeroEscrito(ficha?.numeros ?? SIN_NUMEROS)
  return (
    <Drawer
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={ficha ? `Teléfonos de ${ficha.nombre}` : 'Editar teléfonos'}
      descripcion={ficha ? (numero.principal ?? undefined) : undefined}
      ancho="amplio"
      focoAlCerrar={focoDeQuienAbrio}
    >
      {ficha ? (
        <SoloTelefonos ficha={ficha} puedeConfigurar={puedeConfigurar} alCerrar={alCerrar} />
      ) : (
        children
      )}
    </Drawer>
  )
}
