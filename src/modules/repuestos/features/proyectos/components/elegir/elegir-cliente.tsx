'use client'

import { PlusIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import {
  BUSCANDO_EL_CLIENTE_DEL_VEHICULO,
  ETIQUETA_DEL_CLIENTE,
  NO_SE_TRAJO_EL_CLIENTE_DEL_VEHICULO,
  NUEVO_LEAD,
  TRAYENDO_EL_LEAD_CREADO,
  VINCULADO_AL_VEHICULO,
  type Elegido,
} from '../../../../entities/proyectos/cliente-del-formulario'
import type { LeadElegible, LeadsParaElegir } from '../../../../entities/proyectos/elegibles'
import { useFocoAlElegir } from '../../hooks/use-foco-al-elegir'
import { DatosDeLead } from './datos-de-lead'
import { CLAVE_PARA_ELEGIR, ListaDeLeads } from './lista-de-leads'
import { TarjetaDelElegido } from './tarjeta-del-elegido'

// Qué pasa con el campo, dicho debajo: lo que se está trayendo, de dónde salió el lead o por qué no llegó.
export type EstadoDelCampoDelCliente = {
  vinculado: boolean
  buscando: boolean
  sinTraer: boolean
  trayendo: boolean
  aviso: string | null
}

type Props = {
  valor: Elegido | null
  // Lo que se sabe del elegido además de su nombre; nulo mientras no llega.
  detalle: LeadElegible | null
  reintentar: (() => void) | null
  alElegir: (lead: LeadElegible | null) => void
  leads: LeadsParaElegir
  error?: string
  disabled: boolean
  // Nulo sin `leads.crear`: sólo se elige.
  alNuevoLead: (() => void) | null
  estado: EstadoDelCampoDelCliente
}

function textoDelEstado(valor: Elegido | null, estado: EstadoDelCampoDelCliente): string | null {
  if (estado.trayendo) return TRAYENDO_EL_LEAD_CREADO
  if (estado.buscando) return BUSCANDO_EL_CLIENTE_DEL_VEHICULO
  if (valor !== null) return estado.vinculado ? VINCULADO_AL_VEHICULO : null
  if (estado.aviso !== null) return estado.aviso
  return estado.sinTraer ? NO_SE_TRAJO_EL_CLIENTE_DEL_VEHICULO : null
}

// «Cliente (lead)» del alta (con `leads.ver`), en los dos tipos: la lista a la vista con su buscador y, al pie, «Nuevo lead» (con `leads.crear`), que abre el
// alta del shell y vuelve con el creado elegido; elegido, su tarjeta con «Cambiar». Debajo, en una región que se anuncia, de dónde salió o qué se está trayendo.
export function ElegirCliente(p: Props) {
  const { cambiar, contenedor, aCambiar, alBuscador } = useFocoAlElegir()
  return (
    <div className="grid min-w-0 gap-1">
      {p.valor === null ? (
        <>
          <ListaDeLeads
            leads={p.leads}
            error={p.error}
            disabled={p.disabled}
            contenedor={contenedor}
            alElegir={(lead) => {
              p.alElegir(lead)
              aCambiar()
            }}
          />
          {p.alNuevoLead ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full sm:w-fit md:min-h-9"
              disabled={p.disabled}
              onClick={p.alNuevoLead}
            >
              <PlusIcon aria-hidden />
              {NUEVO_LEAD}
            </Button>
          ) : null}
        </>
      ) : (
        <TarjetaDelElegido
          etiqueta={ETIQUETA_DEL_CLIENTE}
          titulo={p.valor.titulo}
          detalle={p.detalle ? <DatosDeLead lead={p.detalle} /> : null}
          reintentar={p.reintentar}
          error={p.error}
          disabled={p.disabled}
          elige={CLAVE_PARA_ELEGIR}
          cambiar={cambiar}
          alCambiar={() => {
            p.alElegir(null)
            alBuscador()
          }}
        />
      )}
      <p aria-live="polite" className="text-(length:--text-sm) text-(--color-ink-soft)">
        {textoDelEstado(p.valor, p.estado)}
      </p>
    </div>
  )
}
