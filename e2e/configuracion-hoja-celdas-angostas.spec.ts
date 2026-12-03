// @sin-celular-archivo: el editor de la hoja es de Configuración y pide al menos 1.024 px; lo que apila en el celular va en cotizar-hoja-rejilla-libre.
import { expect, test, type Page, type TestInfo } from './soporte/prueba'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { CONTRASENA, entrar } from './soporte/alta'
import { arrastrarEnElLienzo } from './soporte/arrastre-del-lienzo'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import {
  guardarDesdeLaBarraDeAbajo,
  leerElBorradorDelDiseno,
  publicarElBorradorDelDiseno,
} from './soporte/diseno-editor'
import { publicarLaHojaConTiposDeCambio } from './soporte/hoja-con-tipos-de-cambio'
import { capturar } from './soporte/recorrido'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// Una celda de tipo de cambio de una sola columna en el editor (docs/UX.md › «Cotización: hoja (estados propios)»; docs/GLOSARIO.md › «Rejilla de la hoja»), sin
// `?vista=` y con el inspector abierto, en una laptop de 1.280 px y en una de 1.440: lo que dice el inspector es lo que se dibuja, y con el drawer a la vista se
// sigue pudiendo ensanchar, arrastrar, sumar y pasar de sección. Ninguna prueba mide cajas: el ancho dibujado es el `grid-column-end` que resuelve el navegador.
// Con anchos de 3 a 6 y en la vista «Grande», en `configuracion-hoja-rejilla-libre.spec.ts`.

let duena = ''

test.beforeAll(async ({}, info) => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-angostas-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Ana Angosta' })
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const lienzo = (page: Page) => page.locator('[data-lienzo-de-la-hoja]')
const inspector = (page: Page) => page.locator('aside[data-inspector-de-la-hoja]')
const boton = (page: Page, pieza: string) => page.locator(`[data-elegir="${pieza}"]`)
const lugar = (page: Page, pieza: string) => lienzo(page).locator(`[data-pieza="${pieza}"]`)
const campo = (page: Page, etiqueta: string) =>
  inspector(page).getByLabel(etiqueta, { exact: true })
const itemsDe = (origenId: string, seccion: string) =>
  leerElBorradorDelDiseno(origenId)?.diseno.secciones.find((s) => s.id === seccion)?.items ?? []

// Un origen propio con la hoja angosta publicada, en el editor, sin `?vista=` y con «TC oficial» en el inspector.
async function abrirConLaAngosta(page: Page, info: TestInfo, resto: string): Promise<string> {
  const origen = await crearOrigenDeCotizar(info.project.name, resto, false)
  publicarLaHojaConTiposDeCambio(origen.id, 'angosta')
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja', 'pieza=tc_oficial')
  await enLaPestana(page, 'Hoja')
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'tc_oficial')
  return origen.id
}

async function seDibujaA(page: Page, pieza: string, columnas: number) {
  await expect(lugar(page, pieza)).toHaveCSS('grid-column-end', `span ${String(columnas)}`)
}

async function enLaHojaDeCotizar(page: Page, origenId: string, columnas: number) {
  await page.goto(`/cotizaciones/nuevo?origen=${origenId}`)
  const celda = page.locator('[data-secciones] [data-nodo="tc_oficial"]')
  await expect(celda).toHaveCSS('grid-column-end', `span ${String(columnas)}`)
  await expect(celda).toHaveCSS('grid-column-start', '1')
}

const LAPTOPS = [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
]

