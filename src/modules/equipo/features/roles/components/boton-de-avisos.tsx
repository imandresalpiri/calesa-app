'use client'

import { BotonDeAvisos as BotonDeAvisosCompartido } from '@/shared/ui/boton-de-avisos'
import { nombreDelBotonDeAvisos } from '../../../entities/avisos-de-roles'

type Props = {
  // «Avisos de Asesor»: el título del modal que abre.
  titulo: string
  cantidad: number
  alAbrir: () => void
  className?: string
}

// El «!» que abre los avisos de un rol o de la página: la matriz no dice nada en línea. Es el botón de avisos compartido, sin número a la vista.
export function BotonDeAvisos({ titulo, cantidad, alAbrir, className }: Props) {
  return (
    <BotonDeAvisosCompartido
      nombre={nombreDelBotonDeAvisos(titulo, cantidad)}
      alAbrir={alAbrir}
      {...(className === undefined ? {} : { className })}
    />
  )
}
