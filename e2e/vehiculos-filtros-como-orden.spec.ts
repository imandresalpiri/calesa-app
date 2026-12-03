import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import {
  SEPARADOR,
  esperarLista,
  idaYVuelta,
  modoDeLosFiltros,
} from './soporte/filtros-que-ordenan'
import {
  aLaVista,
  cerrarPanelDeFiltros,
  entrar,
  esMovil,
  limpiarInventario,
  panelDeFiltros,
  prepararInventario,
  type Terreno,
} from './soporte/inventario'
import { capturar, sinScrollHorizontal } from './soporte/recorrido'
import { cargarVehiculos } from './soporte/vehiculos'

// «Filtrar | Ordenar» del panel de filtros en `/vehiculos` (`?modo=ordenar`): con «Año, desde» 2020, primero los que cumplen, después «No cumplen los filtros» y el
// resto del origen, cada grupo del más nuevo al más viejo, en la tabla y en las tarjetas. Son 24 vehículos (los pares, de 2022; los impares, de 2012) y uno sin año, que
// es del resto: cumplen 12 y la frontera cae en la segunda página de 10. El orden por el cierre, en `vehiculos-filtro-situacion.spec.ts`.
test.describe.configure({ mode: 'serial' })

const CUANTOS = 24
const SIN_ANIO = 'E2E Sin año'
const UNO = /E2E (?:Orden \d\d|Sin año)/
const nombreDe = (i: number) => `E2E Orden ${String(i).padStart(2, '0')}`

// Como los lista la base: `Orden 00` es el más nuevo y el que no tiene año, el más viejo.
const TODOS = Array.from({ length: CUANTOS }, (_, i) => i)
const CUMPLEN = TODOS.filter((i) => i % 2 === 0).map(nombreDe)
const RESTO = [...TODOS.filter((i) => i % 2 === 1).map(nombreDe), SIN_ANIO]
const EN_ORDEN = [...CUMPLEN, SEPARADOR, ...RESTO]

let t: Terreno

test.beforeAll(async ({}, info) => {
  test.setTimeout(120_000)
  t = await prepararInventario(info.project.name)
  await cargarVehiculos(t.taiwan.id, [
    { titulo: SIN_ANIO },
    ...[...TODOS].reverse().map((i) => ({ titulo: nombreDe(i), anio: i % 2 === 0 ? 2022 : 2012 })),
  ])
})

test.afterAll(async () => {
  await limpiarInventario()
})

const irA = (page: Page, consulta: string) =>
  page.goto(`/vehiculos?origen=${t.taiwan.id}${consulta}`)

const separador = (page: Page) => aLaVista(page.locator('main [data-separador="no-cumplen"]'))

async function ancho(lugar: Locator): Promise<number> {
  return Math.round((await lugar.boundingBox())?.width ?? 0)
}

test('«Ordenar» con un año desde el panel: primero los que cumplen y el resto debajo; recargar lo conserva y «Filtrar» lo quita', async ({
  page,
}, info) => {
  await entrar(page, t.duena)
  await irA(page, '&por=50')
  await esperarLista(page, UNO, [...TODOS.map(nombreDe), SIN_ANIO])
  const panel = await panelDeFiltros(page)
  await panel.getByRole('spinbutton', { name: 'Año, desde' }).fill('2020')
  await expect(page).toHaveURL(/anio\.min=2020/)
  await panel
    .getByRole('group', { name: 'Qué hacen los filtros' })
    .getByRole('button', { name: 'Ordenar' })
    .click()
  await cerrarPanelDeFiltros(page)
  await expect(page).toHaveURL(/modo=ordenar/)
  await esperarLista(page, UNO, EN_ORDEN)
  await expect(
    page.getByRole('button', { name: 'Ordenando por 1 filtro: volver a filtrar' }),
  ).toBeVisible()
  await expect(page.getByText('Primero los que cumplen los filtros')).toBeVisible()
  await sinScrollHorizontal(page)
  await capturar(page, info, 'ordenando')
  await page.reload()
  await esperarLista(page, UNO, EN_ORDEN)
  await (await modoDeLosFiltros(page, 'Filtrar')).click()
  await cerrarPanelDeFiltros(page)
  await expect(page).not.toHaveURL(/modo=/)
  await expect(page).toHaveURL(/anio\.min=2020/)
  await esperarLista(page, UNO, CUMPLEN)
})

test('paginar hacia adelante y de vuelta no repite ni salta a ninguno', async ({ page }) => {
  await entrar(page, t.duena)
  await irA(page, '&anio.min=2020&modo=ordenar&por=10')
  await idaYVuelta(page, UNO, [
    EN_ORDEN.slice(0, 10),
    // 12 cumplen: dos acá, la línea y ocho del resto.
    EN_ORDEN.slice(10, 21),
    // La página entera es del resto: la línea va arriba.
    [SEPARADOR, ...EN_ORDEN.slice(21)],
  ])
})

test('la línea cruza la tabla entera y la rejilla de tarjetas entera', async ({ page }, info) => {
  await entrar(page, t.duena)
  const consulta = '&anio.min=2020&modo=ordenar&por=50'
  if (!esMovil(page)) {
    await irA(page, `${consulta}&vista=tabla`)
    await esperarLista(page, UNO, EN_ORDEN)
    const columnas = await aLaVista(page.getByRole('columnheader')).count()
    await expect(separador(page).getByRole('cell')).toHaveAttribute('colspan', String(columnas))
    expect(await ancho(separador(page))).toBe(await ancho(aLaVista(page.getByRole('table'))))
  }
  await irA(page, `${consulta}&vista=tarjetas`)
  await esperarLista(page, UNO, EN_ORDEN)
  await expect(aLaVista(page.getByRole('table'))).toHaveCount(0)
  const rejillas = aLaVista(page.locator('main ul:has(article)'))
  await expect(rejillas).toHaveCount(2)
  expect(await ancho(separador(page))).toBe(await ancho(rejillas.first()))
  await sinScrollHorizontal(page)
  await separador(page).scrollIntoViewIfNeeded()
  await capturar(page, info, 'tarjetas')
})

test('ninguno cumple, cumplen todos y la búsqueda, que sigue quitando', async ({ page }, info) => {
  await entrar(page, t.duena)
  await irA(page, '&anio.min=2030&modo=ordenar&por=50')
  await esperarLista(page, UNO, [SEPARADOR, ...TODOS.map(nombreDe), SIN_ANIO])
  await expect(page.getByText('Ninguno cumple los filtros')).toBeVisible()
  await capturar(page, info, 'ninguno-cumple')

  await irA(page, '&anio.min=2000&modo=ordenar&por=50&q=Orden')
  await esperarLista(page, UNO, TODOS.map(nombreDe))
  await expect(page.getByText('Ninguno cumple los filtros')).toHaveCount(0)

  // «Orden 10» a «Orden 19».
  await irA(page, '&anio.min=2020&modo=ordenar&por=50&q=Orden+1')
  await esperarLista(page, UNO, [
    ...[10, 12, 14, 16, 18].map(nombreDe),
    SEPARADOR,
    ...[11, 13, 15, 17, 19].map(nombreDe),
  ])

  // Sin coincidencias, se limpia la búsqueda y los filtros siguen puestos.
  await irA(page, '&anio.min=2020&modo=ordenar&por=50&q=NadaSeLlamaAsi')
  await aLaVista(page.getByRole('button', { name: 'Limpiar búsqueda' })).click()
  await expect(page).not.toHaveURL(/[?&]q=/)
  await expect(page).toHaveURL(/anio\.min=2020/)
  await esperarLista(page, UNO, EN_ORDEN)
})
