import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { accionDelItem, agregarItems, tarjetaDe } from './soporte/repuestos-tarjetas'
import { esMovil } from './soporte/inventario'
import { sql } from './soporte/sql'
import { abrirVistaYOpciones } from './soporte/vista-y-opciones'

// El stock de un ítem de repuestos (8.10-2 y 8.10-3): en la hoja de `/repuestos/[id]`, la dueña abre «Stock» de un ítem de 3 unidades, pasa 2 a stock con una nota, la
// fila dice «En stock: 2» y el historial lista el movimiento; recargar con la URL del panel lo vuelve a abrir. Después, en la vista «Stock» de `/repuestos` la fila dice 2,
// reasigna 1 a otro proyecto (queda 1 y hay un ítem nuevo allá, en la base y en su hoja) y vende suelto lo que queda (la fila sale).
// La etiqueta no empieza con «E2E»: la limpieza de `repuestos-proyecto.spec.ts` borra esas (D12). Cada proyecto de Playwright usa la suya.
test.describe.configure({ mode: 'serial' })

const FILTRO = 'Filtro de aceite'
let etiqueta = ''
let destino = ''
let duena = ''
let proyecto = ''
const limpiar = () => {
  if (etiqueta !== '') {
    sql(`delete from repuestos_proyectos where vehiculo_etiqueta in ('${etiqueta}', '${destino}')`)
  }
}

