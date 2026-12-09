'use client'

import { use } from 'react'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_DE_ESTADO_DE_LA_COTIZACION, PANEL_DE_VISTA_PREVIA } from '../hooks/urls-de-la-hoja'
import { ContextoDeLaVistaPrevia } from './hueco-de-la-vista-previa'

// Lo que abren los pasos «Vista previa» y «Hoja» de la hoja nueva, para el teclado. Esos pasos van fuera del orden de Tab (la tarea de oro «cotizar» no suma paradas
// antes de las celdas; una guardada tiene la vista previa en el «⋯»); estos botones van al final del cierre, después de «Guardar», y se ven sólo cuando les llega el
// foco. Sin `ContextoDeLaVistaPrevia` (el lienzo del editor), nada.
export function PasosConElTeclado() {
  return use(ContextoDeLaVistaPrevia) === null ? null : (
    <>
      <BotonConElTeclado panel={PANEL_DE_VISTA_PREVIA} texto="Vista previa" />
      <BotonConElTeclado panel={PANEL_DE_ESTADO_DE_LA_COTIZACION} texto="Estado de la cotización" />
    </>
  )
}

function BotonConElTeclado({ panel, texto }: { panel: string; texto: string }) {
  const abrir = usePanelPorUrl(panel).abrir
  return (
    <button
      type="button"
      data-con-el-teclado={panel}
      className="sr-only focus-visible:not-sr-only focus-visible:inline-flex focus-visible:min-h-[44px] focus-visible:items-center focus-visible:justify-self-start focus-visible:rounded-(--radius-md) focus-visible:border focus-visible:border-(--color-line) focus-visible:bg-(--color-surface) focus-visible:px-3 focus-visible:text-(length:--text-sm) focus-visible:font-medium focus-visible:shadow-(--shadow-focus) focus-visible:outline-none md:pointer-fine:focus-visible:min-h-8"
      onClick={() => {
        abrir()
      }}
    >
      {texto}
    </button>
  )
}
