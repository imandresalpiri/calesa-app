// Lo que comparten los e2e de la tarjeta del lead (`/leads?vista=tarjetas`): crear un lead con su historia y abrir su tarjeta.
import type { Page } from '@playwright/test'
import { expect } from './prueba'
import { entrar } from './alta'
import { admin } from './base'
import { exigir } from './leads'
import { idDePersona } from './leads-alta'
import { nuevoLead } from './leads-ficha'
import { completoCon, nacional } from './leads-ficha-telefonos'
import { delLead, irALeads, type TerrenoDelListado } from './leads-listado'
import { tipoDeSeguimiento } from './leads-seguimientos'

const DIA = 24 * 3_600_000

export const leadDe = (t: TerrenoDelListado, deQuien: string, corto: string) =>
  nuevoLead({ corto, telefono: completoCon(t, nacional()), deQuien })

// Un seguimiento de hace `dias` días justos: la tarjeta cuenta días de calendario y la empresa no tiene horario de verano.
export async function seguimientoHace(datos: {
  leadId: string
  quien: string
  titulo: string
  dias: number
  visibilidad?: 'publico' | 'privado'
}) {
  const tipo = await tipoDeSeguimiento('llamada')
  const { error } = await admin()
    .from('seguimientos')
    .insert({
      lead_id: datos.leadId,
      usuario_id: await idDePersona(datos.quien),
      tipo_id: tipo.id,
      titulo: datos.titulo,
      visibilidad: datos.visibilidad ?? 'publico',
      ocurrido_en: new Date(Date.now() - datos.dias * DIA).toISOString(),
    })
  exigir(error, 'insertar el seguimiento')
}

export const conElLead = (nombre: string) => `?${new URLSearchParams({ q: nombre }).toString()}`
export const tarjetas = '&vista=tarjetas'

export async function verLaTarjeta(page: Page, quien: string, lead: { nombre: string }, mas = '') {
  await entrar(page, quien)
  await irALeads(page, `${conElLead(lead.nombre)}${tarjetas}${mas}`)
  const tarjeta = delLead(page, lead.nombre.replace(/^E2E /, ''))
  await expect(tarjeta).toBeVisible()
  return tarjeta
}
