'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { numeroEnFrase } from '@/shared/lib/numeros-de-lead'
import { RUTAS } from '@/shared/lib/rutas'
import { Button, buttonVariants } from '@/shared/ui/button'
import { EstadoError } from '@/shared/ui/estados/estado-error'
import { Modal } from '@/shared/ui/modal'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  puedeAnotarElPrimerSeguimiento,
  tituloDeLeadCreado,
  type LeadCreado,
} from '../../../entities/lead-creado'
import { rutaDeAccionSobreUnLead } from '../../../entities/ruta-de-accion-de-lead'
import { useLeadCreado } from '../hooks/use-lead-creado'
import { focoDeQuienAbrioElAlta } from './marco-del-alta'

type Props = {
  id: string
  abierto: boolean
  // `leads.editar`: con el lead en su cartera, «Anotar el primer seguimiento» es la principal.
  puedeEditar: boolean
  alCerrar: () => void
  alCrearOtro: () => void
}

// Un enlace con piel de botón, de 44 px en el celular y a lo ancho como los botones del pie.
const enlaceDelPie = (variant: 'default' | 'outline') =>
  buttonVariants({ variant, className: 'min-h-[44px] sm:min-h-8 max-sm:min-w-fit max-sm:flex-1' })

type PropsDelPie = {
  lead: LeadCreado | null
  puedeAnotar: boolean
  principal: RefObject<HTMLAnchorElement | null>
  alSalir: () => void
  alCrearOtro: () => void
}

// Las tres salidas, de menor a mayor: el principal va último en el DOM (`flex-wrap-reverse` del pie lo pone arriba en el celular). Ir a la
// ficha reemplaza esta entrada del historial: «atrás» vuelve a donde se estaba.
function PieDeLeadCreado({ lead, puedeAnotar, principal, alSalir, alCrearOtro }: PropsDelPie) {
  return (
    <>
      <Button variant="link" onClick={alCrearOtro}>
        Crear otro lead
      </Button>
      {lead ? (
        <Link
          ref={puedeAnotar ? undefined : principal}
          href={`${RUTAS.leads}/${lead.id}` as Route}
          replace
          onClick={alSalir}
          className={enlaceDelPie(puedeAnotar ? 'outline' : 'default')}
        >
          Ver la ficha
        </Link>
      ) : null}
      {lead && puedeAnotar ? (
        <Link
          ref={principal}
          href={rutaDeAccionSobreUnLead('anotar-seguimiento', lead.id) as Route}
          replace
          onClick={alSalir}
          className={enlaceDelPie('default')}
        >
          Anotar el primer seguimiento
        </Link>
      ) : null}
    </>
  )
}

// Lo que se lee debajo del título: con qué número quedó (si se ve alguno) o que el lead ya no está a la vista. Nada si no hay qué decir.
function cuerpoDe(lead: LeadCreado | null): ReactNode {
  if (!lead) {
    return <p>No encontramos ese lead: puede que ya no esté entre los que ves.</p>
  }
  const numero = numeroEnFrase(lead.numeros)
  return numero ? <p className="text-(--color-ink-soft)">Quedó con el {numero}.</p> : null
}

// «Lead creado · <nombre>» (`?panel=lead-creado&para=<id>`): lo que sigue a «Crear lead». «Anotar el primer seguimiento» (lo que sigue en el
// flujo 1, a la ficha con el panel abierto) es la principal; «Ver la ficha», la secundaria; «Crear otro lead», un botón de texto que abre el
// alta vacía. Sin `leads.editar` o sin el lead en la cartera no se ofrece anotar y «Ver la ficha» pasa a principal. Cerrar y Esc se quedan
// donde se estaba. Recién guardado se dibuja con lo que el alta ya sabe; tras recargar, lee el lead.
export function ModalDeLeadCreado({ id, abierto, puedeEditar, alCerrar, alCrearOtro }: Props) {
  const { lectura, reintentar } = useLeadCreado(id)
  const principal = useRef<HTMLAnchorElement>(null)
  // Se va a la ficha o se abre el alta: el foco no vuelve a quien abrió el alta, lo toma lo que se abre.
  const saliendo = useRef(false)
  useLayoutEffect(() => {
    if (abierto) {
      saliendo.current = false
    }
  }, [abierto])
  const lead = lectura.estado === 'leido' ? lectura.dato : null
  const leido = lectura.estado === 'leido'
  // Leído después de abrir (tras recargar, o uno tomado del limbo): la principal aparece tarde y toma el foco si sigue en el modal. Si el
  // foco todavía no entró (el modal lo pone un instante después de abrir, en lo que había entonces: «Crear otro lead»), lo toma al entrar.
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
  }, [abierto, leido])
  const salir = () => {
    saliendo.current = true
  }
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={lead ? tituloDeLeadCreado(lead) : 'Lead creado'}
      focoInicial={() => principal.current ?? true}
      focoAlCerrar={() => (saliendo.current ? false : focoDeQuienAbrioElAlta())}
      pie={
        <PieDeLeadCreado
          lead={lead}
          puedeAnotar={lead !== null && puedeAnotarElPrimerSeguimiento(puedeEditar, lead)}
          principal={principal}
          alSalir={salir}
          alCrearOtro={() => {
            salir()
            alCrearOtro()
          }}
        />
      }
    >
      {lectura.estado === 'leyendo' ? <Skeleton className="h-5 w-2/3" /> : null}
      {lectura.estado === 'fallo' ? <EstadoError compacto alReintentar={reintentar} /> : null}
      {lectura.estado === 'leido' ? cuerpoDe(lead) : null}
    </Modal>
  )
}
