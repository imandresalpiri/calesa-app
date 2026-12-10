'use client'

import { FalloDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/fallo-de-la-busqueda'
import { SinCoincidencias } from '@/shared/ui/ficha-en-bloques/sin-coincidencias'
import type { VistaDeLaBusqueda } from '../hooks/use-busqueda-de-seguimientos'
import { EsqueletoDeSeguimientos } from './esqueleto-de-seguimientos'

type Props = {
  vista: Exclude<VistaDeLaBusqueda, 'lista'>
  termino: string
  alLimpiar: () => void
  alReintentar: () => void
}

// Lo que el bloque «Seguimiento» dibuja en lugar de la línea de tiempo mientras busca: la primera lectura (el esqueleto de la línea), el
// fallo con «Reintentar», «Nada con «…»» con «Limpiar búsqueda», o nada (sólo coincidió tu recordatorio, que se ve arriba).
export function EnLugarDeLaLinea({ vista, termino, alLimpiar, alReintentar }: Props) {
  switch (vista) {
    case 'esqueleto':
      return <EsqueletoDeSeguimientos forma="busqueda" />
    case 'fallo':
      return <FalloDeLaBusqueda alReintentar={alReintentar} />
    case 'vacio':
      return <SinCoincidencias termino={termino} alLimpiar={alLimpiar} />
    case 'sin_seguimientos':
      return null
  }
}
