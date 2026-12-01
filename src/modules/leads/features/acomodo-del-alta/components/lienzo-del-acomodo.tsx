'use client'

import { DndContext, DragOverlay, useDroppable } from '@dnd-kit/core'
import { useMemo } from 'react'
import { createPortal } from 'react-dom'
import type { MarcaDibujada } from '@/shared/lib/rejilla/geometria'
import { pistasDeLasFilas } from '@/shared/lib/rejilla/rejilla'
import { MarcaEnLaRejilla } from '@/shared/ui/rejilla/marca-en-la-rejilla'
import { MarcoEscalado } from '@/shared/ui/rejilla/marco-escalado'
import { colocarLasTarjetas, type TarjetaColocada } from '../../../entities/aplicar-el-acomodo'
import { RejillaDelAlta } from '../../alta/components/rejilla-del-alta'
import { REJILLA_DEL_ACOMODO, type DatosDeDondeCae } from '../hooks/caida-en-el-acomodo'
import { useArrastreDelAcomodo } from '../hooks/use-arrastre-del-acomodo'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'
import { ANCHO_DE_LA_VISTA, type VistaDelAcomodo } from '../hooks/use-vista-del-acomodo'
import { CampoEnElLienzo } from './campo-en-el-lienzo'
import type { MuestraDelAlta } from './controles-de-muestra'
import { TarjetaEnElLienzo } from './tarjeta-en-el-lienzo'

export const ETIQUETA_DEL_LIENZO = 'Formulario en edición'
export const SIN_CAMPOS = 'Sin campos'

const RECIBE_UNA_TARJETA: DatosDeDondeCae = { acepta: 'tarjeta' }

type Props = { editor: EditorDelAcomodo; vista: VistaDelAcomodo; muestra: MuestraDelAlta }

// Lo que sigue al puntero mientras se arrastra: el nombre de la tarjeta o del control (fuera del lienzo escalado, a tamaño real).
function LoQueSeArrastra({ nombre }: { nombre: string | null }) {
  if (typeof document === 'undefined') return null
  return createPortal(
    <DragOverlay dropAnimation={null}>
      {nombre === null ? null : (
        <span className="inline-flex rounded-(--radius-md) bg-(--color-ink) px-2 py-1 text-(length:--text-sm) text-(--color-paper) shadow-(--shadow-md)">
          {nombre}
        </span>
      )}
    </DragOverlay>,
    document.body,
  )
}

type PropsDeLaRejilla = Props & {
  tarjetas: TarjetaColocada[]
  pistas: string
  marca: MarcaDibujada | null
}

// La rejilla de las tarjetas, que recibe lo que se suelta: va dentro del `<DndContext>` (un `useDroppable` de afuera no se registra en él).
function RejillaDelLienzo({ editor, vista, muestra, tarjetas, pistas, marca }: PropsDeLaRejilla) {
  const rejilla = useDroppable({ id: REJILLA_DEL_ACOMODO, data: RECIBE_UNA_TARJETA })
  return (
    <RejillaDelAlta
      tarjetas={tarjetas}
      pistas={pistas}
      sinControles={SIN_CAMPOS}
      dibujarControl={(control) => (
        <CampoEnElLienzo control={control} editor={editor} muestra={muestra} />
      )}
      dibujarTarjeta={(tarjeta, bloque) => (
        <TarjetaEnElLienzo
          tarjeta={tarjeta}
          bloque={bloque}
          editor={editor}
          marca={marca}
          apilada={vista === 'celular'}
        />
      )}
      lienzo={{
        rejilla: REJILLA_DEL_ACOMODO,
        ref: rejilla.setNodeRef,
        marca: <MarcaEnLaRejilla marca={marca} en={REJILLA_DEL_ACOMODO} />,
      }}
    />
  )
}

// El lienzo del editor del acomodo: «Nuevo lead» dibujado con la misma `<RejillaDelAlta>` del alta, a la vista elegida (escalado para entrar), con datos de
// prueba; también las tarjetas vacías («Sin campos») y una fila libre debajo de todo. Cada tarjeta y cada control se elige con un clic y se mueve
// arrastrándolo: la tarjeta a un lugar libre de la rejilla, el control a otro lugar de su tarjeta o a otra.
export function LienzoDelAcomodo({ editor, vista, muestra }: Props) {
  const { trabajo, layout } = editor
  const tarjetas = useMemo(
    () => colocarLasTarjetas(trabajo, layout, { telefonosExtra: true, conVacias: true }),
    [trabajo, layout],
  )
  const pistas = useMemo(
    () =>
      pistasDeLasFilas(
        tarjetas.map((t) => t.lugar),
        1,
      ),
    [tarjetas],
  )
  const arrastre = useArrastreDelAcomodo(editor)
  return (
    <MarcoEscalado
      ancho={ANCHO_DE_LA_VISTA[vista]}
      vista={vista}
      marca="lienzo-del-acomodo"
      etiqueta={ETIQUETA_DEL_LIENZO}
    >
      <div className="@container/alta grid min-w-0 p-4">
        <DndContext {...arrastre.contexto}>
          <RejillaDelLienzo
            editor={editor}
            vista={vista}
            muestra={muestra}
            tarjetas={tarjetas}
            pistas={pistas}
            marca={arrastre.marca}
          />
          <LoQueSeArrastra nombre={arrastre.nombre} />
        </DndContext>
      </div>
    </MarcoEscalado>
  )
}
