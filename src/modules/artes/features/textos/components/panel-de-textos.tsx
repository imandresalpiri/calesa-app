'use client'

import { useState } from 'react'
import type { PropsDelPanelDeTextos } from '../tipos'
import { SelectorDelTexto, type TextoQueSeEdita } from './selector-del-texto'
import { SeccionDelMensajeDelPortal } from './seccion-del-mensaje-del-portal'
import { SeccionDelTextoBase } from './seccion-del-texto-base'

// La pestaña «Textos» del editor de artes: arriba un selector «Texto base de <origen> | Mensaje del portal» y, debajo, el elegido: su vista
// previa con los datos del lienzo y su editor, cada uno de alto fijo (lo largo se desplaza adentro, la pestaña no). Los dos quedan montados y
// el otro se esconde (`hidden`): cada uno guarda su versión y su borrador, y volver a él no los pierde. Cada uno con su guardado.
export function PanelDeTextos({
  origen,
  catalogo,
  textoBase,
  motivoDelTextoBase,
  portal,
  motivoDelPortal,
  datos,
  sinMoneda,
}: PropsDelPanelDeTextos) {
  const [cual, setCual] = useState<TextoQueSeEdita>('base')
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <SelectorDelTexto origen={origen.nombre} valor={cual} alCambiar={setCual} />
      <div hidden={cual !== 'base'}>
        <SeccionDelTextoBase
          origen={origen}
          catalogo={catalogo}
          textoBase={textoBase}
          motivoDelTextoBase={motivoDelTextoBase}
          datos={datos}
          sinMoneda={sinMoneda}
        />
      </div>
      <div hidden={cual !== 'portal'}>
        <SeccionDelMensajeDelPortal
          portal={portal}
          motivoDelPortal={motivoDelPortal}
          datos={datos}
        />
      </div>
    </div>
  )
}
