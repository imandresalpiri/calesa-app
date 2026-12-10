import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import { capturar } from './soporte/recorrido'
import { limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import { literal, sql } from './soporte/sql'

// La cotización destacada en la ficha del vehículo (`docs/UX.md` › «Cotizaciones del lead y del vehículo»): la ranura fija, su marca y el «⋯» de las tarjetas.

let duena = ''
let vehiculo = ''

test.beforeAll(async ({}, info) => {
  const guardado = await prepararGuardado(info.project.name, 'vehdest')
  duena = guardado.duena
  const origen = literal(guardado.origen.id)
  sql(`insert into public.vehiculos (origen_id, titulo) values (${origen}::uuid, 'Pestaña doce')`)
  vehiculo = sql(
    `select id from public.vehiculos where origen_id = ${origen}::uuid and titulo = 'Pestaña doce'`,
  )
  // Doce, y la final es la más vieja: queda fuera de las diez recientes.
  sembrarCotizaciones({
    origenId: guardado.origen.id,
    vehiculoId: vehiculo,
    creadoPor: idDePersona(duena),
    cuantas: 12,
  })
  sql(
    `update public.cotizaciones set clase = 'final' where id = (select id from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid order by creado_en, id limit 1)`,
  )
})

test.afterAll(async () => {
  await limpiarGuardado()
})

const lista = (page: Page): Locator =>
  page.getByRole('list', { name: 'Cotizaciones de este vehículo' })
const tarjetas = (page: Page): Locator => lista(page).locator('article')
const destacada = (page: Page): Locator =>
  page.getByRole('list', { name: 'Cotización destacada de este vehículo' })
const verMas = (page: Page): Locator =>
  page
    .getByRole('region', { name: 'Cotizaciones de este vehículo', exact: true })
    .getByRole('link', { name: 'Ver más' })

test('E2E la final, aunque sea la más vieja de doce, está en la ranura con su marca y no se mueve al deslizar la fila', async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  const numero = sql(
    `select numero from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid and clase = 'final'`,
  )
  await page.goto(`/vehiculos/${vehiculo}?seccion=cotizaciones`)
  const ranura = destacada(page)
  await expect(ranura.locator('article')).toContainText(`N.º ${numero}`)
  await expect(ranura.locator('[data-marca-de-la-tarjeta]')).toHaveText('Final · Aprobada')
  await expect(tarjetas(page)).toHaveCount(9)
  await expect(lista(page)).not.toContainText('Aprobada')

  // Con ancho, a la izquierda de la fila y de su alto; en el celular, arriba.
  const antes = await ranura.boundingBox()
  const fila = await lista(page).boundingBox()
  if (!antes || !fila) throw new Error('sin caja')
  if (info.project.name === 'movil') {
    expect(antes.y + antes.height).toBeLessThanOrEqual(fila.y)
  } else {
    expect(antes.x + antes.width).toBeLessThanOrEqual(fila.x)
    expect(Math.abs(antes.y - fila.y)).toBeLessThanOrEqual(1)
  }
  await capturar(page, info, 'vehiculo-final-en-la-ranura')
  await lista(page).evaluate((e) => {
    e.scrollLeft = e.scrollWidth
  })
  await expect(verMas(page)).toBeInViewport()
  expect(await ranura.boundingBox()).toEqual(antes)

  // En las tarjetas de la ficha «Marcar final…» va segunda.
  const otra = sql(
    `select numero from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid order by creado_en desc, id desc limit 1`,
  )
  await lista(page).evaluate((e) => {
    e.scrollLeft = 0
  })
  await tarjetas(page)
    .first()
    .getByRole('button', { name: `Más acciones de N.º ${otra}` })
    .click()
  const menu = page.getByRole('menu', { name: `Más acciones de N.º ${otra}` })
  await expect(menu.getByRole('menuitem').nth(1)).toHaveText('Marcar final…')
})
