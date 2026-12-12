'use client'

import type { ReactNode } from 'react'
import { CLAVE_DE_EDICION_DEL_ITEM } from '@/shared/lib/filtros'
import type { AccionDeMenu } from '@/shared/ui/lista'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { GRUPOS_DEL_ITEM, type ClaveDeGrupo } from '../../../entities/items/grupos-del-item'
import type { FilaDeItem } from '../../../entities/nucleo/item'
import type { ContextoDeLaHoja } from './contexto-de-la-hoja'
import { ModalDelGrupo } from './modal-del-grupo'

type Entrada = {
  fila: FilaDeItem | null
  contexto: ContextoDeLaHoja
  conflicto: string | null
  alRecargar: () => void
}

const EN_LA_URL = { clave: CLAVE_DE_EDICION_DEL_ITEM }

// Lo que el panel del ítem no edita en su lugar (qué es, cantidad y moneda, país de origen) se edita en el modal de su grupo (`?editar=<grupo>`, sin soltar `?item=`: un `?panel=` cerraría
// el panel). Devuelve las líneas «Editar …» para el «⋯» del panel y los modales; sin permiso para editar, ninguna. Cada campo guarda solo; «Listo» sólo cierra.
export function useModalesDelItem({ fila, contexto, conflicto, alRecargar }: Entrada): {
  acciones: AccionDeMenu[]
  modales: ReactNode
} {
  const urls: Record<ClaveDeGrupo, ReturnType<typeof usePanelPorUrl>> = {
    'que-es': usePanelPorUrl('que-es', [], EN_LA_URL),
    cantidades: usePanelPorUrl('cantidades', [], EN_LA_URL),
    origen: usePanelPorUrl('origen', [], EN_LA_URL),
  }
  if (fila === null) return { acciones: [], modales: null }
  const acciones: AccionDeMenu[] = contexto.editable
    ? GRUPOS_DEL_ITEM.map((grupo) => ({
        tipo: 'accion',
        clave: `editar-${grupo.clave}`,
        etiqueta: `Editar ${grupo.titulo.toLowerCase()}…`,
        despuesDeCerrar: true,
        alElegir: () => {
          urls[grupo.clave].abrir()
        },
      }))
    : []
  const modales = contexto.editable
    ? GRUPOS_DEL_ITEM.map((grupo) => (
        <ModalDelGrupo
          key={grupo.clave}
          grupo={grupo}
          abierto={urls[grupo.clave].abierto}
          alCerrar={urls[grupo.clave].cerrar}
          fila={fila}
          contexto={contexto}
          conflicto={conflicto}
          alRecargar={alRecargar}
        />
      ))
    : null
  return { acciones, modales }
}
