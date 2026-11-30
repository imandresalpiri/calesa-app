'use client'

import type { VistaDeCompartir } from '@/shared/lib/vista-de-compartir'
import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import { textoDeLaVistaDeLaEmpresa } from '../../../entities/vista-de-compartir'

type Props = {
  vista: VistaDeCompartir
  // Sin `empresa.ajustes.gestionar`: la tarjeta en lectura y el «⋯» lo dice.
  motivo: string | null
  abrir: () => void
}

// La tarjeta «Compartir» de Configuración › Empresa: en qué vista abre «Compartir la cotización» para quien no eligió la suya. Su «⋯» abre el
// modal (`?panel=compartir`).
export function TarjetaDeVistaDeCompartir({ vista, motivo, abrir }: Props) {
  return (
    <TarjetaEditable titulo="Compartir" motivo={motivo} abrir={abrir}>
      <ValoresDeLaTarjeta
        filas={[
          {
            etiqueta: 'Abre «Compartir la cotización» en',
            valor: textoDeLaVistaDeLaEmpresa(vista),
          },
        ]}
      />
    </TarjetaEditable>
  )
}
