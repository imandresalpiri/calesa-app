'use client'

import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { CampoVa } from '@/shared/ui/rejilla/campo-va'
import { errorDelLado, tarjetasEnSuOrden } from '@/shared/lib/acomodo/alineacion'
import { esFijo, tituloDe, type ModeloDelAcomodo } from '@/shared/lib/acomodo/modelo'
import { dondeEstaElCampo } from '@/shared/lib/acomodo/edicion-de-los-campos'
import type { EditorDelAcomodo } from './use-editor-del-acomodo'
import { SelectDelAncho } from './select-del-ancho'

export const OBLIGATORIO = 'Obligatorio: se mueve, no se quita.'
export const SE_APAGA_EN_CAMPOS = 'Para sacarlo del alta, apágalo en «Campos».'

// La nota del control: los obligatorios no se quitan; un campo configurable se apaga en «Campos»; los demás fijos, nada.
const notaDe = (clave: string, modelo: ModeloDelAcomodo) => {
  if (modelo.obligatorios.claves.includes(clave)) return OBLIGATORIO
  return esFijo(modelo, clave) ? null : SE_APAGA_EN_CAMPOS
}

// El inspector de un control: en qué tarjeta va (cambiarla lo lleva al final de la otra) su ancho y de qué lado va. Ninguno se quita aquí.
export function InspectorDelCampo({ clave, editor }: { clave: string; editor: EditorDelAcomodo }) {
  const { trabajo, modelo } = editor
  const donde = dondeEstaElCampo(trabajo, clave)
  const campo = donde?.tarjeta.campos[donde.indice]
  if (donde === null || campo === undefined) return null
  const tarjetas = tarjetasEnSuOrden(trabajo.tarjetas)
  const nota = notaDe(clave, modelo)
  return (
    <div data-inspector-del-campo={clave} className="grid min-w-0 gap-4">
      <CampoSeleccion
        nombre="acomodo-tarjeta-del-campo"
        etiqueta="Tarjeta"
        opciones={tarjetas.map((t) => ({ valor: t.id, etiqueta: tituloDe(t, modelo) }))}
        value={donde.tarjeta.id}
        disabled={editor.ocupado}
        onChange={(evento) => {
          editor.moverCampo(clave, {
            tarjeta: evento.target.value,
            indice: Number.MAX_SAFE_INTEGER,
          })
        }}
      />
      <SelectDelAncho
        clave={clave}
        etiqueta="Ancho"
        ancho={campo.ancho}
        ocupado={editor.ocupado}
        alElegir={(ancho) => {
          editor.cambiarAnchoDeCampo(clave, ancho)
        }}
      />
      <CampoVa
        como="Como la tarjeta"
        valor={campo.alineacion}
        ocupado={editor.ocupado}
        error={errorDelLado(campo.alineacion)}
        alElegir={(valor) => {
          editor.cambiarAlineacionDeCampo(clave, valor)
        }}
      />
      {nota === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{nota}</p>
      )}
    </div>
  )
}
