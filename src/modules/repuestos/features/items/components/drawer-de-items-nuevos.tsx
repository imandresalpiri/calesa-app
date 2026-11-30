'use client'

import { useMemo } from 'react'
import { Drawer } from '@/shared/ui/drawer'
import type { CatalogosDeLaHoja } from '../../../entities/items/hoja'
import type { FilaDeItem } from '../../../entities/nucleo/item'
import type { EntradaDelAlta } from '../../../entities/items/alta'
import type { ResultadoDelAlta } from '../hooks/use-altas-y-bajas-de-items'
import { FormularioDeAlta } from './formulario-de-alta'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // Cada apertura empieza vacía (el drawer no guarda lo anterior).
  apertura: number
  // Las filas vivas de la hoja y los ids de las que se agregaron en esta apertura: de ahí salen los nombres de la tanda.
  filas: readonly FilaDeItem[]
  ids: readonly string[]
  catalogos: CatalogosDeLaHoja
  alAgregar: (id: string, entrada: EntradaDelAlta) => Promise<ResultadoDelAlta>
  // La hoja llegó a su tope: ya no cabe otro ítem.
  llena: boolean
  focoAlCerrar: () => HTMLElement | true
}

// «Agregar ítem» (`?panel=nuevo-item`): un drawer al costado con un formulario corto (`<FormularioDeAlta>`); lo demás del ítem se completa en su panel. Un ítem agregado queda en la hoja al instante, aunque el drawer siga abierto.
export function DrawerDeItemsNuevos({
  abierto,
  alCerrar,
  apertura,
  filas,
  ids,
  catalogos,
  alAgregar,
  llena,
  focoAlCerrar,
}: Props) {
  const agregados = useMemo(() => {
    const porId = new Map(filas.map((fila) => [fila.id, fila.descripcion]))
    return ids.flatMap((id) => porId.get(id) ?? [])
  }, [filas, ids])
  return (
    <Drawer
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Agregar ítems"
      ancho="amplio"
      focoAlCerrar={focoAlCerrar}
    >
      <FormularioDeAlta
        key={apertura}
        catalogos={catalogos}
        agregados={agregados}
        llena={llena}
        alAgregar={alAgregar}
        alCerrar={alCerrar}
      />
    </Drawer>
  )
}
