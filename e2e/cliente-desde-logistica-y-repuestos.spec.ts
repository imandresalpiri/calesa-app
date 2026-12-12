import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  borrarClientePorTrabajo,
  cerrarElProyecto,
  ITEM_DEL_PROYECTO,
  sacarDeLogistica,
  sembrarClientePorTrabajo,
  type TerrenoPorTrabajo,
} from './soporte/cliente-por-trabajo'
import { expect, test, type Page } from './soporte/prueba'

// La ficha del cliente por trabajo (docs/GLOSARIO.md): quien trabaja un vehículo en logística, o un proyecto de repuestos abierto, y tiene la clave, toca al
// cliente y abre su ficha en sólo lectura aunque el lead sea de otra cartera; sin la clave no hay enlace, y al terminar el trabajo la ficha ya no está. Los
// alcances, la papelera, el limbo y que ninguna escritura pasa los prueba `supabase/tests/areas/leads/ficha-por-trabajo.sql`.
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let t: TerrenoPorTrabajo

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  await borrarClientePorTrabajo(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  const duena = correoDePrueba(`duena-por-trabajo-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dalia Por Trabajo' })
  t = await sembrarClientePorTrabajo(proyecto, duena)
})

test.afterAll(async () => {
  await borrarClientePorTrabajo(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const cliente = (page: Page) =>
  page
    .locator('[data-slot="cabecera-de-la-unidad"]:visible')
    .getByRole('group', { name: 'Cliente' })

// La ficha abierta: la razón arriba, quién lo tiene, el teléfono completo y ningún control para cambiar, anotar, compartir ni marcar (la franja, sin favorito ni tachar).
async function esLaFichaEnSoloLectura(page: Page, razon: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`/leads/${t.leadId}$`))
  const ficha = page.getByRole('article', { name: `Ficha de ${t.unidad.cliente}` })
  await expect(ficha.getByRole('heading', { level: 1, name: t.unidad.cliente })).toBeVisible()
  await expect(ficha.getByText(razon)).toBeVisible()
  await expect(ficha.getByText('Dalia Por Trabajo')).toBeVisible()
  for (const telefono of t.unidad.telefonos) {
    await expect(ficha.locator(`a[href="tel:+${telefono.numero}"]`)).toBeVisible()
  }
  await expect(ficha.getByRole('button')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Seguimiento' })).toHaveCount(0)
  await expect(page.getByText('Quién lo tiene')).toHaveCount(0)
}

test('E2E logística con la clave: el nombre y el número abren la ficha en sólo lectura', async ({
  page,
}) => {
  const principal = t.unidad.telefonos[0]?.mostrado ?? '-'
  await entrar(page, t.logistica, { fresco: true })
  await page.goto(`/logistica/vehiculo/${t.unidad.id}`)
  await cliente(page)
    .getByRole('link', { name: `Abrir la ficha de ${t.unidad.cliente}`, exact: true })
    .click()
  await esLaFichaEnSoloLectura(page, 'Lo ves porque trabajas su vehículo en logística')

  await page.goto(`/logistica/vehiculo/${t.unidad.id}`)
  // Copiar, WhatsApp y llamar siguen aparte.
  await expect(cliente(page).getByRole('link', { name: `WhatsApp a ${principal}` })).toBeVisible()
  await expect(cliente(page).getByRole('link', { name: `Llamar a ${principal}` })).toBeVisible()
  await cliente(page)
    .getByRole('link', { name: `Abrir la ficha de ${t.unidad.cliente} (${principal})` })
    .click()
  await esLaFichaEnSoloLectura(page, 'Lo ves porque trabajas su vehículo en logística')
})

test('E2E logística con sólo los teléfonos: los ve sin enlace, y la ficha no se abre por la URL', async ({
  page,
}) => {
  await entrar(page, t.telefonos.conLaClave, { fresco: true })
  await page.goto(`/logistica/vehiculo/${t.unidad.id}`)
  await expect(cliente(page).getByText(t.unidad.cliente)).toBeVisible()
  await expect(cliente(page).getByRole('link', { name: /^Abrir la ficha/ })).toHaveCount(0)
  await page.goto(`/leads/${t.leadId}`)
  await expect(page.getByText('No tienes permiso para ver leads.')).toBeVisible()
  await expect(page.getByText(t.unidad.cliente)).toHaveCount(0)
})

test('E2E el vehículo sale de logística: al recargar, la ficha ya no está disponible', async ({
  page,
}) => {
  await entrar(page, t.logistica, { fresco: true })
  await page.goto(`/leads/${t.leadId}`)
  await expect(page.getByRole('heading', { level: 1, name: t.unidad.cliente })).toBeVisible()
  sacarDeLogistica(t.unidad.id)
  await page.reload()
  await expect(page.getByText('Este lead ya no está disponible')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ir a Inicio' })).toBeVisible()
  await expect(page.getByText(t.unidad.cliente)).toHaveCount(0)
})

test('E2E repuestos: con la clave abre desde la cabecera y desde el ítem; sin ella o con el proyecto cerrado, no', async ({
  page,
  context,
}) => {
  // El bloque del cliente es un solo enlace: su nombre accesible trae el nombre y el teléfono.
  const enlace = () => page.getByRole('main').locator('a[data-cliente-del-proyecto]')
  await entrar(page, t.repuestos, { fresco: true })
  await page.goto(`/repuestos/${t.proyectoId}`)
  await enlace().click()
  await esLaFichaEnSoloLectura(page, 'Lo ves porque trabajas su proyecto de repuestos')

  await page.goto(`/repuestos/${t.proyectoId}?item=${t.itemId}`)
  const tarjeta = page
    .getByRole('dialog', { name: ITEM_DEL_PROYECTO, exact: true })
    .getByRole('region', { name: 'Vehículo y cliente' })
  await tarjeta.getByRole('link', { name: t.unidad.cliente, exact: true }).click()
  await esLaFichaEnSoloLectura(page, 'Lo ves porque trabajas su proyecto de repuestos')

  await context.clearCookies()
  await entrar(page, t.repuestosSinLaClave, { fresco: true })
  await page.goto(`/repuestos/${t.proyectoId}`)
  await expect(page.getByRole('main').getByText('Cliente que no puedes ver')).toBeVisible()
  await expect(enlace()).toHaveCount(0)

  cerrarElProyecto(t.proyectoId)
  await context.clearCookies()
  await entrar(page, t.repuestos, { fresco: true })
  await page.goto(`/repuestos/${t.proyectoId}`)
  await expect(page.getByRole('main').getByText('Cliente que no puedes ver')).toBeVisible()
  await expect(enlace()).toHaveCount(0)
  await page.goto(`/leads/${t.leadId}`)
  await expect(page.getByText('Este lead ya no está disponible')).toBeVisible()
})
