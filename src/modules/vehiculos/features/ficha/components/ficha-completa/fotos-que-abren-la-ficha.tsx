'use client'

import type { ComponentProps } from 'react'
import { FotosDeLaFicha } from '../../../fotos/components/fotos-de-la-ficha'
import { useAbrirLaFichaCompleta } from './contexto-de-la-ficha-completa'

type Props = Omit<ComponentProps<typeof FotosDeLaFicha>, 'alTocar'>

// Las fotos de la cabecera de la ficha, con la foto grande abriendo la ficha completa. La cabecera es de servidor: el contexto se lee acá.
export function FotosQueAbrenLaFicha(props: Props) {
  const abrir = useAbrirLaFichaCompleta()
  return <FotosDeLaFicha {...props} alTocar={abrir ?? undefined} />
}
