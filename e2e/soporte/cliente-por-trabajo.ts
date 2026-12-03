// El terreno de la ficha del cliente por trabajo (docs/GLOSARIO.md): la unidad con cliente de `logistica-telefonos.ts` (O1, con un lead de la dueña) y, sobre ese
// mismo lead, un proyecto de repuestos con un ítem. Tres personas sin `leads.ver`: una de logística con `logistica.cliente.ver` en O1, una de repuestos con
// `repuestos.cliente.ver` y una de repuestos sin ella. Las de logística sin la clave son las del terreno de los teléfonos.
import { CONTRASENA } from './alta'
import { correoDePrueba, crearPersona, darRolDePrueba, PREFIJO_ROL_E2E } from './base'
import {
  borrarTelefonosDelCliente,
  sembrarTelefonosDelCliente,
  type TerrenoDeTelefonos,
} from './logistica-telefonos'
import { literal, sql } from './sql'

export const ITEM_DEL_PROYECTO = 'E2E Amortiguador delantero'

export type TerrenoPorTrabajo = {
  telefonos: TerrenoDeTelefonos
  unidad: TerrenoDeTelefonos['enO1']
  leadId: string
  proyectoId: string
  itemId: string
  logistica: string
  repuestos: string
  repuestosSinLaClave: string
}

// Los orígenes, correos y roles del terreno de los teléfonos llevan el proyecto de Playwright: con este sufijo no chocan con los de su spec. Corto: la clave
// de un origen tiene tope de largo.
const terrenoDe = (proyecto: string) => `${proyecto}_f`
const etiquetaDe = (proyecto: string) => `E2E Cliente por trabajo ${proyecto}`

async function persona(
  proyecto: string,
  etiqueta: string,
  permisos: Parameters<typeof darRolDePrueba>[0]['permisos'],
): Promise<string> {
  const email = correoDePrueba(`${etiqueta}-por-trabajo-${proyecto}`)
  await crearPersona({
    email,
    contrasena: CONTRASENA,
    nombre: `Por trabajo ${etiqueta}`,
    invitada: true,
  })
  await darRolDePrueba({
    email,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}${etiqueta} por trabajo ${proyecto}`,
      clave: `e2e_${etiqueta.replace(/-/g, '_')}_por_trabajo_${proyecto}`,
    },
    permisos,
  })
  return email
}

export async function sembrarClientePorTrabajo(
  proyecto: string,
  duena: string,
): Promise<TerrenoPorTrabajo> {
  const telefonos = await sembrarTelefonosDelCliente(terrenoDe(proyecto), duena)
  const unidad = telefonos.enO1
  const [origenId = '', leadId = ''] = sql(
    `select origen_id || ',' || lead_id from public.vehiculos where id = ${literal(unidad.id)}::uuid`,
  ).split(',')
  const [proyectoId = '', itemId = ''] = sql(`
    with p as (insert into public.repuestos_proyectos (vehiculo_etiqueta, lead_id)
               values (${literal(etiquetaDe(proyecto))}, ${literal(leadId)}::uuid) returning id),
         i as (insert into public.repuestos_items (proyecto_id, descripcion)
               select id, ${literal(ITEM_DEL_PROYECTO)} from p returning id, proyecto_id)
    select proyecto_id || ',' || id from i`).split(',')
  return {
    telefonos,
    unidad,
    leadId,
    proyectoId,
    itemId,
    logistica: await persona(proyecto, 'logistica', [
      ...['logistica.ver', 'vehiculos.ver', 'logistica.cliente.ver'].map((clave) => ({
        clave,
        origenId,
      })),
    ]),
    repuestos: await persona(proyecto, 'repuestos', ['repuestos.ver', 'repuestos.cliente.ver']),
    repuestosSinLaClave: await persona(proyecto, 'sin-clave', ['repuestos.ver']),
  }
}

/** El vehículo sale de logística (queda «Sin fase»): la razón se termina. */
export function sacarDeLogistica(vehiculoId: string): void {
  sql(`update public.vehiculos set fase_id = null where id = ${literal(vehiculoId)}::uuid`)
}

/** Cierra el proyecto de repuestos: la razón se termina. */
export function cerrarElProyecto(proyectoId: string): void {
  sql(
    `update public.repuestos_proyectos set cerrado_en = now() where id = ${literal(proyectoId)}::uuid`,
  )
}

// Las personas y los roles los limpia el spec con `borrarPersonasDePrueba` y `borrarRolesDePrueba`.
export async function borrarClientePorTrabajo(proyecto: string): Promise<void> {
  sql(
    `delete from public.repuestos_proyectos where vehiculo_etiqueta = ${literal(etiquetaDe(proyecto))}`,
  )
  await borrarTelefonosDelCliente(terrenoDe(proyecto))
}
