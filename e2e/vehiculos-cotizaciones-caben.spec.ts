import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { borrarRolesDePrueba } from './soporte/base'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import { afirmarAltoIgual, afirmarQueLaFilaCabe } from './soporte/cotizaciones-sin-encimar'
import { limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import { textoGrandeAlCargar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'

// La fila de tarjetas del bloque «Cotizaciones de este vehículo» cabe entera en su bloque en todos los anchos y no tapa al de abajo (`docs/UX.md` › «Cotizaciones del lead y del
// vehículo»); la del lead lo prueba en `e2e/leads-cotizaciones.spec.ts`.

let vehiculo = ''
let duena = ''

test.beforeAll(async ({}, info) => {
  await borrarRolesDePrueba()
  const terreno = await prepararGuardado(info.project.name, 'vehcaben')
  duena = terreno.duena
  sql(
    `insert into public.vehiculos (origen_id, titulo) values (${literal(terreno.origen.id)}::uuid, 'Caben las tarjetas')`,
  )
  vehiculo = sql(
    `select id from public.vehiculos where origen_id = ${literal(terreno.origen.id)}::uuid and titulo = 'Caben las tarjetas'`,
  )
  sembrarCotizaciones({
    origenId: terreno.origen.id,
    vehiculoId: vehiculo,
    creadoPor: idDePersona(duena),
    cuantas: 4,
  })
})

test.afterAll(async () => {
  await limpiarGuardado()
  await borrarRolesDePrueba()
})

const bloque = (page: Page): Locator =>
  page.getByRole('region', { name: 'Cotizaciones de este vehículo', exact: true })
const lista = (page: Page): Locator =>
  page.getByRole('list', { name: 'Cotizaciones de este vehículo' })
const tarjetas = (page: Page): Locator => lista(page).locator('article')
const destacada = (page: Page): Locator =>
  page.getByRole('list', { name: 'Cotización destacada de este vehículo' })

test('E2E la fila cabe en su bloque y no tapa al de abajo en todos los anchos, sin ranura y con ella, y la tarjeta no crece con la ventana', async ({
  page,
}) => {
  // Sin aprobada, como al empezar (una repetición ya aprobó una).
  sql(`delete from public.cotizaciones_aprobadas where vehiculo_id = ${literal(vehiculo)}::uuid`)
  await entrar(page, duena, { fresco: true })
  await page.goto(`/vehiculos/${vehiculo}?seccion=cotizaciones`)
  await expect(tarjetas(page)).toHaveCount(4)
  await expect(destacada(page)).toHaveCount(0)
  afirmarAltoIgual(await afirmarQueLaFilaCabe(page, bloque(page)), 1280, 1920)

  // Al aprobar una, pasa a la ranura: el bloque la contiene en cada ancho y la fila mide lo de siempre.
  await tarjetas(page).nth(2).getByRole('button', { name: 'Aprobar esta' }).click()
  await expect(destacada(page).locator('article')).toBeVisible()
  await expect(tarjetas(page)).toHaveCount(3)
  afirmarAltoIgual(await afirmarQueLaFilaCabe(page, bloque(page)), 1280, 1920)
})

test('E2E con el texto al 200 % la fila y la ranura caben en su bloque', async ({ page }) => {
  await textoGrandeAlCargar(page)
  await entrar(page, duena, { fresco: true })
  await page.goto(`/vehiculos/${vehiculo}?seccion=cotizaciones`)
  await expect(tarjetas(page).first()).toBeVisible()
  await afirmarQueLaFilaCabe(page, bloque(page), [390, 1280, 1920])
})
