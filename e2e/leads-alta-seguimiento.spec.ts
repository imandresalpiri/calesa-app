import { expect, test, type Locator, type Page } from './soporte/prueba'
import {
  abrirConN,
  cerrarLeadCreado,
  crearElLead,
  dialogo,
  dialogoDeLeadCreado,
  entrar,
  limpiarAlta,
  prepararAlta,
  type PersonasDelAlta,
} from './soporte/alta'
import { codigoDePaisDeLaEmpresa, leadsConTelefono, telefonoAlAzar } from './soporte/leads-alta'

// «Lead creado · <nombre>» (`?panel=lead-creado&para=<id>`), lo que sigue a «Crear lead»: sus tres salidas y cuál es la principal, su URL,
// cerrarlo sin moverse y quién no ve «Anotar el primer seguimiento». `Ctrl/Cmd+S` no lo abre.
test.describe.configure({ mode: 'serial' })

let personas: PersonasDelAlta
let restaurar = async () => {}
let codigo = ''

test.beforeAll(async ({}, info) => {
  const terreno = await prepararAlta(`${info.project.name}-seg`)
  personas = terreno.personas
  restaurar = terreno.restaurarCatalogos
  codigo = await codigoDePaisDeLaEmpresa()
})

test.afterAll(async () => {
  await limpiarAlta(restaurar)
})

// Abre el alta con N, la llena y devuelve el teléfono nacional escrito.
async function llenarElAlta(page: Page, nombre: string): Promise<string> {
  const nacional = telefonoAlAzar()
  await abrirConN(page)
  const panel = dialogo(page)
  await panel.getByLabel('Teléfono principal').fill(nacional)
  await panel.getByLabel('Nombre', { exact: true }).fill(nombre)
  return nacional
}

async function idDelLead(nacional: string): Promise<string> {
  const [lead] = await leadsConTelefono(`${codigo}${nacional}`)
  expect(lead).toBeDefined()
  return lead?.id ?? ''
}

// Crea con «Crear lead» y espera «Lead creado»; devuelve el id del lead.
async function crearDesdeN(page: Page, nombre: string): Promise<string> {
  const nacional = await llenarElAlta(page, nombre)
  await crearElLead(page)
  await expect(dialogoDeLeadCreado(page)).toBeVisible()
  return idDelLead(nacional)
}

const pieDe = (creado: Locator): Locator => creado.locator('[data-slot="dialog-footer"]')

// Los nombres de las salidas del pie, en el orden del DOM (de menor a mayor: la principal va última).
const salidasDelPie = (creado: Locator): Promise<string[]> =>
  pieDe(creado)
    .locator('a, button')
    .evaluateAll((nodos) => nodos.map((n) => n.textContent.trim()))

test('«Crear lead» abre «Lead creado» con sus tres salidas, «Anotar el primer seguimiento» como principal, y sobrevive a recargar', async ({
  page,
}, info) => {
  const nombre = `E2E Creado ${info.project.name}`
  await entrar(page, personas.duena)
  const id = await crearDesdeN(page, nombre)
  const creado = dialogoDeLeadCreado(page)
  await expect(creado).toHaveAccessibleName(`Lead creado · ${nombre}`)
  await expect(page).toHaveURL(new RegExp(`\\?panel=lead-creado&para=${id}$`))
  expect(await salidasDelPie(creado)).toEqual([
    'Crear otro lead',
    'Ver la ficha',
    'Anotar el primer seguimiento',
  ])
  await expect(creado.getByRole('link', { name: 'Anotar el primer seguimiento' })).toBeFocused()

  // Recargar lee el lead: el título conserva el nombre y las salidas siguen.
  await page.reload()
  await expect(creado).toHaveAccessibleName(`Lead creado · ${nombre}`)
  await expect(creado.getByRole('link', { name: 'Anotar el primer seguimiento' })).toBeVisible()

  // «Ver la ficha» lleva a la ficha, sin panel abierto.
  await creado.getByRole('link', { name: 'Ver la ficha' }).click()
  await expect(page).toHaveURL(new RegExp(`/leads/${id}$`))
  await expect(creado).toHaveCount(0)
})

test('«Crear otro lead» abre el alta vacía, con el foco en el campo que abre activo', async ({
  page,
}, info) => {
  await entrar(page, personas.duena)
  await crearDesdeN(page, `E2E Otro ${info.project.name}`)
  await dialogoDeLeadCreado(page).getByRole('button', { name: 'Crear otro lead' }).click()
  const panel = dialogo(page)
  await expect(panel).toBeVisible()
  await expect(page).toHaveURL(/\?panel=nuevo-lead$/)
  await expect(panel.getByLabel('Teléfono principal')).toBeFocused({ timeout: 10_000 })
  await expect(panel.getByLabel('Teléfono principal')).toHaveValue('')
  await expect(panel.getByLabel('Nombre', { exact: true })).toHaveValue('')
  await expect(dialogoDeLeadCreado(page)).toHaveCount(0)
})

test('Esc y «Cerrar» dejan a la persona donde estaba', async ({ page }, info) => {
  await entrar(page, personas.duena)
  await crearDesdeN(page, `E2E Esc ${info.project.name}`)
  await cerrarLeadCreado(page)
  await expect(page).toHaveURL(/\/$/)

  await page.goto('/leads')
  await crearDesdeN(page, `E2E Cerrar ${info.project.name}`)
  const creado = dialogoDeLeadCreado(page)
  await creado.getByRole('button', { name: 'Cerrar' }).click()
  await expect(creado).toBeHidden()
  await expect(page).toHaveURL(/\/leads$/)
  await expect(dialogo(page)).toBeHidden()
})

test('sin «leads.editar», «Ver la ficha» es la principal y no se ofrece anotar', async ({
  page,
}, info) => {
  await entrar(page, personas.veTodos)
  await crearDesdeN(page, `E2E Ve Todos ${info.project.name}`)
  const creado = dialogoDeLeadCreado(page)
  expect(await salidasDelPie(creado)).toEqual(['Crear otro lead', 'Ver la ficha'])
  await expect(creado.getByRole('link', { name: 'Ver la ficha' })).toBeFocused()
  await expect(creado.getByRole('link', { name: 'Anotar el primer seguimiento' })).toHaveCount(0)
})

test('`Ctrl+S` no abre «Lead creado»: deja el alta vacía y avisa con «Abrir ficha»', async ({
  page,
}, info) => {
  await entrar(page, personas.duena)
  const nacional = await llenarElAlta(page, `E2E Ctrl S ${info.project.name}`)
  const panel = dialogo(page)
  await page.keyboard.press('Control+s')
  await expect(page.getByText(/^Lead creado/)).toBeVisible()
  await expect(panel.getByLabel('Teléfono principal')).toHaveValue('')
  await expect(panel.getByLabel('Teléfono principal')).toBeFocused()
  await expect(dialogoDeLeadCreado(page)).toHaveCount(0)
  const id = await idDelLead(nacional)

  // Todavía no tiene seguimientos: la ficha abre en esa sección.
  await page.getByRole('button', { name: 'Abrir ficha' }).click()
  await expect(page).toHaveURL(new RegExp(`/leads/${id}\\?seccion=seguimientos$`))
})
