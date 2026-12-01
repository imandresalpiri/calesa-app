import { expect, test, type Page } from './soporte/prueba'
import {
  abrirConN,
  crearElLead,
  dialogo,
  dialogoDeLeadCreado,
  entrar,
  limpiarAlta,
  prepararAlta,
  type PersonasDelAlta,
} from './soporte/alta'
import { crearLead } from './soporte/leads'
import {
  apagarTodosLosTipos,
  codigoDePaisDeLaEmpresa,
  leadsConTelefono,
  mandarAlLimbo,
  seguimientosDe,
  telefonoAlAzar,
} from './soporte/leads-alta'

// Los bordes de lo que sigue a guardar el alta: «Tomar lead» titula «Lead tomado», sin red `Ctrl+Enter` no navega (abre «Lead creado»),
// sin tipos de seguimiento activos «Anotar el primer seguimiento» sigue (lo resuelve la ficha) y lo escrito sin red sale solo al volver.
test.describe.configure({ mode: 'serial' })

let personas: PersonasDelAlta
let restaurar = async () => {}
let codigo = ''

test.beforeAll(async ({}, info) => {
  const terreno = await prepararAlta(`${info.project.name}-seg2`)
  personas = terreno.personas
  restaurar = terreno.restaurarCatalogos
  codigo = await codigoDePaisDeLaEmpresa()
})

test.afterAll(async () => {
  await limpiarAlta(restaurar)
})

const nuevoNumero = () => {
  const nacional = telefonoAlAzar()
  return { nacional, normalizado: `${codigo}${nacional}` }
}

async function llenarDatos(page: Page, nacional: string, nombre: string) {
  const panel = dialogo(page)
  await panel.getByLabel('Teléfono principal').fill(nacional)
  await panel.getByLabel('Nombre', { exact: true }).fill(nombre)
}

test('«Tomar lead» abre «Lead tomado» con el nombre que ya tenía', async ({ page }, info) => {
  const { nacional, normalizado } = nuevoNumero()
  const nombre = `Limbo Tomado ${info.project.name}`
  const leadId = await crearLead({ nombre, telefono: normalizado, deQuien: personas.berta })
  await mandarAlLimbo(leadId)
  await entrar(page, personas.duena)
  await page.goto('/leads')
  await abrirConN(page)
  const panel = dialogo(page)
  await panel.getByLabel('Teléfono principal').fill(nacional)
  await expect(panel.getByText('Sin dueño.')).toBeVisible()
  await panel.getByLabel('Nombre', { exact: true }).fill('Nombre que no pisa')
  await panel.getByRole('button', { name: 'Tomar lead' }).click()
  await crearElLead(page)
  const tomado = dialogoDeLeadCreado(page)
  // `crearLead` le antepone «E2E ».
  await expect(tomado).toHaveAccessibleName(`Lead tomado · E2E ${nombre}`)
  await expect(page).toHaveURL(new RegExp(`\\?panel=lead-creado&para=${leadId}$`))
  await expect(tomado.getByRole('link', { name: 'Anotar el primer seguimiento' })).toBeFocused()
})

test('si la red se cae mientras guarda, `Ctrl+Enter` no navega: abre «Lead creado»', async ({
  page,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  const nombre = `E2E Sin Red Al Volver ${info.project.name}`
  await entrar(page, personas.duena)
  await abrirConN(page)
  await llenarDatos(page, nacional, nombre)
  // La conexión se pierde con el envío en camino: el lead se guarda, pero al volver la respuesta el navegador dice que no hay red.
  await page.route('**/*', async (ruta) => {
    const pedido = ruta.request()
    if (pedido.method() === 'POST' && (pedido.postData() ?? '').includes(nombre)) {
      await page.evaluate(() => {
        Object.defineProperty(Navigator.prototype, 'onLine', {
          configurable: true,
          get: () => false,
        })
      })
    }
    await ruta.fallback()
  })
  await page.keyboard.press('Control+Enter')
  const creado = dialogoDeLeadCreado(page)
  await expect(creado).toHaveAccessibleName(`Lead creado · ${nombre}`)
  const [lead] = await leadsConTelefono(normalizado)
  expect(lead).toBeDefined()
  await expect(page).toHaveURL(new RegExp(`\\?panel=lead-creado&para=${lead?.id ?? ''}$`))
  await expect(creado.getByRole('link', { name: 'Anotar el primer seguimiento' })).toBeVisible()
})

test('sin tipos de seguimiento activos, «Anotar el primer seguimiento» sigue y la ficha avisa', async ({
  page,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  const volver = await apagarTodosLosTipos()
  try {
    await entrar(page, personas.duena)
    await page.goto('/leads')
    await abrirConN(page)
    await llenarDatos(page, nacional, `E2E Sin Tipos ${info.project.name}`)
    await crearElLead(page)
    await dialogoDeLeadCreado(page)
      .getByRole('link', { name: 'Anotar el primer seguimiento' })
      .click()
    const [lead] = await leadsConTelefono(normalizado)
    await expect(page).toHaveURL(
      new RegExp(`/leads/${lead?.id ?? ''}\\?seccion=seguimientos&panel=anotar-seguimiento$`),
    )
    // La ficha avisa y no abre el modal: sin tipos no se anota.
    await expect(page.getByText('No hay tipos de seguimiento activos.')).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Anotar seguimiento' })).toHaveCount(0)
    expect(await seguimientosDe(lead?.id ?? '')).toEqual([])
  } finally {
    await volver()
  }
})

test('sin red, lo escrito queda en el alta y sale solo al volver, una vez', async ({
  page,
  context,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  await entrar(page, personas.duena)
  await abrirConN(page)
  const panel = dialogo(page)
  await llenarDatos(page, nacional, `E2E Sin red ${info.project.name}`)

  await context.setOffline(true)
  await page.keyboard.press('Control+s')
  await expect(panel.getByText(/No hay conexión\. Lo que escribiste sigue acá/)).toBeVisible()
  await expect(panel.getByLabel('Teléfono principal')).toHaveValue(nacional)
  expect(await leadsConTelefono(normalizado)).toHaveLength(0)

  await context.setOffline(false)
  await expect(page.getByText(/^Lead creado/)).toBeVisible()
  await expect(panel.getByLabel('Teléfono principal')).toHaveValue('')
  await expect.poll(async () => (await leadsConTelefono(normalizado)).length).toBe(1)
})
