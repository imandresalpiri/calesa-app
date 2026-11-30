'use client'

import type { ClaveDePieza } from '../../../../entities/diseno'
import { textoDeLaPieza, type PiezaDeLaHoja } from '../../../../entities/diseno/pieza-de-la-hoja'
import type { ApoyoDelInspector } from './apoyo-del-inspector'
import { AvisoDeNivel } from './aviso-de-nivel'
import { PiezaDelInspector } from './pieza-del-inspector'

export const ETIQUETA_DEL_INSPECTOR = 'Inspector de la hoja'

type Props = {
  elegida: PiezaDeLaHoja
  apoyo: ApoyoDelInspector
  alQuitar: (clave: ClaveDePieza) => void
  alUbicarElTotal: () => void
}

// El inspector de la hoja (docs/GLOSARIO.md): el cuerpo del drawer de la pieza elegida (su título, la ✕ y Esc son los del drawer): el aviso del nivel si se movió y
// sus campos.
export function InspectorDeLaHoja({ elegida, apoyo, alQuitar, alUbicarElTotal }: Props) {
  return (
    <aside
      aria-label={ETIQUETA_DEL_INSPECTOR}
      data-inspector-de-la-hoja=""
      data-pieza={textoDeLaPieza(elegida)}
      className="@container grid min-w-0 content-start gap-3"
    >
      <AvisoDeNivel editor={apoyo.editor} elegida={elegida} />
      <PiezaDelInspector
        key={textoDeLaPieza(elegida)}
        pieza={elegida}
        apoyo={apoyo}
        alQuitar={alQuitar}
        alUbicarElTotal={alUbicarElTotal}
      />
    </aside>
  )
}
