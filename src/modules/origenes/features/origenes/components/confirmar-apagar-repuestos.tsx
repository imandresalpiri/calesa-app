'use client'

import { Confirmar } from '@/shared/ui/confirmar'
import { confirmacionDeApagar } from '../../../entities/usa-repuestos'

type Props = {
  nombre: string
  // Los proyectos abiertos, tal como los contó la base (hasta el tope + 1).
  abiertos: number
  abierto: boolean
  enCurso: boolean
  alCerrar: () => void
  alConfirmar: () => Promise<void>
}

// La confirmación de apagar «Usa repuestos» con proyectos abiertos: dice cuántos. Viaja aparte (`diferidos.tsx`): se pide al abrirse.
export function ConfirmarApagarRepuestos({ nombre, abiertos, ...dialogo }: Props) {
  return (
    <Confirmar
      {...dialogo}
      {...confirmacionDeApagar(nombre, abiertos)}
      etiquetaConfirmar="Apagar repuestos"
    />
  )
}
