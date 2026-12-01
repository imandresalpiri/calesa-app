'use client'

import { useDraggable } from '@dnd-kit/core'
import { useTeclasDeLaPieza } from '@/shared/ui/rejilla/use-teclas-de-la-pieza'
import { textoDeLaPieza, type PiezaDelAcomodo } from '../../../entities/acomodo-del-alta'
import type { ControlColocado } from '../../../entities/aplicar-el-acomodo'
import { UN_CAMPO_NO_CAMBIA_DE_ALTO } from '../../../entities/edicion-de-los-campos'
import type { DatosDeLoQueSeArrastra } from '../hooks/caida-en-el-acomodo'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'
import { ControlDeMuestra, type MuestraDelAlta } from './controles-de-muestra'
import { marcoDeLaPieza } from './marco-de-la-pieza'

type Props = { control: ControlColocado; editor: EditorDelAcomodo; muestra: MuestraDelAlta }

const ARRASTRA_UN_CAMPO: DatosDeLoQueSeArrastra = { clase: 'campo' }

// Un control en su tarjeta del lienzo: lo que dibuja el alta con datos de prueba (`inert`) y encima el botón «Elegir «Correo»», que lo elige con el clic o
// Enter y lo lleva a otro lugar arrastrándolo (a su tarjeta o a otra). Elegido: Alt+flechas lo adelantan o atrasan en su tarjeta, Alt+Shift+←/→ cambian
// su ancho (1/3, 1/2, Entera) y Esc lo suelta. Su botón recibe el puntero sobre el de la tarjeta (`pointer-events-auto`).
export function CampoEnElLienzo({ control, editor, muestra }: Props) {
  const pieza: PiezaDelAcomodo = { tipo: 'campo', clave: control.clave }
  const texto = textoDeLaPieza(pieza)
  const nombre = editor.nombres.campo(control.clave)
  const elegida = editor.elegida?.tipo === 'campo' && editor.elegida.clave === control.clave
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } = useDraggable({
    id: texto,
    data: ARRASTRA_UN_CAMPO,
    disabled: editor.ocupado,
  })
  const teclas = useTeclasDeLaPieza({
    alMover: (direccion) => {
      editor.moverCampoConTeclas(control.clave, direccion)
    },
    alCambiarTamano: (lado, paso) => {
      if (lado === 'ancho') editor.cambiarAnchoDeCampoUnPaso(control.clave, paso)
      else editor.anunciar(UN_CAMPO_NO_CAMBIA_DE_ALTO)
    },
    alSoltar: elegida
      ? () => {
          editor.elegir(null)
        }
      : null,
  })
  return (
    <div
      ref={setNodeRef}
      data-campo-del-lienzo={control.clave}
      data-elegida={elegida ? '' : undefined}
      className={`relative min-w-0 rounded-(--radius-md) ${marcoDeLaPieza(elegida)} ${isDragging ? 'opacity-50' : ''}`}
    >
      <div inert className="pointer-events-none">
        <ControlDeMuestra control={control} muestra={muestra} />
      </div>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...listeners}
        aria-label={`Elegir ${nombre}`}
        aria-pressed={elegida}
        data-elegir={texto}
        disabled={editor.ocupado}
        onClick={() => {
          editor.elegir(pieza)
        }}
        onKeyDown={teclas}
        className="pointer-events-auto absolute inset-0 z-10 cursor-pointer touch-none rounded-(--radius-md) outline-none focus-visible:shadow-(--shadow-focus) disabled:cursor-wait"
      />
    </div>
  )
}
