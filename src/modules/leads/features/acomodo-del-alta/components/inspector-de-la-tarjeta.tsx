'use client'

import { tituloAutomatico } from '../../../entities/acomodo-de-fabrica'
import type { TarjetaDelAcomodo } from '../../../entities/acomodo-del-alta'
import { colocarLasTarjetas, notaAutomatica } from '../../../entities/aplicar-el-acomodo'
import { nombreDelControl } from '../../../entities/nombres-del-acomodo'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'
import { CamposDelLugar } from './campos-del-lugar'
import { SelectDelAncho } from './select-del-ancho'
import { TextosDeLaTarjeta } from './textos-de-la-tarjeta'

const TITULO = 'text-(length:--text-sm) font-medium text-(--color-ink)'

// El inspector de una tarjeta: sus textos, su lugar en la rejilla y el ancho de cada control que lleva (en su orden). Cada cambio se aplica en el acto.
export function InspectorDeLaTarjeta({
  tarjeta,
  editor,
}: {
  tarjeta: TarjetaDelAcomodo
  editor: EditorDelAcomodo
}) {
  const { layout } = editor
  const colocada = colocarLasTarjetas({ version: 1, tarjetas: [tarjeta] }, layout, {
    telefonosExtra: true,
    conVacias: true,
  })[0]
  return (
    <div data-inspector-de-la-tarjeta={tarjeta.id} className="@container grid min-w-0 gap-5">
      <TextosDeLaTarjeta
        tarjeta={tarjeta}
        tituloAutomatico={tituloAutomatico(tarjeta.id, layout)}
        notaAutomatica={notaAutomatica(colocada?.controles ?? [])}
        editor={editor}
      />
      <div role="group" aria-labelledby="acomodo-lugar" className="grid min-w-0 gap-2">
        <p id="acomodo-lugar" className={TITULO}>
          Lugar en la rejilla
        </p>
        <CamposDelLugar tarjeta={tarjeta} editor={editor} />
      </div>
      <div role="group" aria-labelledby="acomodo-campos" className="grid min-w-0 gap-2">
        <p id="acomodo-campos" className={TITULO}>
          Ancho de cada campo
        </p>
        {tarjeta.campos.length === 0 ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">
            Sin campos. Para traer uno, arrástralo a esta tarjeta o elígelo y cambia su «Tarjeta».
          </p>
        ) : (
          tarjeta.campos.map((c) => (
            <SelectDelAncho
              key={c.clave}
              clave={c.clave}
              etiqueta={nombreDelControl(c.clave, layout)}
              ancho={c.ancho}
              ocupado={editor.ocupado}
              alElegir={(ancho) => {
                editor.cambiarAnchoDeCampo(c.clave, ancho)
              }}
            />
          ))
        )}
      </div>
    </div>
  )
}
