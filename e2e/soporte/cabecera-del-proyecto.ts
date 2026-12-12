// El terreno de la cabecera de `/repuestos/[id]`: el del cliente por trabajo (`cliente-por-trabajo.ts`: el lead de la dueña, su proyecto externo con un ítem y las personas
// de repuestos con y sin `repuestos.cliente.ver`), una persona más que ve repuestos y leads (el lead le queda fuera de su cartera) y un proyecto con vehículo —con su VIN y su
// arribo— sobre ese mismo lead.
import { CONTRASENA } from './alta'
import { correoDePrueba, crearPersona, darRolDePrueba, PREFIJO_ROL_E2E } from './base'
import {
  borrarClientePorTrabajo,
  sembrarClientePorTrabajo,
  type TerrenoPorTrabajo,
} from './cliente-por-trabajo'
import { literal, sql } from './sql'

export const VIN_DE_LA_CABECERA = '2T1BURHE0JC034521'
export const ARRIBO_DE_LA_CABECERA = '2026-04-08'
export const LLEGADA_DICHA = 'Llegó el 8 abr 2026'

export type TerrenoDeLaCabecera = TerrenoPorTrabajo & {
  // Repuestos y leads, sin `repuestos.cliente.ver`: ve al cliente fuera de su cartera, con el teléfono enmascarado.
  veLeads: string
  vehiculoId: string
  tituloDelVehiculo: string
  // El proyecto del vehículo, con el lead del terreno.
  proyectoConVehiculo: string
}

const tituloDe = (proyecto: string) => `E2E Cabecera Toyota ${proyecto}`

export async function sembrarCabeceraDelProyecto(
  proyecto: string,
  duena: string,
): Promise<TerrenoDeLaCabecera> {
  const t = await sembrarClientePorTrabajo(proyecto, duena)
  const veLeads = correoDePrueba(`ve-leads-cabecera-${proyecto}`)
  await crearPersona({ email: veLeads, contrasena: CONTRASENA, nombre: 'Ve leads', invitada: true })
  await darRolDePrueba({
    email: veLeads,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}Ve leads cabecera ${proyecto}`,
      clave: `e2e_ve_leads_cabecera_${proyecto}`,
    },
    permisos: ['repuestos.ver', 'leads.ver'],
  })
  const tituloDelVehiculo = tituloDe(proyecto)
  const vehiculoId = sql(
    `insert into public.vehiculos (origen_id, titulo, vin) values ((select id from public.origenes where clave = 'subasta_usa'), ${literal(tituloDelVehiculo)}, ${literal(VIN_DE_LA_CABECERA)}) returning id`,
  )
    .trim()
    .split('\n')[0] as string
  sql(
    `insert into public.transportes (vehiculo_id, arribo_el) values (${literal(vehiculoId)}::uuid, ${literal(ARRIBO_DE_LA_CABECERA)}::date)`,
  )
  const proyectoConVehiculo = sql(
    `insert into public.repuestos_proyectos (vehiculo_id, lead_id) values (${literal(vehiculoId)}::uuid, ${literal(t.leadId)}::uuid) returning id`,
  )
    .trim()
    .split('\n')[0] as string
  // El proyecto externo del terreno, con su VIN escrito a mano.
  sql(
    `update public.repuestos_proyectos set vin = ${literal(VIN_DE_LA_CABECERA)} where id = ${literal(t.proyectoId)}::uuid`,
  )
  return { ...t, veLeads, vehiculoId, tituloDelVehiculo, proyectoConVehiculo }
}

/** Pone o quita el vencimiento AP por SQL (la base lo guarda sólo por RPC: el spec lo siembra como dueño de la base). */
export function ponerVencimientoAp(proyectoId: string, dia: string | null): void {
  sql(
    `update public.repuestos_proyectos set ap_vence_el = ${dia === null ? 'null' : `${literal(dia)}::date`} where id = ${literal(proyectoId)}::uuid`,
  )
}

// Las personas y los roles los limpia el spec con `borrarPersonasDePrueba` y `borrarRolesDePrueba`.
export async function borrarCabeceraDelProyecto(proyecto: string): Promise<void> {
  const como = literal(tituloDe(proyecto))
  sql(`
    delete from public.repuestos_proyectos where vehiculo_id in (select id from public.vehiculos where titulo = ${como});
    delete from public.transportes where vehiculo_id in (select id from public.vehiculos where titulo = ${como});
    delete from public.vehiculos where titulo = ${como};`)
  await borrarClientePorTrabajo(proyecto)
}
