'use client'

import type { ComponentProps } from 'react'
import { VistaDeStock } from '@/modules/repuestos/pantallas/stock-vista'
import { BuscadorDeProyectoDestino } from './buscador-de-proyecto-destino'

type Props = Omit<ComponentProps<typeof VistaDeStock>, 'campoDeProyecto'>

// La vista «Stock» con su campo «Proyecto destino» (8.10-3, D2): la compone `src/app` porque el área `stock` no importa `proyectos`.
export function StockConDestino(props: Props) {
  return (
    <VistaDeStock
      {...props}
      campoDeProyecto={(campo) => <BuscadorDeProyectoDestino {...campo} />}
    />
  )
}
