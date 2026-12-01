'use client'

import type { ComponentProps } from 'react'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'

type Props = Pick<
  ComponentProps<typeof CampoSeleccion>,
  'opciones' | 'value' | 'disabled' | 'error' | 'onChange'
>

// El selector «Abrir «Nuevo lead» en» tal como se ve: lo dibujan el del perfil y su versión en frío (el mismo alto, sin saltos).
export function SelectDelCampoActivo(props: Props) {
  return (
    <CampoSeleccion
      nombre="campo-activo-del-alta"
      etiqueta="Abrir «Nuevo lead» en"
      ayuda="Donde queda el cursor al abrir «Nuevo lead». Sin elegir, el que eligió la empresa."
      {...props}
    />
  )
}
