'use client'

import type { ReactNode } from 'react'
import { CLAVE_DE_SECCION_DEL_ITEM } from '@/shared/lib/filtros'
import { Drawer } from '@/shared/ui/drawer'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import { LineaDeTiempoDelItemDiferida } from './diferidos'

type Props = {
  unidad: UnidadAbierta
  // El hueco «Historial» entero, ya dibujado por el servidor: se monta al abrir «Ver todo».
  completo: ReactNode
}

// El seguimiento de un ítem en su panel: la línea de tiempo corta y, con «Ver todo», el historial entero en un drawer (`?seccion=historial`, sin soltar `?item=`: un `?panel=` cerraría el panel).
export function HistorialCortoDelItem({ unidad, completo }: Props) {
  const panel = usePanelPorUrl('historial', [], { clave: CLAVE_DE_SECCION_DEL_ITEM })
  return (
    <div className="grid min-w-0 gap-1" data-historial-del-item>
      <p className="text-(length:--text-sm) font-medium text-(--color-ink-soft)">Historial</p>
      <LineaDeTiempoDelItemDiferida
        unidad={unidad}
        verTodo={() => {
          panel.abrir()
        }}
      />
      <Drawer abierto={panel.abierto} alCerrar={panel.cerrar} titulo="Historial" ancho="amplio">
        {completo}
      </Drawer>
    </div>
  )
}
