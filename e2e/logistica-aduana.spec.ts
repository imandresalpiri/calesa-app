import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  admin,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  borrarAduana,
  PREFIJO_DE_NUMERO_E2E,
  sembrarAduana,
  sembrarTributos,
  type TerrenoDeAduana,
} from './soporte/aduana'
import { abrirSeccionDeLaUnidad } from './soporte/unidad'

// La aduana (6.09): quien gestiona crea una declaración y le suma vehículos eligiéndolos de la lista (a la vista sin escribir, con teclado y buscando por VIN; «Deshacer» los quita). Con
// canal asignado ya no se agrega ni se quita y, cuando los vehículos tienen su gasto de tributos (sembrado por la base, no por la pantalla), la fila dice «Pagada» y el panel de la unidad
// dice «Tributos pagados: sí». Quien no gestiona no ve «Nueva declaración».
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let terreno: TerrenoDeAduana
let numero = ''
// La de la lista: su número no contiene el otro (las filas se filtran por texto).
let numeroDeLaLista = ''
// Los tres vehículos en la fase que permite aduana, con su VIN.
let conVin: { id: string; titulo: string; vin: string }[] = []

// Un VIN sin I, O ni Q: `ADVN` + el proyecto + un número.
const vinDe = (n: number) => `ADVN${proyecto === 'movil' ? 'MV' : 'ES'}000000${String(n)}`

async function sembrarConVin(): Promise<{ id: string; titulo: string; vin: string }[]> {
  const cuarto = `E2E Hilux cuarta ${proyecto}`
  const { data, error } = await admin()
    .from('vehiculos')
    .insert({ origen_id: terreno.origen.id, titulo: cuarto, fase_id: terreno.fase.id })
    .select('id')
    .single<{ id: string }>()
  if (error) throw new Error(`No se pudo crear el cuarto vehículo: ${error.message}`)
  const vehiculos = [terreno.enFase, terreno.tercero, { id: data.id, titulo: cuarto }].map(
    (v, i) => ({ ...v, vin: vinDe(i + 1) }),
  )
  for (const v of vehiculos) {
    const cambio = await admin().from('vehiculos').update({ vin: v.vin }).eq('id', v.id)
    if (cambio.error) throw new Error(`No se pudo poner el VIN: ${cambio.error.message}`)
  }
  return vehiculos
}

// El alta (sólo el número es obligatorio): al guardar queda abierta la declaración nueva.
async function crearDeclaracion(page: Page, suNumero: string): Promise<Locator> {
  await page.getByRole('button', { name: 'Nueva declaración' }).click()
  const formulario = page.getByRole('dialog', { name: 'Nueva declaración', exact: true })
  await formulario.getByLabel('Número').fill(suNumero)
  await formulario.getByRole('button', { name: 'Crear declaración' }).click()
  return page.getByRole('dialog', { name: `Declaración N.º ${suNumero}`, exact: true })
}

const vehiculosDe = (panel: Locator, n: number) =>
  panel.getByRole('heading', { name: `Vehículos (${String(n)})`, exact: true })

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  numero = `${PREFIJO_DE_NUMERO_E2E}${proyecto}`
  numeroDeLaLista = `${PREFIJO_DE_NUMERO_E2E}L-${proyecto}`
  await borrarAduana(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  await crearDuenaDePrueba({
    email: correoDePrueba(`duena-aduana-${proyecto}`),
    contrasena: CONTRASENA,
    nombre: 'Dalia Aduana',
  })
  terreno = await sembrarAduana(proyecto)
  conVin = await sembrarConVin()
})

