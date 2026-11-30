import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { desplazamientoDeLaVentana, medidaDe } from './soporte/ficha-con-desplazamiento-interno'
import { crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { aLaVista, esMovil } from './soporte/inventario'
import { limpiarListado, prepararListado, type TerrenoDelListado } from './soporte/leads-listado'
import { capturar, textoGrandeAlCargar } from './soporte/recorrido'

// La caja de la lista (`<CajaDeLaLista>`, T696): desde 768 px de ancho, 600 de alto y 40 rem de listado, un listado con filtros entra en la
// pantalla; la barra arriba y la lista en una caja que se desplaza por dentro, con la cabecera pegada y la paginación al pie, a la vista. El
// botón de filtros es sólo un ícono, a la izquierda del buscador. Al volver a la lista, la caja recupera su posición. En el celular y con el
// texto al 200 %, la página se desplaza como siempre.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado
const LEADS_DE_SOBRA = 30

test.beforeAll(async ({}, info) => {
  test.setTimeout(180_000)
  t = await prepararListado(`${info.project.name}-caja`)
  // Más leads de la dueña que una página: la lista se desborda y hay «Siguiente». `crearLead` les pone el prefijo que limpia el alta.
  for (let i = 1; i <= LEADS_DE_SOBRA; i++) {
    await crearLead({
      nombre: `Caja ${info.project.name} ${String(i).padStart(2, '0')}`,
      telefono: `${t.codigo}${telefonoAlAzar()}`,
      deQuien: t.personas.duena,
    })
  }
})

test.afterAll(async () => {
  await limpiarListado(t)
})

const area = (page: Page): Locator => aLaVista(page.locator('[data-area-de-la-lista]'))
const paginas = (page: Page): Locator => page.getByRole('navigation', { name: 'Páginas' })
const botonDeFiltros = (page: Page): Locator =>
  aLaVista(page.getByRole('button', { name: /^Filtros/ }))
const buscador = (page: Page): Locator => aLaVista(page.getByRole('searchbox').first())

// Que la lista llegó y se hidrató: la caja tiene filas y el botón de filtros responde.
async function listaLista(page: Page): Promise<void> {
  await expect(area(page)).toBeVisible()
  await expect(botonDeFiltros(page)).toBeEnabled()
}

// En escritorio: la ventana quieta, la caja con su desplazamiento, el pie a la vista y el botón de filtros a la izquierda del buscador, sin texto.
async function afirmarLaCaja(page: Page, conPaginas: boolean): Promise<void> {
  await expect.poll(() => desplazamientoDeLaVentana(page)).toBeLessThanOrEqual(1)
  expect((await medidaDe(area(page))).overflowY).toBe('auto')
  if (conPaginas) {
    await expect(paginas(page)).toBeInViewport()
  }
  const deLosFiltros = await botonDeFiltros(page).boundingBox()
  const deBuscador = await buscador(page).boundingBox()
  expect(deLosFiltros?.x ?? 0).toBeLessThan(deBuscador?.x ?? 0)
  expect((await botonDeFiltros(page).innerText()).replace(/\d/g, '').trim()).toBe('')
}

test('E2E en escritorio la página de leads, vehículos y cotizaciones no se desplaza: la lista lo hace en su caja', async ({
  page,
}, info) => {
  await entrar(page, t.personas.duena)
  if (esMovil(page)) {
    // En el celular la página se desplaza como siempre: nada se desplaza por dentro.
    await page.goto('/leads')
    await listaLista(page)
    expect((await medidaDe(area(page))).overflowY).toBe('visible')
    expect(await desplazamientoDeLaVentana(page)).toBeGreaterThan(0)
    return
  }
  for (const tamano of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(tamano)
    await page.goto('/leads?por=25')
    await listaLista(page)
    await afirmarLaCaja(page, true)
    await capturar(page, info, `leads-${String(tamano.width)}`)
    for (const ruta of ['/vehiculos', '/cotizaciones']) {
      await page.goto(ruta)
      await listaLista(page)
      await afirmarLaCaja(page, false)
    }
  }
})

test('E2E en una ventana baja la caja se desplaza con la cabecera pegada, y al volver de la ficha recupera su posición', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  if (esMovil(page)) {
    // Con el texto al 200 % la página vuelve a desplazarse (el listado mide menos de 40 rem).
    await textoGrandeAlCargar(page)
    await page.goto('/leads')
    await listaLista(page)
    expect(await desplazamientoDeLaVentana(page)).toBeGreaterThan(0)
    return
  }
  await page.setViewportSize({ width: 1280, height: 640 })
  await page.goto('/leads')
  await listaLista(page)
  const caja = area(page)
  await expect.poll(async () => (await medidaDe(caja)).sobra).toBeGreaterThan(100)
  await caja.evaluate((e) => {
    e.scrollTop = 160
  })
  await expect.poll(async () => (await medidaDe(caja)).arriba).toBe(160)
  expect(await desplazamientoDeLaVentana(page)).toBeLessThanOrEqual(1)
  // La cabecera de la tabla queda pegada arriba de la caja.
  const arribaDeLaCaja = (await caja.boundingBox())?.y ?? 0
  const cabecera = caja.locator('thead th').first()
  expect(Math.abs(((await cabecera.boundingBox())?.y ?? 0) - arribaDeLaCaja)).toBeLessThanOrEqual(1)
  // A la ficha de una fila a la vista y atrás: la caja vuelve a donde estaba.
  const enlace = aLaVista(caja.locator('tbody a[href^="/leads/"]'))
    .filter({ hasText: 'E2E Caja' })
    .nth(5)
  await enlace.click()
  await expect(page).toHaveURL(/\/leads\/[0-9a-f-]{36}/)
  await page.goBack()
  await listaLista(page)
  await expect.poll(async () => (await medidaDe(area(page))).arriba).toBe(160)
})

test('E2E con el texto al 200 % en escritorio la página de leads vuelve a desplazarse', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  await textoGrandeAlCargar(page)
  if (!esMovil(page)) {
    await page.setViewportSize({ width: 1280, height: 800 })
  }
  await page.goto('/leads')
  await listaLista(page)
  expect((await medidaDe(area(page))).overflowY).toBe('visible')
  expect(await desplazamientoDeLaVentana(page)).toBeGreaterThan(0)
})

test('E2E las demás listas con filtros tampoco desplazan la página en escritorio', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  if (esMovil(page)) {
    await page.goto('/repuestos')
    await expect(area(page)).toBeVisible()
    expect((await medidaDe(area(page))).overflowY).toBe('visible')
    return
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const ruta of [
    '/repuestos',
    '/repuestos?vista=cadena',
    '/logistica/aduana',
    '/logistica/embarques',
    '/logistica/gastos',
    '/logistica/fase/sin_fase',
  ]) {
    await page.goto(ruta)
    await expect(area(page)).toBeVisible()
    await expect
      .poll(() => desplazamientoDeLaVentana(page), { message: ruta })
      .toBeLessThanOrEqual(1)
  }
})
