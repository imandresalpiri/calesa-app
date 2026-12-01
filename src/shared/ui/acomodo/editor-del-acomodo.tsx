'use client'

import { useRef } from 'react'
import { BarraDeCambiosSinGuardar } from '@/shared/ui/barra-de-cambios-sin-guardar'
import { useReservaParaElDrawer } from '@/shared/ui/rejilla/use-reserva-para-el-drawer'
import { useEditorDelAcomodo } from './use-editor-del-acomodo'
import { useRestablecerElAcomodo } from './use-restablecer-el-acomodo'
import type { VistaDelAcomodo } from './use-vista-del-acomodo'
import type { DatosDelEditor } from './acomodo-editable'
import { BarraDelAcomodo } from './barra-del-acomodo'
import { InspectorDelAcomodo } from './inspector-del-acomodo'
import { LienzoDelAcomodo } from './lienzo-del-acomodo'
import { ConfirmarRestablecer } from './restablecer-el-acomodo'

const FORMULARIO = 'guardar-el-acomodo'

type Props = DatosDelEditor & {
  vista: VistaDelAcomodo
  alElegirLaVista: (vista: VistaDelAcomodo) => void
}

// El editor del acomodo (desde 1.024 px): el alta a la vista elegida, editable tocándolo (el lienzo), con todo el ancho. Arriba, la barra («Vista»,
// «Agregar tarjeta», «Restablecer», «Guardar»); el inspector de la pieza elegida (`?pieza=`) en un drawer al costado que no tapa el lienzo
// (`useReservaParaElDrawer`); abajo, la barra de los cambios sin guardar (salir con cambios pregunta). Cada cambio se aplica en el acto; mientras guarda,
// todo espera.
export function EditorDelAcomodo({
  lectura,
  actualizadoEn,
  modelo,
  comoSeGuarda,
  dibujarMuestra,
  vista,
  alElegirLaVista,
}: Props) {
  const editor = useEditorDelAcomodo({ lectura, actualizadoEn, modelo, comoSeGuarda })
  const { guardado } = editor
  const restablecer = useRestablecerElAcomodo(guardado, {
    guardar: comoSeGuarda.guardar,
    fabrica: modelo.fabrica,
  })
  const caja = useRef<HTMLDivElement>(null)
  const reserva = useReservaParaElDrawer(caja, editor.elegida !== null)
  return (
    <div
      ref={caja}
      className="grid min-w-0 gap-3"
      data-editor-del-acomodo=""
      style={reserva > 0 ? { paddingRight: reserva } : undefined}
    >
      <BarraDelAcomodo
        editor={editor}
        restablecer={restablecer}
        vista={vista}
        alElegirLaVista={alElegirLaVista}
      />
      <LienzoDelAcomodo editor={editor} vista={vista} dibujarMuestra={dibujarMuestra} />
      <InspectorDelAcomodo editor={editor} />
      <ConfirmarRestablecer restablecer={restablecer} hayCambios={guardado.hayCambios} />
      <p aria-live="polite" className="sr-only" data-anuncio-del-acomodo="">
        {editor.anuncio}
      </p>
      <form
        id={FORMULARIO}
        hidden
        onSubmit={(e) => {
          e.preventDefault()
          void guardado.guardar()
        }}
      />
      <BarraDeCambiosSinGuardar
        hayCambios={guardado.hayCambios}
        formulario={FORMULARIO}
        guardando={guardado.enCurso}
        alDescartar={guardado.descartar}
      />
    </div>
  )
}
