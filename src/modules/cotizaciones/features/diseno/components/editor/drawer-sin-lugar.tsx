'use client'

import { Drawer } from '@/shared/ui/drawer'
import type { FilaSinLugar } from '../../../../entities/diseno/sin-lugar'
import type { EditorDelDiseno } from '../../hooks/use-editor-del-diseno'
import { SinLugarEnLaHoja, tituloSinLugar } from '../inspector/sin-lugar-en-la-hoja'

type Props = {
  abierto: boolean
  alCerrar: () => void
  filas: readonly FilaSinLugar[]
  editor: EditorDelDiseno
  alAgregar: (fila: FilaSinLugar) => void
}

// «Sin lugar en la hoja (N)» en un drawer al costado (`?panel=sin-lugar`), abierto desde el botón de la barra: no es modal (el lienzo sigue a la mano) y no guarda nada
// tipeado (cada «Agregar» actúa en el acto y elige la pieza, que abre su inspector en el lugar de este drawer).
export function DrawerSinLugar({ abierto, alCerrar, filas, editor, alAgregar }: Props) {
  return (
    <Drawer
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={tituloSinLugar(filas.length)}
      alCostado
      ancho="estrecho"
    >
      <SinLugarEnLaHoja filas={filas} editor={editor} alAgregar={alAgregar} />
    </Drawer>
  )
}