test.afterAll(async () => {
  await borrarAduana(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('E2E quien no gestiona la aduana ve la lista sin «Nueva declaración»', async ({ page }) => {
  await entrar(page, terreno.sinGestionar, { fresco: true })
  await page.goto(`/logistica/aduana?origen=${terreno.origen.id}`)
  await expect(page.getByText('Todavía no hay declaraciones.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nueva declaración' })).toHaveCount(0)
})

test('E2E agregar vehículos desde la lista: con teclado y buscando por VIN, y deshacerlo', async ({
  page,
}) => {
  await entrar(page, terreno.conAduana, { fresco: true })
  await page.goto(`/logistica/aduana?origen=${terreno.origen.id}`)
  await expect(
    page.getByText('Una declaración es el trámite de aduana de uno o varios vehículos.').first(),
  ).toBeVisible()
  const panel = await crearDeclaracion(page, numeroDeLaLista)
  await expect(panel.getByText('El trámite de aduana de estos vehículos.')).toBeVisible()
  await expect(vehiculosDe(panel, 0)).toBeVisible()
  await expect(panel.getByText('Sin vehículos.')).toBeVisible()

  // La lista se ve sin escribir y dice cuántos van elegidos.
  await panel.getByRole('button', { name: 'Agregar vehículos' }).click()
  await expect(page).toHaveURL(/panel=agregar-vehiculos/)
  const lista = panel.getByRole('listbox', { name: 'Vehículos para agregar' })
  for (const v of conVin) {
    await expect(lista.getByRole('option').filter({ hasText: v.titulo })).toBeVisible()
  }
  await expect(panel.getByRole('button', { name: 'Agregar vehículos' })).toBeDisabled()
  await expect(panel.getByText('Elige al menos un vehículo.')).toBeVisible()

  // Dos con el teclado: del buscador se baja a la lista, Espacio marca y ↓ recorre.
  await panel.getByLabel('Buscar por título, VIN o lote').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press(' ')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press(' ')
  await expect(panel.getByText('2 elegidos')).toBeVisible()
  await expect(lista.getByRole('option', { selected: true })).toHaveCount(2)

  // El que falta se busca por su VIN; los dos de antes siguen elegidos.
  const falta = await lista.getByRole('option', { selected: false }).innerText()
  const tercero = conVin.find((v) => falta.includes(v.titulo))
  if (!tercero) throw new Error(`No se reconoce la opción sin marcar: ${falta}`)
  await panel.getByLabel('Buscar por título, VIN o lote').fill(tercero.vin)
  await expect(lista.getByRole('option')).toHaveCount(1)
  await lista.getByRole('option').filter({ hasText: tercero.vin }).click()
  await expect(panel.getByText('3 elegidos')).toBeVisible()

  await panel.getByRole('button', { name: 'Agregar 3 vehículos' }).click()
  await expect(vehiculosDe(panel, 3)).toBeVisible()
  await expect(page).not.toHaveURL(/panel=agregar-vehiculos/)
  for (const v of conVin) {
    await expect(panel.getByText(`VIN ${v.vin}`)).toBeVisible()
  }
  await expect(page.getByText('Se agregaron 3')).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(vehiculosDe(panel, 0)).toBeVisible()
})

// @sin-celular: la tarea de oro lee la fila de la lista como tabla; en el celular son tarjetas y los paneles son los mismos drawers
test('E2E crear una declaración con dos vehículos, asignarle el canal y verla pagada', async ({
  page,
}) => {
  await entrar(page, terreno.conAduana, { fresco: true })
  await page.goto(`/logistica/aduana?origen=${terreno.origen.id}`)
  // La declaración nueva queda abierta, sin vehículos: todavía no se le asigna canal.
  const resumen = await crearDeclaracion(page, numero)
  await expect(resumen.getByText('Sin vehículos.')).toBeVisible()
  const mas = resumen.getByRole('button', { name: `Más acciones de la declaración ${numero}` })
  await mas.click()
  await expect(page.getByRole('menuitem', { name: 'Asignar canal' })).toBeDisabled()
  await expect(
    page.getByText('Agrega al menos un vehículo antes de asignar el canal.'),
  ).toBeVisible()
  await page.keyboard.press('Escape')

  await resumen.getByRole('button', { name: 'Agregar vehículos' }).click()
  for (const vehiculo of [terreno.enFase, terreno.tercero]) {
    await resumen.getByRole('option').filter({ hasText: vehiculo.titulo }).click()
  }
  await resumen.getByRole('button', { name: 'Agregar 2 vehículos' }).click()
  await expect(resumen.getByText('Falta el tributo')).toHaveCount(2)
  // Cada vehículo dice dónde viaja: éstos no van en ningún contenedor ni embarque.
  await expect(resumen.getByText('Sin transporte')).toHaveCount(2)
  await expect(
    resumen.getByRole('button', { name: `Quitar ${terreno.enFase.titulo}` }),
  ).toBeVisible()

  // El resumen ya dice cuántos tributos faltan (la lista, detrás del panel modal, no se consulta por rol).
  await expect(resumen.getByText('Faltan los tributos de 2')).toBeVisible()

  // El canal fija la composición: ni «Quitar» ni «Agregar vehículos».
  await mas.click()
  await page.getByRole('menuitem', { name: 'Asignar canal' }).click()
  const canal = page.getByRole('dialog', { name: `Asignar canal a la declaración ${numero}` })
  await expect(canal.getByText('la composición queda fija')).toBeVisible()
  await canal.getByLabel('Canal de aforo').selectOption({ label: 'Verde' })
  await canal.getByRole('button', { name: 'Asignar canal' }).click()
  await expect(canal).toBeHidden()
  await expect(resumen.getByText('Con canal asignado, los vehículos ya no cambian.')).toBeVisible()
  await expect(resumen.getByRole('button', { name: /^Quitar / })).toHaveCount(0)
  await expect(resumen.getByRole('button', { name: 'Agregar vehículos' })).toHaveCount(0)
  await mas.click()
  await expect(page.getByRole('menuitem', { name: 'Cambiar canal' })).toBeVisible()
  await page.keyboard.press('Escape')

  // En otra declaración, los de ésta sólo salen sin «Sólo sin declaración», apagados y con su número.
  await page.goto(`/logistica/aduana?origen=${terreno.origen.id}`)
  await page
    .getByRole('row')
    .filter({ hasText: numeroDeLaLista })
    .getByText(numeroDeLaLista, { exact: true })
    .click()
  const otra = page.getByRole('dialog', { name: `Declaración N.º ${numeroDeLaLista}`, exact: true })
  await otra.getByRole('button', { name: 'Agregar vehículos' }).click()
  const ocupado = otra.getByRole('option').filter({ hasText: terreno.enFase.titulo })
  await expect(otra.getByRole('option')).toHaveCount(1)
  await expect(ocupado).toHaveCount(0)
  await otra.getByRole('button', { name: 'Sólo sin declaración' }).click()
  await expect(ocupado).toContainText(`En la declaración N.º ${numero}`)
  await expect(ocupado).toHaveAttribute('aria-disabled', 'true')

  // Con el gasto de tributos de los dos (sembrado), la declaración queda pagada.
  await sembrarTributos(terreno.enFase.id)
  await sembrarTributos(terreno.tercero.id)
  await page.goto(`/logistica/aduana?origen=${terreno.origen.id}`)
  const fila = page.getByRole('row').filter({ hasText: numero })
  await expect(fila.getByText('Pagada', { exact: true })).toBeVisible()
  // La fila nombra sus vehículos, por título.
  const nombres = [terreno.enFase.titulo, terreno.tercero.titulo].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
  await expect(fila).toContainText(`${nombres[0]} y ${nombres[1]}`)

  // Y el panel de la unidad lo dice.
  await page.goto(`/logistica/vehiculo/${terreno.enFase.id}`)
  await abrirSeccionDeLaUnidad(page, 'aduana')
  await expect(page.getByText('Tributos pagados: sí')).toBeVisible()
})
