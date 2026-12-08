'use client'

import { useRef, type ComponentProps, type ReactNode } from 'react'
import { XIcon } from 'lucide-react'
import { cn } from 'cn'
import { Button } from './button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog'
import { PistaVerticalDeDesborde } from './pista-de-desborde'
import { useDesbordeVertical } from './use-desborde'

type Popup = ComponentProps<typeof DialogContent>

type Props = {
  // Controlado siempre, igual que <Drawer>: el estado de «abierto» vive en la URL.
  abierto: boolean
  // Esc, la ✕ y el clic afuera. Un formulario con cambios pasa `intentarCerrar` de
  // `useCierreConCambios`, que pregunta en el pie antes de cerrar.
  alCerrar: () => void
  titulo: string
  descripcion?: string
  pie?: ReactNode
  children?: ReactNode
  // «amplio» para lo que no entra en 384 px (un texto para copiar, una fila de atajos); «grande» para un dibujo que se escala a su ancho como una
  // imagen (la tarjeta de la cotización): hasta 56 rem desde `sm`, y en el celular a lo ancho como todos; «completa» ocupa toda la pantalla, en
  // cualquier ancho (la vista previa de una guía); «extenso», hasta 72 rem, para un formulario en dos columnas de tarjetas («Nuevo lead»).
  ancho?: Ancho
  // Mientras guarda: no se cierra con Esc, la ✕ ni el clic afuera (el pedido en vuelo podría volver
  // con el modal cerrado).
  bloqueado?: boolean
  // A dónde va el foco al abrir y al cerrar (los de Base UI). Sin ellos: el primer control y el
  // elemento que tenía el foco antes de abrir.
  focoInicial?: Popup['initialFocus']
  focoAlCerrar?: Popup['finalFocus']
  // Cuando terminó de irse (la animación de cierre): lo que no debe quedar en memoria (una clave) se
  // olvida acá y no al cerrar, así no cambia lo que se ve mientras se va.
  alTerminarDeCerrar?: () => void
  // Sin cierre por el clic afuera (Esc y la ✕ siguen): para el primer instante de un modal que se abre con un clic, que un doble clic no cerraría.
  sinCierreAfuera?: boolean
  // En el celular (< `sm`) ocupa toda la pantalla, no una tarjeta con margen: para una lista que se recorre (las cotizaciones de un vehículo).
  completoEnCelular?: boolean
  // El modal mide siempre lo mismo (hasta 48 rem de alto, o la pantalla) y el cuerpo se estira: para un visor que llena lo que sobra, haya pie o no.
  altoFijo?: boolean
}

type Ancho = 'normal' | 'amplio' | 'grande' | 'extenso' | 'completa'

// El tamaño del diálogo: el ancho elegido y, si se pide, toda la pantalla en el celular.
function clasesDelModal(ancho: Ancho, completoEnCelular: boolean, altoFijo: boolean): string {
  return cn(
    'flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 max-sm:top-4 max-sm:translate-y-0',
    altoFijo && 'h-[min(calc(100dvh-2rem),48rem)]',
    completoEnCelular &&
      'max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:rounded-none',
    ancho === 'amplio' && 'sm:max-w-lg',
    ancho === 'grande' && 'sm:max-w-4xl',
    ancho === 'extenso' && 'sm:max-w-6xl',
    ancho === 'completa' &&
      'top-0 left-0 h-dvh max-h-none max-w-none translate-x-0 translate-y-0 rounded-none sm:top-0 sm:left-0 sm:max-w-none sm:translate-x-0 sm:translate-y-0 sm:rounded-none',
  )
}

// El cuerpo que se desplaza, con su descripción: lo que queda escondido arriba o abajo lo dice un degradado (5a-24), sólo mientras hay algo.
function CuerpoDelModal({
  descripcion,
  children,
  estirado,
}: {
  descripcion: string | undefined
  children: ReactNode
  estirado: boolean
}) {
  const cuerpo = useRef<HTMLDivElement>(null)
  const desborde = useDesbordeVertical(cuerpo)
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* La descripción se desplaza con el cuerpo: con el texto al 200 % en el celular ocupaba hasta seis líneas fijas arriba y el cuerpo quedaba en
          una cuarta parte de la pantalla (cierre 5b, defecto 4.4). `relative`: lo absoluto de adentro (un radio `sr-only`) se desplaza con el
          cuerpo y el navegador lo trae a la vista al enfocarlo. */}
      <div
        ref={cuerpo}
        className={cn(
          'relative grid min-h-0 min-w-0 flex-1 gap-4 overflow-y-auto px-4 pt-0.5 pb-4',
          estirado ? 'content-stretch' : 'content-start',
        )}
      >
        {descripcion ? <DialogDescription>{descripcion}</DialogDescription> : null}
        {children}
      </div>
      <PistaVerticalDeDesborde {...desborde} />
    </div>
  )
}

// Diálogo centrado para una decisión o un formulario corto. Nunca abre otro modal: si hace falta
// un segundo nivel, es un <Drawer> o una página. El cuerpo (con la descripción) se desplaza y el pie queda a la
// vista; en el celular va arriba, para que el teclado no tape el campo, y sus botones, de 44 px, van en una fila si
// caben y, si no, apilados con el principal arriba (`flex-wrap-reverse`: el principal es el último del DOM).
export function Modal({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  pie,
  children,
  ancho = 'normal',
  bloqueado = false,
  focoInicial,
  focoAlCerrar,
  alTerminarDeCerrar,
  sinCierreAfuera = false,
  completoEnCelular = false,
  altoFijo = false,
}: Props) {
  // Esc lo atiende Base UI, que cierra sólo el diálogo de más arriba y detiene el evento: mientras
  // un diálogo está abierto, el atajo «cerrar» de la pila no lo ve (por eso el Modal no lo registra).
  return (
    <Dialog
      open={abierto}
      disablePointerDismissal={sinCierreAfuera}
      onOpenChange={(sigueAbierto) => {
        if (sigueAbierto || bloqueado) {
          return
        }
        alCerrar()
      }}
      onOpenChangeComplete={(sigueAbierto) => {
        if (!sigueAbierto) {
          alTerminarDeCerrar?.()
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        initialFocus={focoInicial}
        finalFocus={focoAlCerrar}
        className={clasesDelModal(ancho, completoEnCelular, altoFijo)}
      >
        <DialogHeader className={cn('shrink-0 p-4 pr-12', descripcion || children ? 'pb-2' : '')}>
          <DialogTitle className="leading-snug">{titulo}</DialogTitle>
        </DialogHeader>
        {/* La descripción se desplaza con el cuerpo: con el texto al 200 % en el celular ocupaba hasta seis líneas fijas arriba y el cuerpo quedaba en
            una cuarta parte de la pantalla (cierre 5b, defecto 4.4). */}
        {descripcion || children ? (
          <CuerpoDelModal descripcion={descripcion} estirado={altoFijo}>
            {children}
          </CuerpoDelModal>
        ) : null}
        {pie ? (
          <DialogFooter className="m-0 shrink-0 max-sm:flex-row max-sm:flex-wrap-reverse max-sm:p-3 sm:flex-wrap [&_button]:min-h-[44px] sm:[&_button]:min-h-8 max-sm:[&>button]:min-w-fit max-sm:[&>button]:flex-1">
            {pie}
          </DialogFooter>
        ) : null}
        <DialogClose
          disabled={bloqueado}
          render={<Button variant="ghost" className="absolute top-2 right-2" size="icon-sm" />}
        >
          <XIcon />
          <span className="sr-only">Cerrar</span>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
