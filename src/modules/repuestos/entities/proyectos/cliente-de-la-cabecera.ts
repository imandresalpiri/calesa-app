// El «Cliente» de la cabecera de `/repuestos/[id]` (glosario: «Cliente (de un proyecto)»). Puro: la página lo arma con el proyecto y el lead que leyó, y la
// cabecera sólo lo dibuja. Manda el lead; en un proyecto viejo, el nombre escrito a mano (sin el teléfono, como siempre). Un lead que quien mira no ve —o
// que no puede leer sin `leads.ver`— se dice igual en todos los casos y sin datos: no se distingue «no existe» de «no lo ves». Con `repuestos.cliente.ver` y
// el proyecto abierto llega además por trabajo («Ficha del cliente por trabajo» del glosario): su nombre, enlazado a su ficha en sólo lectura.
import type { NumerosDeLead } from '@/shared/lib/numeros-de-lead'
import { RUTAS } from '@/shared/lib/rutas'

// El lead tal como lo leyó la página (por su id, con la RLS de quien mira): su nombre, sus números y si está en su cartera. Nunca el teléfono.
export type LeadDeLaCabecera = {
  id: string
  nombre: string
  numeros: NumerosDeLead
  enCartera: boolean
}

// El lead de un proyecto abierto como lo da el trabajo, cuando no llegó por `leads.ver`: sólo para enlazarlo. `no_disponible`: está en la papelera o sin dueño.
export type ClientePorTrabajo =
  { estado: 'lead'; id: string; nombre: string } | { estado: 'no_disponible' }

export type ClienteDeLaCabecera =
  | { tipo: 'lead'; id: string; nombre: string; numeros: NumerosDeLead; enCartera: boolean }
  | { tipo: 'por_trabajo'; id: string; nombre: string }
  | { tipo: 'no_disponible' }
  | { tipo: 'oculto' }
  | { tipo: 'libre'; nombre: string }
  | { tipo: 'ninguno' }

export const CLIENTE_QUE_NO_PUEDES_VER = 'Cliente que no puedes ver'
export const CLIENTE_NO_DISPONIBLE = 'El cliente no está disponible'
export const CLIENTE_FUERA_DE_TU_CARTERA = 'Fuera de tu cartera'
export const LEAD_SIN_NOMBRE = 'Sin nombre'

type Entrada = {
  leadId: string | null
  clienteNombre: string | null
  // Nulo: no se leyó (sin `leads.ver`) o la lectura volvió sin fila.
  lead: LeadDeLaCabecera | null
  // Nulo: no se leyó (el lead se ve, el proyecto está cerrado o falta la clave) o la base no da razón.
  porTrabajo?: ClientePorTrabajo | null
}

const nombreDe = (nombre: string) => nombre.trim() || LEAD_SIN_NOMBRE

// Gana el acceso mayor: el lead que se ve; si no, el que da el trabajo; si no, oculto.
export function clienteDeLaCabecera({
  leadId,
  clienteNombre,
  lead,
  porTrabajo = null,
}: Entrada): ClienteDeLaCabecera {
  if (leadId !== null) {
    if (lead?.id === leadId) {
      return {
        tipo: 'lead',
        id: lead.id,
        nombre: nombreDe(lead.nombre),
        numeros: lead.numeros,
        enCartera: lead.enCartera,
      }
    }
    if (porTrabajo?.estado === 'no_disponible') {
      return { tipo: 'no_disponible' }
    }
    return porTrabajo?.id === leadId
      ? { tipo: 'por_trabajo', id: porTrabajo.id, nombre: nombreDe(porTrabajo.nombre) }
      : { tipo: 'oculto' }
  }
  const escrito = clienteNombre?.trim() ?? ''
  return escrito === '' ? { tipo: 'ninguno' } : { tipo: 'libre', nombre: escrito }
}

/** El cliente como una línea de texto, con la ficha del lead si la hay (la tarjeta «Vehículo y cliente» del panel del ítem; la cabecera lo dibuja con su propio componente). */
export function textoDelCliente(cliente: ClienteDeLaCabecera): {
  texto: string
  href: string | null
} {
  switch (cliente.tipo) {
    case 'lead':
    case 'por_trabajo':
      return { texto: cliente.nombre, href: `${RUTAS.leads}/${cliente.id}` }
    case 'no_disponible':
      return { texto: CLIENTE_NO_DISPONIBLE, href: null }
    case 'oculto':
      return { texto: CLIENTE_QUE_NO_PUEDES_VER, href: null }
    case 'libre':
      return { texto: cliente.nombre, href: null }
    case 'ninguno':
      return { texto: '—', href: null }
  }
}
