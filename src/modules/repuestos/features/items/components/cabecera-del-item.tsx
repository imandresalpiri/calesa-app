import type { ReactNode } from 'react'
import { queEsElItem } from '../../../entities/items/que-es'
import type { FilaDeItem } from '../../../entities/nucleo/item'
import type { ContextoDeLaHoja } from './contexto-de-la-hoja'
import { PortadaDelItem } from './portada-del-item'

type Props = {
  fila: FilaDeItem
  contexto: ContextoDeLaHoja
  // «Cliente · Vehículo» en una línea que abre su ficha (lo arma `src/app`); nulo, ninguna (la Cadena).
  ubicacion: ReactNode
}

// La cabecera del panel del ítem: la descripción grande y, debajo y chicos, su tipo de pieza, su condición y su cantidad; el «⋯» del panel va arriba a la derecha (lo pone el drawer).
export function CabeceraDelItem({ fila, contexto, ubicacion }: Props) {
  const queEs = queEsElItem(fila, contexto.catalogos)
  return (
    <div className="flex min-w-0 items-center gap-3" data-cabecera-del-item>
      <PortadaDelItem descripcion={fila.descripcion} />
      <div className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
        <p className="text-(length:--text-lg) leading-snug font-semibold">{fila.descripcion}</p>
        <p className="text-(length:--text-xs) text-(--color-ink-soft)">
          {queEs ?? 'Sin tipo de pieza ni condición'} · Cantidad{' '}
          <span className="tabular-nums">{fila.cantidad}</span>
        </p>
        {ubicacion}
      </div>
    </div>
  )
}
