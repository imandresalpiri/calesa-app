'use client'

import { Opciones } from '@/shared/ui/opciones'
import { CampoVa, OPCIONES_DE_ALINEACION } from '@/shared/ui/rejilla/campo-va'
import {
  alineacionDeLosCampos,
  camposEnSuOrden,
  errorDelLado,
} from '@/shared/lib/acomodo/alineacion'
import type { TarjetaDelAcomodo } from '@/shared/lib/acomodo/forma'
import { colocarLasTarjetas, nombreDelControl } from '@/shared/lib/acomodo/modelo'
import type { EditorDelAcomodo } from './use-editor-del-acomodo'
import { CamposDelLugar } from './campos-del-lugar'
import { SelectDelAncho } from './select-del-ancho'
import { TextosDeLaTarjeta } from './textos-de-la-tarjeta'

type Props = { tarjeta: TarjetaDelAcomodo; editor: EditorDelAcomodo }

const TITULO = 'text-(length:--text-sm) font-medium text-(--color-ink)'

// De qué lado van: la tarjeta en el formulario y, si no dicen el suyo, sus campos.
function LadosDeLaTarjeta({ tarjeta, editor }: Props) {
  const errorDeLosCampos = errorDelLado(tarjeta.alineacion_campos)
  return (
    <>
      <CampoVa
        como="Como el formulario"
        valor={tarjeta.alineacion}
        ocupado={editor.ocupado}
        error={errorDelLado(tarjeta.alineacion)}
        alElegir={(valor) => {
          editor.cambiarAlineacionDeTarjeta(tarjeta.id, valor)
        }}
      />
      <Opciones
        etiqueta="Campos, por defecto"
        opciones={OPCIONES_DE_ALINEACION}
        valor={errorDeLosCampos === undefined ? alineacionDeLosCampos(tarjeta) : null}
        deshabilitado={editor.ocupado}
        {...(errorDeLosCampos === undefined ? {} : { error: errorDeLosCampos })}
        alCambiar={(valor) => {
          editor.cambiarAlineacionDeLosCampos(tarjeta.id, valor)
        }}
      />
    </>
  )
}

// El inspector de una tarjeta: sus textos, su lugar en la rejilla, de qué lado va y el ancho de cada control que lleva (en su orden). Cada cambio se aplica en el acto.
export function InspectorDeLaTarjeta({ tarjeta, editor }: Props) {
  const { modelo } = editor
  const colocada = colocarLasTarjetas({ version: 1, tarjetas: [tarjeta] }, modelo, {
    conVacias: true,
  })[0]
  return (
    <div data-inspector-de-la-tarjeta={tarjeta.id} className="@container grid min-w-0 gap-5">
      <TextosDeLaTarjeta
        tarjeta={tarjeta}
        tituloAutomatico={modelo.tituloAutomatico(tarjeta.id)}
        notaAutomatica={modelo.notaAutomatica(colocada?.controles ?? [])}
        editor={editor}
      />
      <div role="group" aria-labelledby="acomodo-lugar" className="grid min-w-0 gap-2">
        <p id="acomodo-lugar" className={TITULO}>
          Lugar en la rejilla
        </p>
        <CamposDelLugar tarjeta={tarjeta} editor={editor} />
      </div>
      <LadosDeLaTarjeta tarjeta={tarjeta} editor={editor} />
      <div role="group" aria-labelledby="acomodo-campos" className="grid min-w-0 gap-2">
        <p id="acomodo-campos" className={TITULO}>
          Ancho de cada campo
        </p>
        {tarjeta.campos.length === 0 ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">
            Sin campos. Para traer uno, arrástralo a esta tarjeta o elígelo y cambia su «Tarjeta».
          </p>
        ) : (
          camposEnSuOrden(tarjeta).map((c) => (
            <SelectDelAncho
              key={c.clave}
              clave={c.clave}
              etiqueta={nombreDelControl(c.clave, modelo)}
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
