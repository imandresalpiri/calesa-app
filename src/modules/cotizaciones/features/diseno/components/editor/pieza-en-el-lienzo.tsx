'use client'

import { useDraggable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import type { ContextoDeHoja } from '../../../../entities/binding'
import {
  piezaDelItem,
  type AlineacionDeSeccion,
  type ClaveDePieza,
} from '../../../../entities/diseno'
import type {
  PiezaDelLienzo,
  SeccionDelLienzo,
} from '../../../../entities/diseno/lienzo-de-la-hoja'
import {
  mismaPieza,
  piezaDelItemDeLaHoja,
  textoDeLaPieza,
  type PiezaDeLaHoja,
} from '../../../../entities/diseno/pieza-de-la-hoja'
import { filaDibujada } from '../../../../entities/posiciones-de-la-hoja'
import { estiloDelItem } from '../../../hoja/components/clases-de-la-posicion'
import { claseDelItem } from '../../../hoja/components/clases-de-la-rejilla'
import { ItemDeHoja } from '../../../hoja/components/item-de-hoja'
import { MuestraDelVehiculo } from '../../../hoja/components/ranura-de-la-cabecera/muestra-del-vehiculo'
import { TotalDeHoja } from '../../../hoja/components/total-de-hoja'
import type { DatosDeLoQueSeArrastra } from '../../hooks/ids-del-lienzo'
import type { ApoyoDelLienzo } from '../../hooks/use-apoyo-del-lienzo'
import { useTeclasDeLaPieza } from '@/shared/ui/rejilla/use-teclas-de-la-pieza'
import { ACCIONES_QUIETAS } from './acciones-quietas'
import { BordesDelTamano } from './borde-del-tamano'
import { MenuParaSumar } from './hueco-para-sumar'
import { A_TAMANO_REAL } from '@/shared/ui/rejilla/marco-escalado'
import { MarcaDeVa } from '@/shared/ui/rejilla/marca-de-va'
import { MenuDeLaPieza } from './menu-de-la-pieza'

export const FILA_QUE_YA_NO_ESTA = 'Esta fila ya no está en la fórmula.'

type Props = {
  // Su id del arrastre.
  id: string
  pieza: PiezaDelLienzo
  seccion: SeccionDelLienzo
  apoyo: ApoyoDelLienzo
}

function Dibujo({ pieza, contexto }: { pieza: PiezaDelLienzo; contexto: ContextoDeHoja }) {
  const { dibujo } = pieza
  if (dibujo === null) {
    return (
      <p className="rounded-(--radius-md) border border-dashed border-(--color-peligro) p-3 text-(length:--text-sm) text-(--color-peligro-ink)">
        {FILA_QUE_YA_NO_ESTA}
      </p>
    )
  }
  // La tarjeta del total se ve a todo ancho de la vista (en la hoja, el celular la deja al pie): aquí se elige y se mueve. La del vehículo, su muestra quieta.
  if (dibujo.tipo === 'total') return <TotalDeHoja item={dibujo} contexto={contexto} />
  if (dibujo.tipo === 'vehiculo') return <MuestraDelVehiculo />
  return <ItemDeHoja item={dibujo} contexto={contexto} acciones={ACCIONES_QUIETAS} />
}

// Dónde va cada mando de la pieza elegida: a tamaño real sobre un lienzo achicado es más grande que una celda angosta, así que va fuera de ella y su centro queda
// libre para arrastrarla.
const DONDE = {
  encima: 'bottom-full mb-1 rounded-(--radius-md) bg-(--color-surface) shadow-(--shadow-sm)',
  debajo: 'top-full mt-1',
} as const

// Al final de la pieza; si es más angosta que el mando, éste sale hacia el medio de la hoja: hacia el borde, el marco del lienzo lo cortaría.
const DESDE_LA_COLUMNA_7 = 'right-0'
const ANTES_DE_LA_COLUMNA_7 = 'left-[max(0px,calc(100%-2.25rem))]'

function Mando({
  donde,
  columna,
  children,
}: {
  donde: keyof typeof DONDE
  columna: number
  children: ReactNode
}) {
  const lado = columna >= 7 ? DESDE_LA_COLUMNA_7 : ANTES_DE_LA_COLUMNA_7
  return <div className={`${A_TAMANO_REAL} absolute z-20 ${DONDE[donde]} ${lado}`}>{children}</div>
}

type DeLaElegida = Omit<Props, 'id'> & {
  deLaHoja: PiezaDeLaHoja
  clave: ClaveDePieza
  nombre: string
  fila: number | undefined
}

// Lo que lleva la pieza elegida: los bordes del ancho y del alto, encima su «⋯» (a la sección anterior o siguiente, Quitar) y debajo el «+» para sumar otra
// después de ella (el «⋯» y el «+» después: donde se tocan con un borde, ganan ellos).
function DeLaElegida({ pieza, seccion, apoyo, deLaHoja, clave, nombre, fila }: DeLaElegida) {
  const { columna } = pieza.item.posicion
  return (
    <>
      <BordesDelTamano pieza={deLaHoja} nombre={nombre} apoyo={apoyo} fila={fila} />
      <Mando donde="encima" columna={columna}>
        <MenuDeLaPieza
          nombre={nombre}
          ocupado={apoyo.ocupado}
          vecinas={{
            antes: apoyo.hayVecina(deLaHoja, -1),
            despues: apoyo.hayVecina(deLaHoja, 1),
            alMover: (paso) => {
              apoyo.moverALaVecina(deLaHoja, paso)
            },
          }}
          alQuitar={() => {
            apoyo.quitar(clave)
          }}
        />
      </Mando>
      <Mando donde="debajo" columna={columna}>
        <MenuParaSumar
          etiqueta={`Sumar una pieza después de ${nombre}`}
          disparador="boton"
          ofertas={() => apoyo.ofertas(seccion.diseno)}
          ocupado={apoyo.ocupado}
          alSumar={(tipo, nodo) => {
            apoyo.sumar(seccion.id, pieza.item.posicion, tipo, nodo)
          }}
        />
      </Mando>
    </>
  )
}

function marcoDe(elegida: boolean, rechazada: boolean) {
  if (elegida) return 'outline-2 outline-offset-2 outline-(--color-primario)'
  if (rechazada) return 'outline-2 outline-offset-2 outline-(--color-peligro)'
  return 'hover:outline hover:outline-offset-2 hover:outline-(--color-line-strong)'
}

// La fila donde se dibuja la pieza, si su sección tiene dos grupos de filas, y su «Va» (nulo si sigue a su sección; en una avanzada
// no cuenta).
function ladoEnElLienzo({ item }: PiezaDelLienzo, seccion: SeccionDelLienzo) {
  return {
    fila: filaDibujada(item, seccion, seccion.rejilla?.grupos ?? null),
    va: seccion.presentacion === 'principal' ? (item.alineacion ?? null) : null,
  }
}

// Los ids de lo que describe al botón de la pieza: su marca «Va» y su rechazo.
function descripcionDe(texto: string, va: AlineacionDeSeccion | null, rechazo: string | null) {
  const ids = [va === null ? '' : `va-${texto}`, rechazo === null ? '' : `rechazo-${texto}`]
  return ids.filter((id) => id !== '').join(' ') || undefined
}

const ARRASTRA_UNA_PIEZA: DatosDeLoQueSeArrastra = { clase: 'pieza' }

// Una pieza del lienzo en su lugar de la rejilla de su sección: lo que dibuja la hoja (`inert`: ninguna XCell recibe el foco ni los clics) y encima el botón
// «Elegir «Precio»», que la elige con el clic o Enter y la mueve arrastrándola (la marca dice dónde cae). Elegida, lleva sus bordes, su «⋯», el «+» y las
// teclas: Alt+flechas la mueven una celda, Alt+Shift+flechas cambian su ancho (←/→) o su alto (↑/↓), Esc la suelta.
export function PiezaEnElLienzo({ id, pieza, seccion, apoyo }: Props) {
  const deLaHoja = piezaDelItemDeLaHoja(pieza.item)
  const texto = textoDeLaPieza(deLaHoja)
  const clave: ClaveDePieza = { ...piezaDelItem(pieza.item), seccion: seccion.id }
  const nombre = apoyo.nombrar(deLaHoja)
  const elegida = mismaPieza(apoyo.elegida, deLaHoja)
  const rechazo = apoyo.rechazo?.texto === texto ? apoyo.rechazo.mensaje : null
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } = useDraggable({
    id,
    data: ARRASTRA_UNA_PIEZA,
    disabled: apoyo.ocupado,
  })
  const teclas = useTeclasDeLaPieza({
    alMover: (direccion) => {
      apoyo.moverConTeclas(deLaHoja, direccion)
    },
    alCambiarTamano: (lado, paso) => {
      apoyo.cambiarTamanoUnPaso(deLaHoja, lado, paso)
    },
    alSoltar: elegida
      ? () => {
          apoyo.elegir(null)
        }
      : null,
  })
  const corte = seccion.rejilla?.corte
  const lugar = pieza.dibujo ?? pieza.item
  const { fila, va } = ladoEnElLienzo(pieza, seccion)
  return (
    <div
      ref={setNodeRef}
      data-pieza={texto}
      data-elegida={elegida ? '' : undefined}
      style={estiloDelItem(lugar, corte, fila)}
      className={`${claseDelItem(lugar, corte)} relative min-w-0 rounded-(--radius-md) ${marcoDe(elegida, rechazo !== null)} ${isDragging ? 'opacity-50' : ''}`}
    >
      <div inert className="pointer-events-none [&>*]:h-full">
        <Dibujo pieza={pieza} contexto={apoyo.contexto} />
      </div>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...listeners}
        aria-label={`Elegir ${nombre}`}
        aria-pressed={elegida}
        aria-describedby={descripcionDe(texto, va, rechazo)}
        data-elegir={texto}
        disabled={apoyo.ocupado}
        onClick={() => {
          apoyo.elegir(deLaHoja)
        }}
        onKeyDown={teclas}
        className="absolute inset-0 z-10 cursor-pointer touch-none rounded-(--radius-md) outline-none focus-visible:shadow-(--shadow-focus) disabled:cursor-wait"
      >
        <MarcaDeVa id={`va-${texto}`} va={va} />
      </button>
      {elegida ? (
        <DeLaElegida
          pieza={pieza}
          seccion={seccion}
          apoyo={apoyo}
          deLaHoja={deLaHoja}
          clave={clave}
          nombre={nombre}
          fila={fila}
        />
      ) : null}
      {rechazo === null ? null : (
        <p
          id={`rechazo-${texto}`}
          className="mt-1 text-(length:--text-sm) text-(--color-peligro-ink)"
        >
          {rechazo}
        </p>
      )}
    </div>
  )
}
