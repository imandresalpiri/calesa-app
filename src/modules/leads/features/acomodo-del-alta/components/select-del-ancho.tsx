'use client'

import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import {
  ANCHOS_DEL_CAMPO,
  ETIQUETA_DEL_ANCHO,
  type AnchoDelCampo,
} from '../../../entities/acomodo-del-alta'

const OPCIONES = ANCHOS_DEL_CAMPO.map((a) => ({ valor: a, etiqueta: ETIQUETA_DEL_ANCHO[a] }))

type Props = {
  clave: string
  etiqueta: string
  ancho: AnchoDelCampo
  ocupado: boolean
  alElegir: (ancho: AnchoDelCampo) => void
}

// Cuánto ocupa un control dentro de su tarjeta: 1/3, 1/2 o Entera (en una tarjeta angosta, todos a lo ancho).
export function SelectDelAncho({ clave, etiqueta, ancho, ocupado, alElegir }: Props) {
  return (
    <CampoSeleccion
      nombre={`acomodo-ancho-${clave}`}
      etiqueta={etiqueta}
      opciones={OPCIONES}
      value={ancho}
      disabled={ocupado}
      onChange={(evento) => {
        alElegir(evento.target.value as AnchoDelCampo)
      }}
    />
  )
}
