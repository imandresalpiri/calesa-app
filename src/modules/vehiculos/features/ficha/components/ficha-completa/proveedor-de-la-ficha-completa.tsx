'use client'

import type { ReactNode } from 'react'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { ContextoDeLaFichaCompleta } from './contexto-de-la-ficha-completa'
import { ModalDeFichaCompletaDiferido } from './diferidos'
import type { PropsDeLaFichaCompleta } from './modal-de-ficha-completa'
import { useFichaCompleta } from './use-ficha-completa'

type Props = Omit<PropsDeLaFichaCompleta, 'abrirEnVehiculos'> & { children: ReactNode }

// La ficha completa en la página del vehículo: un solo `useFichaCompleta()` y un solo modal para todo lo que la abre. Sin «Abrir en Vehículos»: ya se
// está en su ficha.
export function ProveedorDeLaFichaCompleta({ children, ...ficha }: Props) {
  const { abierto, abrir, cerrar } = useFichaCompleta()
  const montar = useAbiertoAlgunaVez(abierto)
  return (
    <ContextoDeLaFichaCompleta
      value={() => {
        abrir()
      }}
    >
      {children}
      {montar ? (
        <ModalDeFichaCompletaDiferido
          {...ficha}
          abierto={abierto}
          alCerrar={cerrar}
          abrirEnVehiculos={false}
        />
      ) : null}
    </ContextoDeLaFichaCompleta>
  )
}
