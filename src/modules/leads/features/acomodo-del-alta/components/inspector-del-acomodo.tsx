'use client'

import { useState } from 'react'
import { Drawer } from '@/shared/ui/drawer'
import { textoDeLaPieza, type PiezaDelAcomodo } from '../../../entities/acomodo-del-alta'
import { nombreDelControl } from '../../../entities/nombres-del-acomodo'
import { tituloDe } from '../../../entities/aplicar-el-acomodo'
import { enfocarLaPieza } from '../hooks/enfocar-la-pieza'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'
import { InspectorDeLaTarjeta } from './inspector-de-la-tarjeta'
import { InspectorDelCampo } from './inspector-del-campo'

// La última pieza elegida: el drawer se va con su animación mostrando todavía lo que mostraba, no un cuerpo vacío.
function useUltimaElegida(elegida: PiezaDelAcomodo | null): PiezaDelAcomodo | null {
  const [ultima, setUltima] = useState(elegida)
  if (elegida !== null && (ultima === null || textoDeLaPieza(ultima) !== textoDeLaPieza(elegida))) {
    setUltima(elegida)
  }
  return elegida ?? ultima
}

function tituloDelInspector(pieza: PiezaDelAcomodo, editor: EditorDelAcomodo): string {
  if (pieza.tipo === 'campo') return nombreDelControl(pieza.clave, editor.layout)
  const t = editor.trabajo.tarjetas.find((x) => x.id === pieza.id)
  return t === undefined ? '' : `Tarjeta «${tituloDe(t, editor.layout)}»`
}

function Cuerpo({ pieza, editor }: { pieza: PiezaDelAcomodo; editor: EditorDelAcomodo }) {
  if (pieza.tipo === 'campo') return <InspectorDelCampo clave={pieza.clave} editor={editor} />
  const tarjeta = editor.trabajo.tarjetas.find((t) => t.id === pieza.id)
  return tarjeta === undefined ? null : <InspectorDeLaTarjeta tarjeta={tarjeta} editor={editor} />
}

// El inspector de la pieza elegida en un drawer al costado (`?pieza=`), como el de la hoja: elegir una tarjeta o un control lo abre, cerrarlo (✕, Esc) la
// suelta y devuelve el foco a ella. No es modal: el lienzo sigue a la mano y elegir otra pieza cambia lo que muestra. Cada cambio se aplica en el acto
// (lo no guardado lo cuida la barra de la página).
export function InspectorDelAcomodo({ editor }: { editor: EditorDelAcomodo }) {
  const { elegida } = editor
  const mostrada = useUltimaElegida(elegida)
  return (
    <Drawer
      abierto={elegida !== null}
      alCerrar={() => {
        if (elegida !== null) enfocarLaPieza(elegida)
        editor.elegir(null)
      }}
      titulo={mostrada === null ? '' : tituloDelInspector(mostrada, editor)}
      alCostado
      focoAlAbrir={false}
      ancho="estrecho"
    >
      {mostrada === null ? null : (
        <aside
          aria-label="Inspector del acomodo"
          data-inspector-del-acomodo=""
          data-pieza={textoDeLaPieza(mostrada)}
          className="@container grid min-w-0 content-start gap-3"
        >
          <Cuerpo key={textoDeLaPieza(mostrada)} pieza={mostrada} editor={editor} />
        </aside>
      )}
    </Drawer>
  )
}