test.beforeAll(async ({}, info) => {
  etiqueta = `Prueba stock e2e ${info.project.name}`
  destino = `Destino stock e2e ${info.project.name}`
  limpiar()
  duena = correoDePrueba(`duena-stock-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Stock' })
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
})

test('pasar 2 a stock desde la hoja: la fila dice cuántos y el historial lo lista', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  const nuevo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  await nuevo.getByLabel('Vehículo', { exact: true }).fill(etiqueta)
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  proyecto = new URL(page.url()).pathname.split('/').pop() ?? ''

  await agregarItems(page, [FILTRO])
  sql(`update repuestos_items set cantidad = 3 where proyecto_id = '${proyecto}'`)
  await page.reload()

  const tarjeta = tarjetaDe(page, FILTRO)
  await expect(tarjeta).toBeVisible()
  await expect(tarjeta.getByText(/En stock/)).toHaveCount(0)

  await accionDelItem(page, FILTRO, 'Stock')
  const panel = page.getByRole('dialog', { name: `Stock de «${FILTRO}»` })
  await expect(panel.getByText('Este ítem aún no tiene movimientos de stock.')).toBeVisible()
  await expect(panel.getByText('En stock: 0 de 3')).toBeVisible()
  await panel.getByLabel('Cantidad').fill('2')
  await panel.getByLabel('Nota').fill('Sobró del armado')
  await panel.getByRole('button', { name: 'Pasar a stock' }).click()

  const movimiento = panel.getByRole('listitem').filter({ hasText: 'Sobró del armado' })
  await expect(movimiento).toContainText('Pasar a stock')
  await expect(movimiento).toContainText('+2')
  await expect(panel.getByText('En stock: 2 de 3')).toBeVisible()
  await expect(panel.getByLabel('Cantidad')).toHaveValue('')
  // Con el panel abierto lo de atrás queda oculto para los roles: la tarjeta se busca por su texto.
  await expect(
    page.locator('[data-tarjeta-de-item]').filter({ hasText: FILTRO }).getByText('En stock: 2'),
  ).toBeVisible()

  const enLaBase = sql(
    `select i.stock_cantidad || ':' || m.motivo || ':' || m.cantidad from repuestos_items i join repuestos_stock_movimientos m on m.item_id = i.id where i.proyecto_id = '${proyecto}'`,
  )
  expect(enLaBase.trim()).toBe('2:sobrante:2')

  // Recargar con el panel en la URL lo vuelve a abrir con el movimiento.
  await page.reload()
  await expect(
    page
      .getByRole('dialog', { name: `Stock de «${FILTRO}»` })
      .getByRole('listitem')
      .filter({ hasText: 'Sobró del armado' }),
  ).toBeVisible()
})

test('en la vista «Stock»: reasignar 1 a otro proyecto y vender suelto lo que queda', async ({
  page,
}) => {
  await entrar(page, duena)
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  const nuevo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  await nuevo.getByLabel('Vehículo', { exact: true }).fill(destino)
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  const idDestino = new URL(page.url()).pathname.split('/').pop() ?? ''
  const numeroDe = (id: string) =>
    sql(`select numero from repuestos_proyectos where id = '${id}'`).trim()
  const nOrigen = numeroDe(proyecto)
  const nDestino = numeroDe(idDestino)

  await page.goto('/repuestos')
  // «Vista y opciones» › «Qué ver» › «Stock».
  await (
    await abrirVistaYOpciones(page)
  )
    .getByRole('navigation', { name: 'Qué ver' })
    .getByRole('link', { name: 'Stock' })
    .click()
  await expect(page).toHaveURL(/vista=stock/)
  const fila = page
    .locator('tr, li')
    .filter({ hasText: `#${nOrigen} ·` })
    .filter({ hasText: FILTRO })
  await expect(fila.getByText(/^(En stock: )?2$/)).toBeVisible()

  await fila.getByRole('button', { name: `Más acciones de ${FILTRO}` }).click()
  await page.getByRole('menuitem', { name: 'Reasignar a un proyecto' }).click()
  const reasignar = page.getByRole('dialog', { name: `Reasignar «${FILTRO}»` })
  await reasignar.getByLabel('Proyecto destino').fill(destino)
  await reasignar.getByRole('option', { name: new RegExp(`^#${nDestino} · `) }).click()
  await reasignar.getByLabel('Cantidad').fill('1')
  await reasignar.getByRole('button', { name: 'Reasignar' }).click()
  await expect(reasignar).toBeHidden()
  await expect(fila.getByText(/^(En stock: )?1$/)).toBeVisible()

  expect(
    sql(
      `select i.stock_cantidad || ':' || m.cantidad from repuestos_items i join repuestos_stock_movimientos m on m.item_id = i.id and m.motivo = 'reasignado' where i.proyecto_id = '${proyecto}'`,
    ).trim(),
  ).toBe('1:-1')
  expect(
    sql(
      `select descripcion || ':' || cantidad from repuestos_items where proyecto_id = '${idDestino}'`,
    ).trim(),
  ).toBe(`${FILTRO}:1`)
  await page.goto(`/repuestos/${idDestino}`)
  await expect(tarjetaDe(page, FILTRO)).toBeVisible()

  await page.goto('/repuestos?vista=stock&origen=sin-vehiculo')
  await fila.getByRole('button', { name: `Más acciones de ${FILTRO}` }).click()
  await page.getByRole('menuitem', { name: 'Vender suelto' }).click()
  const vender = page.getByRole('dialog', { name: `Vender suelto «${FILTRO}»` })
  await vender.getByLabel('Cantidad').fill('1')
  await vender.getByRole('button', { name: 'Vender suelto' }).click()
  await expect(vender).toBeHidden()
  await expect(fila).toHaveCount(0)
  expect(
    sql(
      `select i.stock_cantidad || ':' || m.cantidad from repuestos_items i join repuestos_stock_movimientos m on m.item_id = i.id and m.motivo = 'vendido' where i.proyecto_id = '${proyecto}'`,
    ).trim(),
  ).toBe('0:-1')
})

// La vista «Stock» como tabla clara de lo que hay en bodega (T931): sus columnas en el orden de la hoja, «Más de 30 días», reasignar desde la fila y, en el celular, tarjetas del
// mismo alto. Los ítems se siembran en el proyecto externo de arriba, con una fase del flujo de «Sin vehículo» y uno con 45 días en stock.
const VIEJO = 'Tablero de mando e2e'
const NUEVO = 'Espejo lateral e2e'
const LISTA = '/repuestos?vista=stock&origen=sin-vehiculo'
const visible = (page: Page, texto: string) => page.getByText(texto).filter({ visible: true })

test('el stock de la hoja: lo que dice cada fila y sus columnas en orden', async ({ page }) => {
  const fase = sql(
    `select f.id from fases f join repuestos_proyectos p on p.flujo_id = f.flujo_id where p.id = '${proyecto}' order by f.orden limit 1`,
  ).trim()
  const faseSql = fase === '' ? 'null' : `'${fase}'`
  sql(
    `insert into repuestos_items (proyecto_id, descripcion, cantidad, stock_cantidad, en_stock_desde, notas, fase_id)
       values ('${proyecto}', '${VIEJO}', 3, 3, now() - interval '45 days', 'vender', ${faseSql}),
              ('${proyecto}', '${NUEVO}', 1, 1, now(), null, null)`,
  )
  await entrar(page, duena)
  await page.goto(LISTA)
  const fila = page.locator('tr, li').filter({ hasText: VIEJO })
  await expect(fila).toBeVisible()
  await expect(fila).toContainText('vender')
  if (esMovil(page)) {
    await expect(fila).toContainText('hace 45 días')
    await expect(fila.getByText('En stock: 3')).toBeVisible()
    return
  }
  await expect(fila.getByRole('cell').nth(2)).toHaveAttribute('title', 'hace 45 días')
  await expect(page.getByRole('columnheader')).toHaveText([
    'Repuesto',
    'En stock',
    'Desde',
    'Vehículo y VIN de origen',
    'Cliente de origen',
    'Precio',
    'Dónde está',
    'Observaciones',
    'Acciones',
  ])
})

test('«Más de 30 días» deja lo viejo, y «Quitar filtros» lo devuelve todo', async ({ page }) => {
  await entrar(page, duena)
  await page.goto(`${LISTA}&antiguedad=mas-de-30`)
  await expect(visible(page, VIEJO)).toBeVisible()
  await expect(page.getByText(NUEVO)).toHaveCount(0)

  await page.goto(`${LISTA}&antiguedad=mas-de-30&q=zzzzqqqq`)
  await expect(page.getByText(VIEJO)).toHaveCount(0)
  await page.getByRole('button', { name: 'Quitar filtros' }).click()
  await expect(visible(page, NUEVO)).toBeVisible()
  await expect(visible(page, VIEJO)).toBeVisible()
})

test('reasignar desde la fila: el botón de escritorio o el «⋯» del celular', async ({ page }) => {
  await entrar(page, duena)
  await page.goto(LISTA)
  const fila = page.locator('tr, li').filter({ hasText: VIEJO })
  await expect(fila).toBeVisible()
  if (esMovil(page)) {
    await fila.getByRole('button', { name: `Más acciones de ${VIEJO}` }).click()
    await page.getByRole('menuitem', { name: 'Reasignar a un proyecto' }).click()
  } else {
    await fila.hover()
    await fila.getByRole('button', { name: `Reasignar ${VIEJO} a un proyecto` }).click()
  }
  const reasignar = page.getByRole('dialog', { name: `Reasignar «${VIEJO}»` })
  await reasignar.getByLabel('Proyecto destino').fill(destino)
  await reasignar.getByRole('option', { name: new RegExp(destino) }).click()
  await reasignar.getByLabel('Cantidad').fill('1')
  await reasignar.getByRole('button', { name: 'Reasignar' }).click()
  await expect(reasignar).toBeHidden()
  await expect(fila.getByText(/^(En stock: )?2$/)).toBeVisible()
})

test('en el celular las tarjetas del stock tienen el mismo alto', async ({ page }) => {
  test.skip(!esMovil(page), 'Las tarjetas por defecto son del celular.')
  await entrar(page, duena)
  await page.goto(LISTA)
  const tarjetas = page
    .locator('li')
    .filter({ hasText: /e2e/ })
    .filter({ has: page.getByRole('button', { name: /Más acciones de/ }) })
  await expect(tarjetas).toHaveCount(2)
  const altos = await Promise.all(
    [0, 1].map(async (n) => (await tarjetas.nth(n).boundingBox())?.height ?? 0),
  )
  expect(altos[0]).toBeGreaterThan(0)
  expect(altos[0]).toBe(altos[1])
})
