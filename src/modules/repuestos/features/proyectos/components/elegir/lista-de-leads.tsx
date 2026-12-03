'use client'

import { useCallback, type Ref } from 'react'
import { ETIQUETA_DEL_CLIENTE } from '../../../../entities/proyectos/cliente-del-formulario'
import {
  MINIMO_PARA_BUSCAR_LEADS,
  type LeadElegible,
  type LeadsParaElegir,
} from '../../../../entities/proyectos/elegibles'
import { useListaParaElegir } from '../../hooks/use-lista-para-elegir'
import { DatosDeLead } from './datos-de-lead'
import { ListaParaElegir } from './lista-para-elegir'

// La clave de la URL donde «Nuevo lead» deja al creado (`?elegir=lead`) y el `data-elige` adonde vuelve el foco al cerrar el alta.
export const CLAVE_PARA_ELEGIR = 'lead'

type Props = {
  leads: LeadsParaElegir
  error?: string
  disabled: boolean
  contenedor: Ref<HTMLDivElement>
  alElegir: (lead: LeadElegible) => void
}

// La lista de leads del alta: nombre, número y asesor; se busca por nombre o número, nunca por teléfono.
export function ListaDeLeads({ leads, contenedor, ...props }: Props) {
  const { leer: leerLeads } = leads
  const leer = useCallback(
    (texto: string | null, signal: AbortSignal) => leerLeads({ texto, signal }),
    [leerLeads],
  )
  const lista = useListaParaElegir({
    leer,
    interpretar: leads.interpretar,
    alElegir: props.alElegir,
  })
  const buscado = leads.interpretar(lista.texto)
  return (
    <div ref={contenedor} className="min-w-0">
      <ListaParaElegir
        etiqueta={ETIQUETA_DEL_CLIENTE}
        nombreDeLaLista="Leads"
        nombre="leadId"
        marcador="Nombre o número"
        elige={CLAVE_PARA_ELEGIR}
        error={props.error}
        disabled={props.disabled}
        lista={lista}
        dibujar={(lead) => (
          <span className="block min-w-0 text-(length:--text-xs) text-(--color-ink-soft)">
            <span className="block text-(length:--text-sm) font-medium break-words text-(--color-ink)">
              {lead.nombre}
            </span>
            <DatosDeLead lead={lead} />
          </span>
        )}
        vacio={
          <p>{buscado === null ? 'Todavía no hay leads.' : `No hay leads con «${buscado}».`}</p>
        }
        minimo={MINIMO_PARA_BUSCAR_LEADS}
        alto="h-60"
      />
    </div>
  )
}
