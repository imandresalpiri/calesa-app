'use client'

import {
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type ClientRect,
  type CollisionDetection,
  type DragMoveEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { useRef, useState } from 'react'
import { EN_LA_VISTA_APILADA } from '@/shared/lib/rejilla/anuncios'
import type { MarcaDibujada } from '@/shared/lib/rejilla/geometria'
import {
  piezaDesde,
  textoDeLaPieza,
  type PiezaDelAcomodo,
} from '../../../entities/acomodo-del-alta'
import {
  REJILLA_DEL_ACOMODO,
  caidaDeLaTarjeta,
  caidaDelCampo,
  type Caida,
  type DatosDeDondeCae,
  type DatosDeLoQueSeArrastra,
} from './caida-en-el-acomodo'
import type { EditorDelAcomodo } from './use-editor-del-acomodo'

// El punto de lo que se arrastra que decide dónde cae: junto a su esquina de arriba a la izquierda (donde quedaría), no el puntero (como la hoja).
const DENTRO_DE_LA_ESQUINA = 8
const puntoDe = (r: ClientRect) => ({
  x: r.left + Math.min(r.width / 2, DENTRO_DE_LA_ESQUINA),
  y: r.top + Math.min(r.height / 2, DENTRO_DE_LA_ESQUINA),
})

// La rejilla recibe también lo que cae debajo de ella: soltar debajo de todo usa la fila siguiente.
const dentro = (p: { x: number; y: number }, r: ClientRect, abajoAbierto: boolean) =>
  p.x >= r.left && p.x <= r.right && p.y >= r.top && (abajoAbierto || p.y <= r.bottom)

// Una tarjeta sólo cae en la rejilla y un control sólo en una tarjeta, donde está su punto.
const deteccion: CollisionDetection = ({
  active,
  collisionRect,
  droppableContainers,
  droppableRects,
}) => {
  const clase = (active.data.current as DatosDeLoQueSeArrastra | undefined)?.clase
  const punto = puntoDe(collisionRect)
  for (const c of droppableContainers) {
    const acepta = (c.data.current as DatosDeDondeCae | undefined)?.acepta
    const rect = droppableRects.get(c.id)
    if (
      acepta === clase &&
      rect !== undefined &&
      dentro(punto, rect, c.id === REJILLA_DEL_ACOMODO)
    ) {
      return [{ id: c.id, data: { droppableContainer: c, value: 0 } }]
    }
  }
  return []
}

const mismaMarca = (a: MarcaDibujada | null, b: MarcaDibujada | null) =>
  a === b || (a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b))

// «Notas: columna 7, fila 2.»: el texto de la marca tras el nombre.
const enLaFrase = (texto: string) => {
  const t = `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`
  return t.endsWith('.') ? t : `${t}.`
}

// Lo que se suelta: la tarjeta a su celda, el control a su lugar; en la vista que apila, sólo se anuncia.
function soltar(editor: EditorDelAcomodo, caida: Caida) {
  if (caida.tipo === 'apilada') editor.anunciar(EN_LA_VISTA_APILADA)
  else if (caida.tipo === 'tarjeta') editor.moverTarjetaA(caida.id, caida.posicion)
  else editor.moverCampo(caida.clave, caida.destino)
}

// El arrastre del lienzo del acomodo con el puntero (el clic elige; arrastrar 6 px mueve): una tarjeta a un lugar libre de la rejilla, un control a otro
// lugar de su tarjeta o a otra. Nada se mueve mientras se arrastra (el lienzo va escalado con `zoom`): la marca dice dónde cae y si se puede, y el cambio
// se aplica al soltar. Con el teclado: Alt+flechas sobre la pieza elegida y el inspector.
export function useArrastreDelAcomodo(editor: EditorDelAcomodo) {
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const [activo, setActivo] = useState<PiezaDelAcomodo | null>(null)
  const [marca, setMarca] = useState<MarcaDibujada | null>(null)
  const caida = useRef<Caida | null>(null)
  const ultima = useRef<MarcaDibujada | null>(null)
  const anunciado = useRef<string | null>(null)
  const { trabajo, nombres } = editor
  const nombreDe = (id: UniqueIdentifier) => {
    const p = piezaDesde(String(id))
    if (p === null) return String(id)
    return p.tipo === 'tarjeta' ? nombres.tarjeta(p.id) : nombres.campo(p.clave)
  }
  const terminar = () => {
    setActivo(null)
    setMarca(null)
    caida.current = null
    ultima.current = null
    anunciado.current = null
  }
  // El lugar bajo el punto sale de las colisiones de este paso (`over` llega un paso tarde).
  const alMoverse = ({ active, collisions }: DragMoveEvent) => {
    const pieza = piezaDesde(String(active.id))
    const rect = active.rect.current.translated
    const en = collisions?.[0]?.id
    let bajo = null
    if (pieza !== null && en !== undefined && rect !== null) {
      bajo =
        pieza.tipo === 'tarjeta'
          ? caidaDeLaTarjeta(trabajo, nombres, pieza.id, puntoDe(rect))
          : caidaDelCampo(trabajo, nombres, { clave: pieza.clave, en: String(en) }, puntoDe(rect))
    }
    caida.current = bajo?.caida ?? null
    const nueva = bajo?.marca ?? null
    ultima.current = nueva
    setMarca((antes) => (mismaMarca(antes, nueva) ? antes : nueva))
  }
  const alTerminar = () => {
    const donde = caida.current
    terminar()
    if (!editor.ocupado && donde !== null) soltar(editor, donde)
  }
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `Tomaste ${nombreDe(active.id)}.`,
    // Sólo cuando cambia lo que dice la marca: «Notas: columna 7, fila 2.», «Correo: antes de «Edad».».
    onDragMove: ({ active }) => {
      const m = ultima.current
      const texto = m === null ? null : `${nombreDe(active.id)}: ${enLaFrase(m.texto)}`
      if (texto === null || texto === anunciado.current) return undefined
      anunciado.current = texto
      return texto
    },
    onDragOver: () => undefined,
    // Lo que se movió lo dice la región del editor («Moviste…»).
    onDragEnd: () => undefined,
    onDragCancel: ({ active }) => `Se canceló: ${nombreDe(active.id)} volvió a su lugar.`,
  }
  return {
    activo,
    // Cómo se llama lo que se arrastra (lo que sigue al puntero).
    nombre: activo === null ? null : nombreDe(textoDeLaPieza(activo)),
    marca,
    contexto: {
      sensors: sensores,
      collisionDetection: deteccion,
      onDragStart: ({ active }: DragStartEvent) => {
        setActivo(piezaDesde(String(active.id)))
      },
      onDragMove: alMoverse,
      onDragEnd: alTerminar,
      onDragCancel: terminar,
      accessibility: { announcements: anuncios },
    },
  }
}

export type ArrastreDelAcomodo = ReturnType<typeof useArrastreDelAcomodo>
