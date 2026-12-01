'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { Button, buttonVariants } from '@/shared/ui/button'
import { EstadoError } from '@/shared/ui/estados/estado-error'
import { Modal } from '@/shared/ui/modal'
import { Skeleton } from '@/shared/ui/skeleton'

// Una salida a otra pantalla: un enlace que reemplaza esta entrada del historial («atrás» vuelve a donde se estaba).
export type SalidaDeCreado = { etiqueta: string; href: string; marca?: string }

type Props = {
  abierto: boolean
  alCerrar: () => void
  titulo: string
  // Lo creado se está leyendo (tras recargar), no se pudo leer («Reintentar») o ya está (con el cuerpo de abajo).
  estado: 'leyendo' | 'fallo' | 'leido'
  alReintentar: () => void
  cuerpo: ReactNode
  // De menor a mayor: la última es la principal. Vacía si lo creado ya no se ve.
  salidas: readonly SalidaDeCreado[]
  // La terciaria: un botón de texto que abre el alta vacía.
  crearOtro: { etiqueta: string; alCrear: () => void }
  // A quién vuelve el foco al cerrar sin salir (quien abrió el alta); al salir o crear otro, lo toma lo que se abre.
  focoAlCerrar: () => HTMLElement | true
}

// Un enlace con piel de botón, de 44 px en el celular y a lo ancho como los botones del pie.
const enlaceDelPie = (variant: 'default' | 'outline') =>
  buttonVariants({ variant, className: 'min-h-[44px] sm:min-h-8 max-sm:min-w-fit max-sm:flex-1' })

type PropsDelPie = Pick<Props, 'salidas' | 'crearOtro'> & {
  principal: RefObject<HTMLAnchorElement | null>
  alSalir: () => void
}

// Las salidas, de menor a mayor: la principal va última en el DOM (`flex-wrap-reverse` del pie la pone arriba en el celular).
function PieDeCreado({ salidas, crearOtro, principal, alSalir }: PropsDelPie) {
  return (
    <>
      <Button
        variant="link"
        onClick={() => {
          alSalir()
          crearOtro.alCrear()
        }}
      >
        {crearOtro.etiqueta}
      </Button>
      {salidas.map((salida, i) => {
        const esLaPrincipal = i === salidas.length - 1
        return (
          <Link
            key={salida.href}
            ref={esLaPrincipal ? principal : undefined}
            href={salida.href as Route}
            replace
            onClick={alSalir}
            data-salida-de-creado={salida.marca}
            className={enlaceDelPie(esLaPrincipal ? 'default' : 'outline')}
          >
            {salida.etiqueta}
          </Link>
        )
      })}
    </>
  )
}

// El foco a la principal cuando aparece tarde (leída tras recargar): la toma si el foco sigue en el modal; si todavía no entró (el modal lo pone un
// instante después de abrir, en lo que había entonces: «Crear otro…»), al entrar.
function useFocoEnLaPrincipal(
  principal: RefObject<HTMLAnchorElement | null>,
  abierto: boolean,
  leido: boolean,
) {
  useEffect(() => {
    const boton = principal.current
    const modal = boton?.closest('[role="dialog"]')
    if (!abierto || !leido || !boton || !modal) {
      return
    }
    if (modal.contains(document.activeElement)) {
      boton.focus()
      return
    }
    const alEntrar = (evento: FocusEvent) => {
      if (evento.target instanceof Node && modal.contains(evento.target)) {
        document.removeEventListener('focusin', alEntrar, true)
        boton.focus()
      }
    }
    document.addEventListener('focusin', alEntrar, true)
    return () => {
      document.removeEventListener('focusin', alEntrar, true)
    }
  }, [principal, abierto, leido])
}

// Lo que sigue a crear algo desde un alta («Lead creado · <nombre>», «Vehículo creado · <título>»): el título, una línea de lo que quedó y sus
// salidas (la principal con el foco, las demás como secundarias y «Crear otro…» como texto). Cerrar y Esc se quedan donde se estaba. Recién guardado
// se dibuja con lo que el alta ya sabe; tras recargar, quien lo usa lo lee.
export function ModalDeCreado({
  abierto,
  alCerrar,
  titulo,
  estado,
  alReintentar,
  cuerpo,
  salidas,
  crearOtro,
  focoAlCerrar,
}: Props) {
  const principal = useRef<HTMLAnchorElement>(null)
  // Se va a otra pantalla o se abre el alta: el foco no vuelve a quien abrió el alta, lo toma lo que se abre.
  const saliendo = useRef(false)
  useLayoutEffect(() => {
    if (abierto) {
      saliendo.current = false
    }
  }, [abierto])
  useFocoEnLaPrincipal(principal, abierto, estado === 'leido')
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={titulo}
      focoInicial={() => principal.current ?? true}
      focoAlCerrar={() => (saliendo.current ? false : focoAlCerrar())}
      pie={
        <PieDeCreado
          salidas={salidas}
          crearOtro={crearOtro}
          principal={principal}
          alSalir={() => {
            saliendo.current = true
          }}
        />
      }
    >
      {estado === 'leyendo' ? <Skeleton className="h-5 w-2/3" /> : null}
      {estado === 'fallo' ? <EstadoError compacto alReintentar={alReintentar} /> : null}
      {estado === 'leido' ? cuerpo : null}
    </Modal>
  )
}
