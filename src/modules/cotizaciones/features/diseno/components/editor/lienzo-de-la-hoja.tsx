'use client'

import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useMemo } from 'react'
import { createPortal } from 'react-dom'
import { EstiloDeTonos, SimbolosDeXCell, type Tono } from '@/shared/ui/xcell'
import type { ContextoDeHoja } from '../../../../entities/binding'
import {
  MEDIDAS_DE_LAS_VISTAS,
  type AnchoDeLaVistaPrevia,
} from '../../../../entities/diseno/anchos-de-la-vista-previa'
import { cifrasDelDiseno } from '../../../../entities/diseno/cifras-del-diseno'
import {
  hojaDeLaVistaPrevia,
  type HojaDeLaVistaPrevia,
} from '../../../../entities/diseno/hoja-del-diseno'
import { nombrarEnLaHoja } from '../../../../entities/diseno/anuncios-de-la-rejilla'
import { seccionesDelLienzo } from '../../../../entities/diseno/lienzo-de-la-hoja'
import type { PiezaDeLaHoja } from '../../../../entities/diseno/pieza-de-la-hoja'
import { dondeVaElVehiculo } from '../../../../entities/diseno/pieza-del-vehiculo'
import { dondeVaElTotal } from '../../../../entities/diseno/total-de-la-hoja'
import { entradasIniciales, indiceDeHoja } from '../../../../entities/entradas'
import { idsDelLienzo } from '../../hooks/ids-del-lienzo'
import { useApoyoDelLienzo } from '../../hooks/use-apoyo-del-lienzo'
import { useArrastreDeLaHoja } from '../../hooks/use-arrastre-de-la-hoja'
import type { EditorDelDiseno } from '../../hooks/use-editor-del-diseno'
import { MarcoEscalado } from '@/shared/ui/rejilla/marco-escalado'
import {
  CabeceraDelLienzo,
  TotalSueltoDelLienzo,
  VehiculoSueltoDelLienzo,
} from './piezas-fijas-del-lienzo'
import { SeccionesDelLienzo } from './secciones-del-lienzo'

type Props = {
  origen: { id: string; nombre: string }
  editor: EditorDelDiseno
  // Los parámetros de la versión, para las cifras de prueba.
  params: unknown
  tonos: readonly Tono[]
  vista: AnchoDeLaVistaPrevia
  elegida: PiezaDeLaHoja | null
  elegir: (pieza: PiezaDeLaHoja | null) => void
  alAnunciar: (texto: string) => void
}

export const ETIQUETA_DEL_LIENZO = 'Hoja en edición'

function useContexto(hoja: HojaDeLaVistaPrevia, definicion: unknown, params: unknown) {
  const respuesta = useMemo(() => cifrasDelDiseno(definicion, params), [definicion, params])
  const indice = useMemo(
    () => indiceDeHoja(hoja.secciones, hoja.cabecera.modos, hoja.cabecera.modoPorDefecto),
    [hoja.secciones, hoja.cabecera.modos, hoja.cabecera.modoPorDefecto],
  )
  return useMemo<ContextoDeHoja>(
    () => ({ indice, entradas: entradasIniciales(indice), respuesta }),
    [indice, respuesta],
  )
}

// Lo que sigue al puntero mientras se arrastra: el nombre de la pieza o la sección (fuera del lienzo escalado, a tamaño real).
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

// Arriba y abajo de la hoja: lo de siempre (1 rem) y, achicada, lo que falta para que entren el «⋯» de una pieza de la primera fila y el «+» de una de la última,
// que van fuera de ella a tamaño real (2,5 rem con su separación): el marco los cortaría. Los 4 rem son lo que ya hay entre la pieza y el borde de la hoja (la
// cabecera, arriba; «Sumar una pieza aquí», abajo).
const AIRE = 'py-[max(1rem,calc(2.5rem/var(--zoom-del-lienzo,1)_-_4rem))]'

// El lienzo del editor de la hoja: la hoja dibujada con los componentes de `/cotizaciones/nuevo` a la vista elegida (escalada para entrar), con cifras de prueba.
// Cada pieza se elige con un clic y se mueve arrastrándola a un lugar libre (de su sección o de otra); cada sección y el bloque «Avanzado», igual en la rejilla
// de las secciones. La cabecera se elige; la tarjeta del total suelta, en el bloque, y la del vehículo suelta, arriba de las secciones, sólo si todavía no
// están en una sección (un diseño de antes: su inspector las ubica). «+ Sección principal» y «+ Sección avanzada» van arriba, fuera del lienzo (`sumar-seccion.tsx`).
export function LienzoDeLaHoja({
  origen,
  editor,
  params,
  tonos,
  vista,
  elegida,
  elegir,
  alAnunciar,
}: Props) {
  const { trabajo, definicion } = editor
  const secciones = useMemo(() => seccionesDelLienzo(trabajo, definicion), [trabajo, definicion])
  const hoja = useMemo(
    () => hojaDeLaVistaPrevia(origen, trabajo, definicion, tonos),
    [origen, trabajo, definicion, tonos],
  )
  const contexto = useContexto(hoja, definicion, params)
  const ids = useMemo(() => idsDelLienzo(trabajo), [trabajo])
  const nombrar = useMemo(
    () => nombrarEnLaHoja(trabajo, editor.nombresDeNodos),
    [trabajo, editor.nombresDeNodos],
  )
  const arrastre = useArrastreDeLaHoja({
    trabajo,
    ids,
    ocupado: editor.ocupado,
    nombrar,
    alSoltar: (p, caida) => {
      const anuncio = editor.soltar(p, caida)
      if (anuncio !== null) alAnunciar(anuncio)
    },
    alAnunciar,
  })
  const apoyo = useApoyoDelLienzo({
    editor,
    contexto,
    elegida,
    elegir,
    nombrar,
    arrastre,
    alAnunciar,
  })
  return (
    <MarcoEscalado
      {...MEDIDAS_DE_LAS_VISTAS[vista]}
      vista={vista}
      marca="lienzo-de-la-hoja"
      etiqueta={ETIQUETA_DEL_LIENZO}
    >
      <div data-hoja-del-lienzo="" className={`@container/hoja grid min-w-0 gap-4 px-4 ${AIRE}`}>
        <SimbolosDeXCell />
        <EstiloDeTonos tonos={hoja.tonos} />
        <CabeceraDelLienzo hoja={hoja} contexto={contexto} apoyo={apoyo} />
        {dondeVaElVehiculo(trabajo) === null ? <VehiculoSueltoDelLienzo apoyo={apoyo} /> : null}
        <DndContext {...arrastre.contexto}>
          <SeccionesDelLienzo
            secciones={secciones}
            ids={ids}
            avanzado={trabajo.avanzado}
            totalSuelto={
              dondeVaElTotal(trabajo) === null ? (
                <TotalSueltoDelLienzo hoja={hoja} contexto={contexto} apoyo={apoyo} />
              ) : null
            }
            apoyo={apoyo}
          />
          <LoQueSeArrastra nombre={arrastre.nombre} />
        </DndContext>
      </div>
    </MarcoEscalado>
  )
}
