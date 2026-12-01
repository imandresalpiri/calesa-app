'use client'

import { enOrdenDeLectura } from '@/shared/lib/rejilla/rejilla'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { OBLIGATORIOS_DEL_ACOMODO, esControlFijo } from '../../../entities/acomodo-del-alta'
import { tituloDe } from '../../../entities/aplicar-el-acomodo'
import { dondeEstaElCampo } from '../../../entities/edicion-de-los-campos'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'
import { SelectDelAncho } from './select-del-ancho'

export const OBLIGATORIO = 'Obligatorio: se mueve, no se quita.'
export const SE_APAGA_EN_CAMPOS = 'Para sacarlo del alta, apágalo en «Campos».'

// La nota del control: los obligatorios no se quitan; un campo del layout se apaga en «Campos»; los demás fijos, nada.
const notaDe = (clave: string) => {
  if (OBLIGATORIOS_DEL_ACOMODO.includes(clave)) return OBLIGATORIO
  return esControlFijo(clave) ? null : SE_APAGA_EN_CAMPOS
}

// El inspector de un control: en qué tarjeta va (cambiarla lo lleva al final de la otra) y su ancho. Ninguno se quita aquí.
export function InspectorDelCampo({ clave, editor }: { clave: string; editor: EditorDelAcomodo }) {
  const { trabajo, layout } = editor
  const donde = dondeEstaElCampo(trabajo, clave)
  const campo = donde?.tarjeta.campos[donde.indice]
  if (donde === null || campo === undefined) return null
  const tarjetas = enOrdenDeLectura(trabajo.tarjetas, (t) => ({ columna: t.columna, fila: t.fila }))
  const nota = notaDe(clave)
  return (
    <div data-inspector-del-campo={clave} className="grid min-w-0 gap-4">
      <CampoSeleccion
        nombre="acomodo-tarjeta-del-campo"
        etiqueta="Tarjeta"
        opciones={tarjetas.map((t) => ({ valor: t.id, etiqueta: tituloDe(t, layout) }))}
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
      {nota === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{nota}</p>
      )}
    </div>
  )
}
