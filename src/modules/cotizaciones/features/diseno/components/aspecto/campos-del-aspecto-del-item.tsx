'use client'

import type { ReactNode } from 'react'
import { Bloque } from '@/shared/ui/bloque'
import { CampoVa, type PropsDeVa } from '@/shared/ui/rejilla/campo-va'
import type { ItemDeDiseno } from '../../../../entities/diseno'
import type { CambioDeAspectoDeItem } from '../../../../entities/diseno/edicion-del-aspecto'
import { CamposDeEscala } from './campos-de-escala'
import { camposDeTexto } from './campos-de-texto'
import { CamposDelLugar, type PropsDelLugar } from './campos-del-lugar'
import { COMO_LA_SECCION } from './etiquetas-del-aspecto'

type Props = {
  // El prefijo de los nombres de sus campos (`<sección>__<nodo>`).
  base: string
  item: ItemDeDiseno
  // Su lugar en la rejilla («Columna», «Fila», «Ancho», «Alto»); nulo en la celda, que lo tiene a la vista.
  lugar: PropsDelLugar | null
  // De qué lado de su sección va; nulo en «Más opciones», donde ninguna sección es más alta que lo suyo.
  va: PropsDeVa | null
  ocupado: boolean
  // El color de una celda («Color» y «+ Nuevo color»), junto a la letra y el énfasis; nada en los demás ítems.
  color?: ReactNode
  alPoner: (cambios: CambioDeAspectoDeItem) => void
}

// El aspecto de un ítem, a la vista: su lugar en la rejilla de su sección (si no es una celda), de qué lado va, su letra y su énfasis (la tarjeta del vehículo
// no los usa: no los ofrece) y, en una celda, su color.
export function CamposDelAspectoDelItem({ base, item, lugar, va, ocupado, color, alPoner }: Props) {
  return (
    <Bloque titulo="Aspecto" className="mt-2">
      <div className="grid min-w-0 gap-2">
        {lugar === null ? null : <CamposDelLugar {...lugar} />}
        {va === null ? null : <CampoVa {...va} como={COMO_LA_SECCION} />}
        {item.tipo === 'vehiculo' ? null : (
          <div className="grid min-w-0 gap-2 @md:grid-cols-2">
            <CamposDeEscala base={base} ocupado={ocupado} campos={camposDeTexto(item, alPoner)} />
            {color}
          </div>
        )}
      </div>
    </Bloque>
  )
}
