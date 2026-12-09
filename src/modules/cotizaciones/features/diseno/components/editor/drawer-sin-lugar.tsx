'use client'

import { Drawer } from '@/shared/ui/drawer'
import type { FilaSinLugar } from '../../../../entities/diseno/sin-lugar'
import type { EditorDelDiseno } from '../../hooks/use-editor-del-diseno'
import { SinLugarEnLaHoja, tituloSinLugar, type SinLugar } from '../inspector/sin-lugar-en-la-hoja'

type Props = {
  abierto: boolean
  alCerrar: () => void
  sinLugar: SinLugar
  editor: EditorDelDiseno
  alAgregar: (fila: FilaSinLugar) => void
  alAgregarElVehiculo: () => void
}

// «Sin lugar en la hoja (N)» en un drawer al costado (`?panel=sin-lugar`), abierto desde el botón de la barra: no es modal (el lienzo sigue a la mano) y no guarda nada
// tipeado (cada «Agregar» actúa en el acto y elige la pieza, que abre su inspector en el lugar de este drawer).
export function DrawerSinLugar({
  abierto,
  alCerrar,
  sinLugar,
  editor,
  alAgregar,
  alAgregarElVehiculo,
}: Props) {
  return (
    <Drawer
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={tituloSinLugar(sinLugar.cuantos)}
      alCostado
      ancho="estrecho"
    >
      <SinLugarEnLaHoja
        sinLugar={sinLugar}
        editor={editor}
        alAgregar={alAgregar}
        alAgregarElVehiculo={alAgregarElVehiculo}
      />
    </Drawer>
  )
}
