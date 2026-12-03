// @sin-celular-archivo: el editor de la hoja es de Configuración y pide al menos 1.024 px; en el celular sólo se lee y no hay nada que acomodar.
import { expect, test, type Page, type TestInfo } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import { publicarLaHojaConTiposDeCambio } from './soporte/hoja-con-tipos-de-cambio'
import { arrastrarDesdeElCentro, cancelarElArrastre, marcaEn } from './soporte/hoja-en-laptop'
import { capturar } from './soporte/recorrido'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// La vista «Laptop» del editor de la hoja con dos cosas que `configuracion-hoja-celdas-angostas.spec.ts` no tiene: la letra del navegador en «Grande» (20 px en vez
// de 16) y el arrastre desde el centro de la pieza elegida (docs/LECCIONES.md › «cotizaciones»). L1 a L4 son rojos esperados: quien arregle la causa quita su
// `test.fail()`, que va justo antes de la única aserción que cae (lo de antes tiene que pasar). C1 dice que la hoja sembrada es buena.

// Por qué caen. El lienzo mide 1.280 px fijos y la hoja deja de apilar en 64 rem: con la letra a 20 px, 64 rem son 1.280 px y al lienzo le quedan 1.240.
const LETRA_GRANDE =
  'con la letra del navegador a 20 px, 64 rem no entran en los 1.280 px fijos del lienzo y la hoja se apila'
// El «⋯», el «+» y los bordes de la pieza elegida van a tamaño real sobre una pieza achicada.
const CENTRO_TAPADO =
  'los mandos de la celda elegida le tapan el centro: el arrastre no empieza en la pieza'

let duena = ''

test.beforeAll(async ({}, info) => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-laptop-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Ana Laptop' })
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const lienzo = (page: Page) => page.locator('[data-lienzo-de-la-hoja]')
const inspector = (page: Page) => page.locator('aside[data-inspector-de-la-hoja]')
const lugar = (page: Page, pieza: string) => lienzo(page).locator(`[data-pieza="${pieza}"]`)

// Lo que dice la marca de soltar de «Tipos de cambio» con la pieza tomada por su centro: «libre» es que ahí cabe.
async function alArrastrarQuedaLibre(page: Page, pieza: string) {
  await arrastrarDesdeElCentro(page, pieza, 'cambio')
  await expect(marcaEn(page, 'cambio')).toHaveAttribute('data-marca-de-soltar', 'libre')
}

// Un origen propio con «Tipos de cambio» (TC oficial, de 1 columna; TC paralelo y Dólar unificado, de 4) sobre «Compra», en el editor.
async function abrirLaHoja(page: Page, info: TestInfo, resto: string, consulta: string) {
  const origen = await crearOrigenDeCotizar(info.project.name, resto, false)
  publicarLaHojaConTiposDeCambio(origen.id, 'laptop-doce')
  await entrar(page, duena, { fresco: true })
  const abrir = async (otra: string) => {
    await abrirLaFormula(page, origen.id, 'hoja', otra)
    await expect(lugar(page, 'tc_oficial')).toBeVisible()
  }
  await abrir(consulta)
  return abrir
}

test.describe('con la letra del navegador en «Grande» (20 px) en una ventana de 1.280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test.beforeEach(async ({ page }) => {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 20 } })
  })

  async function enLaptopConLetraGrande(page: Page) {
    await expect(page.locator('html')).toHaveCSS('font-size', '20px')
    await expect(lienzo(page)).toHaveAttribute('data-vista', '1280')
  }

  test('L1: con «Laptop» elegida, cambiar el ancho en el inspector cambia lo dibujado', async ({
    page,
  }, info) => {
    await abrirLaHoja(page, info, 'l1', 'pieza=tc_oficial&vista=1920')
    await page.getByLabel('Vista', { exact: true }).selectOption({ label: 'Laptop' })
    await enLaptopConLetraGrande(page)
    const ancho = inspector(page).getByLabel('Ancho', { exact: true })
    await ancho.selectOption('2')
    await expect(ancho).toHaveValue('2')
    await capturar(page, info, 'ancho-2')
    test.fail(true, LETRA_GRANDE)
    await expect(lugar(page, 'tc_oficial')).toHaveCSS('grid-column-end', 'span 2')
  })

  test('L2: sin elegir vista, cada celda va en su fila y no se apila', async ({ page }, info) => {
    await abrirLaHoja(page, info, 'l2', 'pieza=tc_oficial')
    await enLaptopConLetraGrande(page)
    await capturar(page, info, 'sin-elegir')
    test.fail(true, LETRA_GRANDE)
    await expect(lugar(page, 'tc_oficial')).toHaveCSS('grid-row-start', '1')
  })

  test('L3: una celda sin elegir se arrastra a un lugar libre', async ({ page }, info) => {
    await abrirLaHoja(page, info, 'l3', '')
    await enLaptopConLetraGrande(page)
    await arrastrarDesdeElCentro(page, 'tc_oficial', 'cambio')
    await expect(marcaEn(page, 'cambio')).toBeVisible()
    await capturar(page, info, 'arrastrar')
    test.fail(true, LETRA_GRANDE)
    await expect(marcaEn(page, 'cambio')).toHaveAttribute('data-marca-de-soltar', 'libre')
  })

  test('C1 (control): la misma hoja en «Grande» va en su lugar, se arrastra y su ancho cambia', async ({
    page,
  }, info) => {
    const abrir = await abrirLaHoja(page, info, 'c1', 'vista=1920')
    await expect(page.locator('html')).toHaveCSS('font-size', '20px')
    await expect(lugar(page, 'tc_oficial')).toHaveCSS('grid-row-start', '1')
    await alArrastrarQuedaLibre(page, 'tc_oficial')
    await cancelarElArrastre(page)
    await abrir('vista=1920&pieza=tc_oficial')
    await inspector(page).getByLabel('Ancho', { exact: true }).selectOption('2')
    await expect(lugar(page, 'tc_oficial')).toHaveCSS('grid-column-end', 'span 2')
  })
})

test.describe('con la letra de siempre, en una laptop de 1.366 px con el navegador al 125 %', () => {
  // El zoom del navegador también achica la ventana CSS: 1366×768 al 125 % son 1092×614.
  test.use({ viewport: { width: 1092, height: 614 }, deviceScaleFactor: 1.25 })

  test('L4: una celda elegida se arrastra desde su centro, como sin elegir', async ({
    page,
  }, info) => {
    const abrir = await abrirLaHoja(page, info, 'l4', '')
    await expect(lienzo(page)).toHaveAttribute('data-vista', '1280')
    await alArrastrarQuedaLibre(page, 'tc_oficial')
    await cancelarElArrastre(page)
    await abrir('pieza=tc_oficial')
    await expect(inspector(page)).toHaveAttribute('data-pieza', 'tc_oficial')
    await capturar(page, info, 'elegida')
    await arrastrarDesdeElCentro(page, 'tc_oficial', 'cambio')
    test.fail(true, CENTRO_TAPADO)
    await expect(marcaEn(page, 'cambio')).toHaveAttribute('data-marca-de-soltar', 'libre')
  })
})
