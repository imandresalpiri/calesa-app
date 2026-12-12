'use client'

import type { ReactNode } from 'react'
import { ImagenesDelItemProveedor } from './imagenes-del-item-proveedor'

type Props = {
  itemId: string
  // Lo del ítem (cabecera, estado, datos del pedido y transporte) y, debajo, sus tarjetas, ya compuestas por `src/app`.
  izquierda: ReactNode
  derecha: ReactNode
}

// El marco del panel del ítem: lo del ítem arriba y, debajo, sus tarjetas de alto fijo en una fila (de a dos desde 36 rem de ancho, de a cuatro o cinco desde 64 rem; una columna debajo) y, para quienes lo
// necesitan, la lectura de las imágenes que comparten la portada de la cabecera y la tarjeta «Imágenes». El ancho lo mide el propio panel (`@container`), no la ventana: en la Cadena, que es un panel al
// costado, queda en una columna.
export function ItemEnDosColumnas({ itemId, izquierda, derecha }: Props) {
  return (
    <ImagenesDelItemProveedor itemId={itemId}>
      <div className="@container min-w-0">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          {izquierda}
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 @xl:grid-cols-2 @5xl:auto-cols-fr @5xl:grid-flow-col @5xl:grid-cols-none">
            {derecha}
          </div>
        </div>
      </div>
    </ImagenesDelItemProveedor>
  )
}