for (const pantalla of LAPTOPS) {
  const ancho = String(pantalla.width)
  test.describe(`lo dibujado con el inspector abierto en una ventana de ${ancho} px`, () => {
    test.use({ viewport: pantalla })

    test('A1: el inspector dice el lugar que la celda ocupa, y la hoja de cotizar la dibuja igual', async ({
      page,
    }, info) => {
      const origenId = await abrirConLaAngosta(page, info, `a1${ancho}`)
      for (const [etiqueta, valor] of [
        ['Columna', '1'],
        ['Fila', '1'],
        ['Ancho', '1'],
        ['Alto', '1'],
      ] as const) {
        await expect(campo(page, etiqueta)).toHaveValue(valor)
      }
      await capturar(page, info, `lienzo-ancho-1-${ancho}`)
      await seDibujaA(page, 'tc_oficial', 1)
      await expect(lugar(page, 'tc_oficial')).toHaveCSS('grid-column-start', '1')
      // Su vecina de 4 columnas, en la suya: la celda angosta no apila a nadie.
      await seDibujaA(page, 'paralelo', 4)
      await expect(lugar(page, 'paralelo')).toHaveCSS('grid-column-start', '5')
      await enLaHojaDeCotizar(page, origenId, 1)
      await capturar(page, info, `hoja-ancho-1-${ancho}`)
    })

    test('A2: el ancho cambia lo dibujado desde el inspector, con Alt+Shift+→ y por el borde, y se conserva al guardar y publicar', async ({
      page,
    }, info) => {
      const origenId = await abrirConLaAngosta(page, info, `a2${ancho}`)
      await campo(page, 'Ancho').selectOption('2')
      await seDibujaA(page, 'tc_oficial', 2)
      await capturar(page, info, `lienzo-ancho-2-${ancho}`)
      await boton(page, 'tc_oficial').focus()
      await page.keyboard.press('Alt+Shift+ArrowRight')
      await expect(campo(page, 'Ancho')).toHaveValue('3')
      await seDibujaA(page, 'tc_oficial', 3)
      // Hasta «TC paralelo», que empieza en la columna 5: no más de 4.
      await page
        .locator('[data-borde-del-tamano="derecho"]')
        .dragTo(boton(page, 'paralelo'), { steps: 10, force: true })
      await expect(campo(page, 'Ancho')).toHaveValue('4')
      await seDibujaA(page, 'tc_oficial', 4)
      await campo(page, 'Ancho').selectOption('2')
      await guardarDesdeLaBarraDeAbajo(page)
      await expect(page.locator('[data-guardado] [role="status"]')).toHaveText(
        'Se guardó el borrador.',
      )
      await page.reload()
      await expect(campo(page, 'Ancho')).toHaveValue('2')
      await seDibujaA(page, 'tc_oficial', 2)
      expect(itemsDe(origenId, 'cambio').find((i) => i.nodo === 'tc_oficial')?.ancho).toBe(2)
      publicarElBorradorDelDiseno(origenId)
      await enLaHojaDeCotizar(page, origenId, 2)
      await capturar(page, info, `hoja-ancho-2-${ancho}`)
    })
  })

  test.describe(`acomodar con el inspector abierto en una ventana de ${ancho} px`, () => {
    test.use({ viewport: pantalla })

    test('A3: la vista sigue siendo la de la ventana: se arrastra, el borde responde y el «+» abre', async ({
      page,
    }, info) => {
      await abrirConLaAngosta(page, info, `a3${ancho}`)
      await expect(lienzo(page)).toHaveAttribute('data-vista', '1280')
      const cambio = lienzo(page).locator('section[data-seccion="cambio"]')
      await arrastrarEnElLienzo(
        page,
        'dolar_unificado',
        cambio.locator('[data-hueco-para-sumar]'),
        { marca: 'libre' },
      )
      await expect(lugar(page, 'dolar_unificado')).toHaveCSS('grid-row-start', '2')
      await boton(page, 'paralelo').click()
      await expect(inspector(page)).toHaveAttribute('data-pieza', 'paralelo')
      await page
        .locator('[data-borde-del-tamano="derecho"]')
        .dragTo(lienzo(page).locator('[data-elegir="seccion-cambio"]'), { steps: 10, force: true })
      await expect(campo(page, 'Ancho')).not.toHaveValue('4')
      await cambio.getByRole('button', { name: 'Sumar una pieza aquí' }).click()
      await expect(page.getByText('Sumar una pieza', { exact: true })).toBeVisible()
    })

    test('A4: el «+» de «Cambio» ofrece la celda que falta y la suma en un lugar libre sin mover a nadie', async ({
      page,
    }, info) => {
      const origenId = await abrirConLaAngosta(page, info, `a4${ancho}`)
      await boton(page, 'dolar_unificado').click()
      await page
        .getByRole('button', { name: 'Más acciones de «Dólar unificado»', exact: true })
        .click()
      await page.getByRole('menuitem', { name: 'Quitar', exact: true }).click()
      await expect(boton(page, 'dolar_unificado')).toHaveCount(0)
      const cambio = lienzo(page).locator('section[data-seccion="cambio"]')
      await cambio.getByRole('button', { name: 'Sumar una pieza aquí' }).click()
      await page.getByRole('button', { name: 'Celda de una fila', exact: true }).click()
      await page.getByRole('button', { name: 'Dólar unificado', exact: true }).click()
      await expect(inspector(page)).toHaveAttribute('data-pieza', 'dolar_unificado')
      await seDibujaA(page, 'dolar_unificado', 6)
      await guardarDesdeLaBarraDeAbajo(page)
      await expect(page.locator('[data-guardado] [role="status"]')).toHaveText(
        'Se guardó el borrador.',
      )
      expect(itemsDe(origenId, 'cambio').map((i) => [i.nodo, i.posicion, i.ancho])).toEqual([
        ['tc_oficial', { columna: 1, fila: 1 }, 1],
        ['paralelo', { columna: 5, fila: 1 }, 4],
        ['dolar_unificado', { columna: 1, fila: 2 }, 6],
      ])
    })

    test('A5: «Mover a la sección siguiente» conserva el ancho guardado y el dibujado', async ({
      page,
    }, info) => {
      await abrirConLaAngosta(page, info, `a5${ancho}`)
      await page.getByRole('button', { name: 'Más acciones de «TC oficial»', exact: true }).click()
      await page.getByRole('menuitem', { name: 'Mover a la sección siguiente' }).click()
      const enBase = lienzo(page).locator('[data-seccion="base"] [data-pieza="tc_oficial"]')
      await expect(enBase).toBeVisible()
      await expect(campo(page, 'Ancho')).toHaveValue('1')
      await expect(campo(page, 'Columna')).toHaveValue('7')
      await seDibujaA(page, 'tc_oficial', 1)
      await expect(enBase).toHaveCSS('grid-column-start', '7')
    })
  })
}

test.describe('en una ventana de 1.050 px', () => {
  test.use({ viewport: { width: 1050, height: 800 } })

  test('A6: sin elegir vista abre en «Laptop» y cada celda va en su lugar', async ({
    page,
  }, info) => {
    await abrirConLaAngosta(page, info, 'a61050')
    await expect(lienzo(page)).toHaveAttribute('data-vista', '1280')
    await seDibujaA(page, 'tc_oficial', 1)
    await seDibujaA(page, 'paralelo', 4)
    await capturar(page, info, 'lienzo-1050')
  })
})
