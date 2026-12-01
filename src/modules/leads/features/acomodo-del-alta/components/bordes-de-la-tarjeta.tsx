'use client'

import { EN_LA_VISTA_APILADA_NO_CAMBIA, enFilas } from '@/shared/lib/rejilla/anuncios'
import {
  COLUMNAS_DE_LA_REJILLA,
  type PiezaEnLaRejilla,
  type Tamano,
} from '@/shared/lib/rejilla/rejilla'
import { useTamanoConBorde, type LadoDelBorde } from '@/shared/ui/rejilla/use-tamano-con-borde'
import { ALTO_MAXIMO_DEL_ACOMODO } from '../../../entities/acomodo-del-alta'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'

type Props = {
  nombre: string
  lado: LadoDelBorde
  lugar: PiezaEnLaRejilla
  ocupado: boolean
  topar: (pedido: Partial<Tamano>) => Tamano | null
  alCambiar: (pedido: Partial<Tamano>) => void
  alApilar: () => void
}

const rotulo = (lado: LadoDelBorde, nombre: string, t: Tamano) =>
  lado === 'derecho'
    ? `Ancho de ${nombre}: ${String(t.ancho)} de ${String(COLUMNAS_DE_LA_REJILLA)} columnas`
    : `Alto de ${nombre}: ${enFilas(t.alto)}`

const loQueMide = (lado: LadoDelBorde, t: Tamano) =>
  lado === 'derecho' ? `${String(t.ancho)}/${String(COLUMNAS_DE_LA_REJILLA)}` : enFilas(t.alto)

// Cada borde con un blanco de 44 px sobre su lado: el derecho a todo el alto; el inferior junto a la esquina de la izquierda.
const CLASES: Readonly<Record<LadoDelBorde, { boton: string; tirador: string; medida: string }>> = {
  derecho: {
    boton: 'inset-y-0 -right-[22px] w-[44px] cursor-ew-resize',
    tirador: 'h-8 w-1.5 group-hover:h-10',
    medida: '-top-7',
  },
  inferior: {
    boton: '-bottom-[22px] left-0 h-[44px] w-[44px] cursor-ns-resize',
    tirador: 'h-1.5 w-8 group-hover:w-10',
    medida: 'left-full ml-1',
  },
}

// Un borde de la tarjeta elegida: se arrastra y, mientras, se ve lo que quedaría («6/12», «2 filas»). Es hijo directo de la tarjeta (`useTamanoConBorde`
// la mide por ahí).
function BordeDeLaTarjeta({ nombre, lado, lugar, ocupado, topar, alCambiar, alApilar }: Props) {
  const borde = useTamanoConBorde(lado, lugar, {
    altoMaximo: ALTO_MAXIMO_DEL_ACOMODO,
    topar,
    alCambiar,
    alApilar,
  })
  const clases = CLASES[lado]
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={rotulo(lado, nombre, lugar)}
      data-borde-del-tamano={lado}
      disabled={ocupado}
      onPointerDown={borde.alBajar}
      onPointerMove={borde.alMover}
      onPointerUp={borde.alSubir}
      onPointerCancel={borde.cancelar}
      onKeyDown={borde.alTeclear}
      className={`group absolute z-20 flex touch-none items-center justify-center outline-none disabled:cursor-wait ${clases.boton}`}
    >
      <span aria-hidden className={`rounded-full bg-(--color-accent) ${clases.tirador}`} />
      {borde.tamano === null ? null : (
        <span
          role="status"
          data-tamano-del-borde=""
          className={`absolute rounded-(--radius-sm) bg-(--color-ink) px-1.5 py-0.5 text-(length:--text-xs) whitespace-nowrap text-(--color-paper) tabular-nums ${clases.medida}`}
        >
          {loQueMide(lado, borde.tamano)}
        </span>
      )}
    </button>
  )
}

// Los dos bordes de la tarjeta elegida: su ancho (columnas) y su alto (filas, hasta 6), hasta donde entra (lo dice el anuncio). Fuera del orden del Tab:
// con el teclado, Alt+Shift+flechas sobre la tarjeta.
export function BordesDeLaTarjeta({
  id,
  nombre,
  lugar,
  editor,
}: {
  id: string
  nombre: string
  lugar: PiezaEnLaRejilla
  editor: EditorDelAcomodo
}) {
  const comun = {
    nombre,
    lugar,
    ocupado: editor.ocupado,
    topar: (pedido: Partial<Tamano>) => editor.tamanoQueEntra(id, pedido),
    alCambiar: (pedido: Partial<Tamano>) => {
      editor.cambiarTamano(id, pedido)
    },
    alApilar: () => {
      editor.anunciar(EN_LA_VISTA_APILADA_NO_CAMBIA)
    },
  }
  return (
    <>
      <BordeDeLaTarjeta lado="derecho" {...comun} />
      <BordeDeLaTarjeta lado="inferior" {...comun} />
    </>
  )
}
