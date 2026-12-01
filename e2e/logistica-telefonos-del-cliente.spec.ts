// @sin-celular-archivo: el permiso por origen y lo que lee la base no cambian con el ancho; la cabecera en el celular la cubren los specs de la unidad
import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  borrarTelefonosDelCliente,
  sembrarTelefonosDelCliente,
  type TerrenoDeTelefonos,
} from './soporte/logistica-telefonos'

// Los teléfonos del cliente en la cabecera de la unidad (docs/GLOSARIO.md › «Teléfonos del cliente»): con `logistica.cliente_telefonos.ver` en el origen,
// quien no tiene `leads.ver` ve el nombre y los teléfonos sin enmascarar del lead vinculado, con copiar, WhatsApp y llamar, y «+N» abre todos. Sin la
// clave, o con ella en otro origen, el bloque no se dibuja. Lo que decide la base (fuera de logística, la papelera, el limbo, los alcances) lo prueba
// `supabase/tests/areas/telefonos/en-logistica.sql`.
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let t: TerrenoDeTelefonos

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  await borrarTelefonosDelCliente(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  const duena = correoDePrueba(`duena-telefonos-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dalia Teléfonos' })
  t = await sembrarTelefonosDelCliente(proyecto, duena)
})

test.afterAll(async () => {
  await borrarTelefonosDelCliente(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const cabecera = (page: Page) => page.locator('[data-slot="cabecera-de-la-unidad"]:visible')

test('E2E sin la clave, la cabecera de la unidad no muestra al cliente', async ({ page }) => {
  await entrar(page, t.sinLaClave, { fresco: true })
  await page.goto(`/logistica/vehiculo/${t.enO1.id}`)
  await expect(page.getByRole('heading', { name: t.enO1.titulo })).toBeVisible()
  await expect(cabecera(page).getByText(t.enO1.origen)).toBeVisible()
  await expect(page.getByRole('group', { name: 'Cliente' })).toHaveCount(0)
  await expect(page.getByText(t.enO1.telefonos[0]?.mostrado ?? '-')).toHaveCount(0)
})

test('E2E con la clave en el origen ve al cliente con sus teléfonos y sus acciones', async ({
  page,
  context,
}) => {
  const [principal, oficina, otro] = t.enO1.telefonos
  if (!principal || !oficina || !otro) throw new Error('El terreno siembra tres teléfonos en O1')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await entrar(page, t.conLaClave, { fresco: true })
  await page.goto(`/logistica/vehiculo/${t.enO1.id}`)
  const cliente = cabecera(page).getByRole('group', { name: 'Cliente' })
  await expect(cliente.getByText(t.enO1.cliente)).toBeVisible()
  // Sin enmascarar: el número completo, con su código de país.
  await expect(cliente.getByText(principal.mostrado, { exact: true })).toBeVisible()
  await expect(
    cliente.getByRole('link', { name: `WhatsApp a ${principal.mostrado}` }),
  ).toHaveAttribute('href', `https://wa.me/${principal.numero}`)
  await expect(
    cliente.getByRole('link', { name: `Llamar a ${principal.mostrado}` }),
  ).toHaveAttribute('href', `tel:+${principal.numero}`)
  await cliente.getByRole('button', { name: `Copiar ${principal.mostrado}` }).click()
  await expect(
    page.locator('[data-sonner-toast]').filter({ hasText: 'Teléfono copiado.' }),
  ).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`+${principal.numero}`)

  // «+2» abre los tres, el principal primero y los extras en el orden en que se cargaron, cada uno con sus acciones.
  await cliente.getByRole('button', { name: `Ver los 3 teléfonos de ${t.enO1.cliente}` }).click()
  const todos = page.getByRole('dialog', { name: `Teléfonos de ${t.enO1.cliente}` })
  await expect(todos.getByRole('listitem')).toHaveText([
    new RegExp(`Principal.*${escapar(principal.mostrado)}`),
    new RegExp(`Oficina.*${escapar(oficina.mostrado)}`),
    new RegExp(`Extra.*${escapar(otro.mostrado)}`),
  ])
  await expect(todos.getByRole('link', { name: `WhatsApp a ${otro.mostrado}` })).toHaveAttribute(
    'href',
    `https://wa.me/${otro.numero}`,
  )
  await page.keyboard.press('Escape')
  await expect(todos).toBeHidden()
})

test('E2E con la clave en otro origen, la unidad no muestra al cliente', async ({ page }) => {
  await entrar(page, t.conLaClave)
  await page.goto(`/logistica/vehiculo/${t.enO2.id}`)
  await expect(page.getByRole('heading', { name: t.enO2.titulo })).toBeVisible()
  await expect(cabecera(page).getByText(t.enO2.origen)).toBeVisible()
  await expect(page.getByRole('group', { name: 'Cliente' })).toHaveCount(0)
  await expect(page.getByText(t.enO2.cliente)).toHaveCount(0)
})

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
