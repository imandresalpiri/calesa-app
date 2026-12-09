'use client'

import type { useEditorDeLaHoja } from '../../hooks/use-editor-de-la-hoja'
import type { SinLugar } from '../inspector/sin-lugar-en-la-hoja'
import { DrawerDelInspector } from './drawer-del-inspector'
import { DrawerSinLugar } from './drawer-sin-lugar'
import { ModalDeAvisosDelDiseno } from './modal-de-avisos-del-diseno'

type Props = {
  hoja: ReturnType<typeof useEditorDeLaHoja>
  sinLugar: SinLugar
}

// Lo que el editor abre aparte del lienzo, siempre montado y cerrado (así se desliza): el inspector de la pieza elegida y «Sin lugar en la hoja» (drawers al costado, uno a
// la vez) y los avisos del diseño (modal).
export function PanelesDeLaHoja({ hoja, sinLugar }: Props) {
  const { editor, panel } = hoja
  return (
    <>
      <DrawerDelInspector
        elegida={hoja.elegida}
        apoyo={hoja.apoyo}
        elegir={hoja.elegir}
        alQuitar={hoja.quitar}
        alUbicar={hoja.ubicar}
      />
      <DrawerSinLugar
        abierto={panel.sinLugar}
        alCerrar={panel.cerrar}
        sinLugar={sinLugar}
        editor={editor}
        alAgregar={hoja.agregar}
        alAgregarElVehiculo={hoja.agregarElVehiculo}
      />
      <ModalDeAvisosDelDiseno
        abierto={panel.avisos}
        alCerrar={panel.cerrar}
        rechazo={editor.rechazo}
        avisos={editor.avisos}
        alIrALaPieza={hoja.elegir}
      />
    </>
  )
}
