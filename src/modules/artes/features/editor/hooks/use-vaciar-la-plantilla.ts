'use client'

import { useEffect, useRef } from 'react'
import { avisar, avisarConDeshacer } from '@/shared/ui/toasts'
import { documentoVacio } from '../../../entities/documento'
import type { EditorDeArte } from '../tipos'

const AVISO_DE_VACIAR = 'Plantilla vaciada.'
const YA_HAY_OTROS_CAMBIOS = 'Hiciste otros cambios después: usa Ctrl+Z para volver atrás.'

// «Vaciar la plantilla»: deja el lienzo en blanco (una página sin capas) conservando nombre, formato y origen. Es local y reversible: un paso
// del historial (Ctrl+Z) y un aviso con «Deshacer»; queda como cambio sin guardar hasta guardar.
export function useVaciarLaPlantilla(editor: EditorDeArte): () => void {
  const ultimo = useRef(editor)
  useEffect(() => {
    ultimo.current = editor
  })
  return () => {
    const anterior = editor.estado.documento
    const vacio = documentoVacio()
    editor.despachar({ tipo: 'reemplazar', documento: vacio })
    avisarConDeshacer(AVISO_DE_VACIAR, () => {
      // Sólo si lo último que pasó fue vaciar: si no, «Deshacer» desharía otra cosa.
      const ahora = ultimo.current
      if (ahora.estado.documento === vacio) {
        ahora.despachar({ tipo: 'deshacer' })
      } else if (ahora.estado.documento !== anterior) {
        avisar(YA_HAY_OTROS_CAMBIOS)
      }
    })
  }
}
