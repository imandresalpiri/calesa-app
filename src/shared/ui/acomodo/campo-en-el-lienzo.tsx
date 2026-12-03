'use client'

import { useDraggable } from '@dnd-kit/core'
import { MarcaDeVa } from '@/shared/ui/rejilla/marca-de-va'
import { useTeclasDeLaPieza } from '@/shared/ui/rejilla/use-teclas-de-la-pieza'
import { vaPropio } from '@/shared/lib/acomodo/alineacion'
import { textoDeLaPieza, type PiezaDelAcomodo } from '@/shared/lib/acomodo/forma'
import type { ControlColocado } from '@/shared/lib/acomodo/modelo'
import { UN_CAMPO_NO_CAMBIA_DE_ALTO } from '@/shared/lib/acomodo/edicion-de-los-campos'
import type { DatosDeLoQueSeArrastra } from './caida-en-el-acomodo'
import type { EditorDelAcomodo } from './use-editor-del-acomodo'
import type { DibujarMuestra } from './acomodo-editable'
import { marcoDeLaPieza } from './marco-de-la-pieza'

type Props = { control: ControlColocado; editor: EditorDelAcomodo; dibujarMuestra: DibujarMuestra }

const ARRASTRA_UN_CAMPO: DatosDeLoQueSeArrastra = { clase: 'campo' }

// Un control en su tarjeta del lienzo: lo que dibuja el alta con datos de prueba (`inert`) y encima el botón «Elegir «Correo»», que lo elige con el clic o
// Enter y lo lleva a otro lugar arrastrándolo (a su tarjeta o a otra). Elegido: Alt+flechas lo adelantan o atrasan en su tarjeta, Alt+Shift+←/→ cambian
// su ancho (1/3, 1/2, Entera) y Esc lo suelta. Su botón recibe el puntero sobre el de la tarjeta (`pointer-events-auto`).
export function CampoEnElLienzo({ control, editor, dibujarMuestra }: Props) {
  const pieza: PiezaDelAcomodo = { tipo: 'campo', clave: control.clave }
  const texto = textoDeLaPieza(pieza)
  const nombre = editor.nombres.campo(control.clave)
  const va = vaPropio(editor.trabajo, pieza)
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
        {dibujarMuestra(control)}
      </div>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...listeners}
        aria-label={`Elegir ${nombre}`}
        aria-pressed={elegida}
        aria-describedby={va === null ? undefined : `va-${texto}`}
        data-elegir={texto}
        disabled={editor.ocupado}
        onClick={() => {
          editor.elegir(pieza)
        }}
        onKeyDown={teclas}
        className="pointer-events-auto absolute inset-0 z-10 cursor-pointer touch-none rounded-(--radius-md) outline-none focus-visible:shadow-(--shadow-focus) disabled:cursor-wait"
      >
        <MarcaDeVa id={`va-${texto}`} va={va} />
      </button>
    </div>
  )
}
