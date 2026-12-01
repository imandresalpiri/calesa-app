'use client'

import type { ReactNode } from 'react'
import { numeroEnFrase } from '@/shared/lib/numeros-de-lead'
import { RUTAS } from '@/shared/lib/rutas'
import { ModalDeCreado, type SalidaDeCreado } from '@/shared/ui/modal-de-creado'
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

// Lo que se lee debajo del título: con qué número quedó (si se ve alguno) o que el lead ya no está a la vista. Nada si no hay qué decir.
function cuerpoDe(lead: LeadCreado | null): ReactNode {
  if (!lead) {
    return <p>No encontramos ese lead: puede que ya no esté entre los que ves.</p>
  }
  const numero = numeroEnFrase(lead.numeros)
  return numero ? <p className="text-(--color-ink-soft)">Quedó con el {numero}.</p> : null
}

// De menor a mayor: «Ver la ficha» y, si se puede anotar, «Anotar el primer seguimiento» como principal.
function salidasDe(lead: LeadCreado | null, puedeEditar: boolean): SalidaDeCreado[] {
  if (!lead) return []
  const ficha = { etiqueta: 'Ver la ficha', href: `${RUTAS.leads}/${lead.id}` }
  if (!puedeAnotarElPrimerSeguimiento(puedeEditar, lead)) return [ficha]
  return [
    ficha,
    {
      etiqueta: 'Anotar el primer seguimiento',
      href: rutaDeAccionSobreUnLead('anotar-seguimiento', lead.id),
    },
  ]
}

// «Lead creado · <nombre>» (`?panel=lead-creado&para=<id>`): lo que sigue a «Crear lead» (`<ModalDeCreado>`). «Anotar el primer seguimiento» (lo
// que sigue en el flujo 1, a la ficha con el panel abierto) es la principal; «Ver la ficha», la secundaria; «Crear otro lead», un botón de texto que
// abre el alta vacía. Sin `leads.editar` o sin el lead en la cartera no se ofrece anotar y «Ver la ficha» pasa a principal. Recién guardado se dibuja
// con lo que el alta ya sabe; tras recargar, lee el lead.
export function ModalDeLeadCreado({ id, abierto, puedeEditar, alCerrar, alCrearOtro }: Props) {
  const { lectura, reintentar } = useLeadCreado(id)
  const lead = lectura.estado === 'leido' ? lectura.dato : null
  return (
    <ModalDeCreado
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={lead ? tituloDeLeadCreado(lead) : 'Lead creado'}
      estado={lectura.estado}
      alReintentar={reintentar}
      cuerpo={cuerpoDe(lead)}
      salidas={salidasDe(lead, puedeEditar)}
      crearOtro={{ etiqueta: 'Crear otro lead', alCrear: alCrearOtro }}
      focoAlCerrar={focoDeQuienAbrioElAlta}
    />
  )
}
