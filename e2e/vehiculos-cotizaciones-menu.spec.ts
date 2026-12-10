import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { borrarRolesDePrueba } from './soporte/base'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import { limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import { literal, sql } from './soporte/sql'

// El «⋯» y el pie de cada tarjeta de «Cotizaciones de este vehículo» (`docs/UX.md` › «Vehículo»): el menú del listado, con «Compartir cotización…» primero, y entre el último
// dato y «Aprobar esta» sólo el espacio de la regla.

let origen = { id: '', nombre: '' }
let duena = ''
const vehiculos = { menu: '', pie: '' }

function crearVehiculo(titulo: string): string {
  sql(
    `insert into public.vehiculos (origen_id, titulo) values (${literal(origen.id)}::uuid, ${literal(titulo)})`,
  )
  return sql(
    `select id from public.vehiculos where origen_id = ${literal(origen.id)}::uuid and titulo = ${literal(titulo)}`,
  )
}

test.beforeAll(async ({}, info) => {
  await borrarRolesDePrueba()
  ;({ origen, duena } = await prepararGuardado(info.project.name, 'vehmenu'))
  vehiculos.menu = crearVehiculo('Menú de tarjetas')
  vehiculos.pie = crearVehiculo('Pie de tarjetas')
  for (const vehiculoId of [vehiculos.menu, vehiculos.pie]) {
    sembrarCotizaciones({
      origenId: origen.id,
      vehiculoId,
      creadoPor: idDePersona(duena),
      cuantas: 2,
    })
  }
})

test.afterAll(async () => {
  await limpiarGuardado()
  await borrarRolesDePrueba()
})

const indice = (page: Page): Locator =>
  page.getByRole('navigation', { name: 'Índice de la ficha' }).getByRole('link')
const tarjetas = (page: Page): Locator =>
  page.getByRole('list', { name: 'Cotizaciones de este vehículo' }).locator('article')

test('E2E el «⋯» de una tarjeta ofrece lo del listado, «Compartir cotización…» primero, y aprueba; reportar abre su diálogo con su URL', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/vehiculos/${vehiculos.menu}`)
  await indice(page).getByText('Cotizaciones').click()
  await expect(tarjetas(page)).toHaveCount(2)
  const numero = sql(
    `select numero from public.cotizaciones where vehiculo_id = ${literal(vehiculos.menu)}::uuid order by creado_en desc, id desc limit 1`,
  )
  const primera = tarjetas(page).first()
  const mas = primera.getByRole('button', { name: `Más acciones de N.º ${numero}` })
  await mas.click()
  const menu = page.getByRole('menu', { name: `Más acciones de N.º ${numero}` })
  await expect(menu.getByRole('menuitem').first()).toHaveText('Compartir cotización…')
  await menu.getByRole('menuitem', { name: 'Reportar…' }).click()
  await expect(page).toHaveURL(/panel=[a-z-]+&para=[0-9a-f-]{36}/)
  // La URL cambia antes de que llegue el código del diálogo: un `Escape` antes de tenerlo abierto se pierde.
  const reporte = page.getByRole('dialog', { name: `Reportar la cotización n.º ${numero}` })
  await expect(reporte.getByRole('textbox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page).not.toHaveURL(/panel=/)
  await mas.click()
  await page
    .getByRole('menu', { name: `Más acciones de N.º ${numero}` })
    .getByRole('menuitem', { name: 'Aprobar', exact: true })
    .click()
  // La aprobada pasa a la ranura fija; la otra queda en la fila.
  await expect(
    page.getByRole('list', { name: 'Cotización destacada de este vehículo' }),
  ).toContainText('Aprobada')
  await expect(tarjetas(page)).toHaveCount(1)
})

test('E2E las tarjetas miden lo mismo y entre el último dato y «Aprobar esta» sólo va el espacio de la regla', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/vehiculos/${vehiculos.pie}`)
  await indice(page).getByText('Cotizaciones').click()
  await expect(tarjetas(page)).toHaveCount(2)
  const tarjeta = tarjetas(page).first()
  const aprobar = tarjeta.getByRole('button', { name: 'Aprobar esta' })
  await expect(aprobar).toBeVisible()
  const autor = tarjeta.locator('[data-autor-de-la-cotizacion]')
  const vigencia = autor.locator('xpath=following-sibling::div[1]')
  const ultimo = (await vigencia.boundingBox()) ?? (await autor.boundingBox())
  const boton = await aprobar.boundingBox()
  const una = await tarjeta.boundingBox()
  const otra = await tarjetas(page).nth(1).boundingBox()
  if (!ultimo || !boton || !una || !otra) throw new Error('sin caja')
  // El `gap-2` de la tarjeta (0,5 rem = 8 px por defecto): nada más entre los dos.
  const hueco = boton.y - (ultimo.y + ultimo.height)
  expect(hueco).toBeLessThanOrEqual(10)
  expect(Math.abs(una.height - otra.height)).toBeLessThanOrEqual(1)
  // Debajo de «Aprobar esta», sólo el margen de la tarjeta.
  expect(una.y + una.height - (boton.y + boton.height)).toBeLessThanOrEqual(20)
})
