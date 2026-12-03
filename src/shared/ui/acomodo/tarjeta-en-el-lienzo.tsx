'use client'

import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import { EN_LA_VISTA_APILADA, EN_LA_VISTA_APILADA_NO_CAMBIA } from '@/shared/lib/rejilla/anuncios'
import type { MarcaDibujada } from '@/shared/lib/rejilla/geometria'
import type { PiezaEnLaRejilla } from '@/shared/lib/rejilla/rejilla'
import type { AccionDeMenu } from '@/shared/ui/lista/acciones'
import { MasAcciones } from '@/shared/ui/lista/mas-acciones'
import { A_TAMANO_REAL } from '@/shared/ui/rejilla/marco-escalado'
import { MarcaEnLaRejilla } from '@/shared/ui/rejilla/marca-en-la-rejilla'
import { MarcaDeVa } from '@/shared/ui/rejilla/marca-de-va'
import { useTeclasDeLaPieza } from '@/shared/ui/rejilla/use-teclas-de-la-pieza'
import { vaPropio } from '@/shared/lib/acomodo/alineacion'
import { textoDeLaPieza, type PiezaDelAcomodo } from '@/shared/lib/acomodo/forma'
import type { TarjetaColocada } from '@/shared/lib/acomodo/modelo'
import { MUEVE_SUS_CAMPOS } from '@/shared/lib/acomodo/edicion'
import {
  idDeLaTarjetaQueRecibe,
  type DatosDeDondeCae,
  type DatosDeLoQueSeArrastra,
} from './caida-en-el-acomodo'
import type { EditorDelAcomodo } from './use-editor-del-acomodo'
import { BordesDeLaTarjeta } from './bordes-de-la-tarjeta'
import { marcoDeLaPieza } from './marco-de-la-pieza'

type Props = {
  tarjeta: TarjetaColocada
  // El `<Bloque>` de la tarjeta con sus controles de muestra (cada uno con su botón de elegir).
  bloque: ReactNode
  // El lugar donde se dibuja, que con tarjetas arriba y abajo no es el del diseño: sus bordes se miden ahí.
  dibujada: PiezaEnLaRejilla
  editor: EditorDelAcomodo
  marca: MarcaDibujada | null
  // La vista apila las tarjetas (Celular): ni se arrastran ni tienen bordes; Alt+flechas lo dicen.
  apilada: boolean
}

const ARRASTRA_UNA_TARJETA: DatosDeLoQueSeArrastra = { clase: 'tarjeta' }
const RECIBE_UN_CAMPO: DatosDeDondeCae = { acepta: 'campo' }

// El «⋯» de la tarjeta elegida: «Quitar», apagado con su motivo si lleva algún control (nada se quita del formulario aquí).
function MenuDeLaTarjeta({
  id,
  nombre,
  vacia,
  editor,
}: {
  id: string
  nombre: string
  vacia: boolean
  editor: EditorDelAcomodo
}) {
  const acciones: AccionDeMenu[] = [
    {
      tipo: 'accion',
      clave: 'quitar',
      etiqueta: 'Quitar',
      destructiva: true,
      deshabilitada: editor.ocupado || !vacia,
      alElegir: () => {
        editor.quitar(id)
      },
    },
    ...(vacia ? [] : [{ tipo: 'nota' as const, clave: 'motivo', texto: MUEVE_SUS_CAMPOS }]),
  ]
  return (
    <div
      className={`${A_TAMANO_REAL} absolute -top-3 right-1 z-20 rounded-(--radius-md) bg-(--color-surface) shadow-(--shadow-sm)`}
    >
      <MasAcciones nombre={nombre} acciones={acciones} conBorde />
    </div>
  )
}

// Una tarjeta del lienzo en su lugar de la rejilla: debajo, el botón «Elegir «Contacto»» (la elige con el clic o Enter y la mueve arrastrándola: la
// marca dice dónde cae); encima, el bloque que dibuja el alta, que deja pasar el puntero salvo en los botones de sus controles. Recibe los controles que se
// sueltan sobre ella. Elegida, lleva sus bordes, su «⋯» y las teclas: Alt+flechas la mueven una celda, Alt+Shift+flechas cambian su ancho (←/→) o su
// alto (↑/↓) y Esc la suelta.
export function TarjetaEnElLienzo({ tarjeta, bloque, dibujada, editor, marca, apilada }: Props) {
  const pieza: PiezaDelAcomodo = { tipo: 'tarjeta', id: tarjeta.id }
  const texto = textoDeLaPieza(pieza)
  const nombre = editor.nombres.tarjeta(tarjeta.id)
  const va = vaPropio(editor.trabajo, pieza)
  const elegida = editor.elegida?.tipo === 'tarjeta' && editor.elegida.id === tarjeta.id
  const recibe = idDeLaTarjetaQueRecibe(tarjeta.id)
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } = useDraggable({
    id: texto,
    data: ARRASTRA_UNA_TARJETA,
    disabled: editor.ocupado || apilada,
  })
  const { setNodeRef: setDestinoRef } = useDroppable({ id: recibe, data: RECIBE_UN_CAMPO })
  const teclas = useTeclasDeLaPieza({
    alMover: (direccion) => {
      if (apilada) editor.anunciar(EN_LA_VISTA_APILADA)
      else editor.moverTarjetaConTeclas(tarjeta.id, direccion)
    },
    alCambiarTamano: (lado, paso) => {
      if (apilada) editor.anunciar(EN_LA_VISTA_APILADA_NO_CAMBIA)
      else editor.cambiarTamanoUnPaso(tarjeta.id, lado, paso)
    },
    alSoltar: elegida
      ? () => {
          editor.elegir(null)
        }
      : null,
  })
  return (
    <div
      ref={(nodo) => {
        setNodeRef(nodo)
        setDestinoRef(nodo)
      }}
      data-tarjeta-del-lienzo={tarjeta.id}
      data-elegida={elegida ? '' : undefined}
      className={`relative grid min-w-0 rounded-(--radius-card) ${marcoDeLaPieza(elegida)} ${isDragging ? 'opacity-50' : ''}`}
    >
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
        className="absolute inset-0 cursor-pointer touch-none rounded-(--radius-card) outline-none focus-visible:shadow-(--shadow-focus) disabled:cursor-wait"
      />
      <div className="pointer-events-none relative grid min-w-0">{bloque}</div>
      <MarcaDeVa id={`va-${texto}`} va={va} />
      <MarcaEnLaRejilla marca={marca} en={recibe} />
      {elegida && !apilada ? (
        <BordesDeLaTarjeta id={tarjeta.id} nombre={nombre} lugar={dibujada} editor={editor} />
      ) : null}
      {elegida ? (
        <MenuDeLaTarjeta
          id={tarjeta.id}
          nombre={nombre}
          vacia={tarjeta.controles.length === 0}
          editor={editor}
        />
      ) : null}
    </div>
  )
}
