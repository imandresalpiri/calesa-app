import { entrar } from './soporte/alta'
import { esperarDosCuadros } from './soporte/barra-de-filtros'
import {
  limpiarFinal,
  prepararFinal,
  sembrarParaMarcar,
  type TerrenoDeLaFinal,
} from './soporte/cotizaciones-final'
import { esMovil } from './soporte/inventario'
import { expect, test, type Page } from './soporte/prueba'

// Lo que se cerró en `/cotizaciones` queda cerrado: con el resumen (`?cotizacion=`), el visor de la imagen de la tarjeta (`?visor=`) o «Compartir»
// (`?panel=compartir&para=`) abiertos y luego cerrados, ir a otra sección por el menú y volver a «Cotizaciones» por el menú abre la lista limpia (`docs/LECCIONES.md` › «Interfaz»: un panel abierto vive sólo en la URL).
test.describe.configure({ mode: 'serial' })

let t: TerrenoDeLaFinal
let id = ''

test.beforeAll(async ({}, info) => {
  t = await prepararFinal(info.project.name)
  id = (await sembrarParaMarcar(t, 'Volver sin panel', { sinVehiculo: true })).ids[0] ?? ''
})

test.afterAll(async () => {
  await limpiarFinal()
})

const tarjetaDe = (page: Page) =>
  page.locator('article').filter({ has: page.locator(`[data-imagen-de-la-tarjeta="${id}"]`) })

async function abrirLaLista(page: Page): Promise<void> {
  // Como la persona: a la lista por el menú (navegación de cliente), no con una carga completa.
  await entrar(page, t.duena, { fresco: true })
  await irPorElMenu(page, 'Cotizaciones')
  await expect(page).toHaveURL(/\/cotizaciones(\?|$)/)
  await expect(tarjetaDe(page)).toBeVisible()
}

async function irPorElMenu(page: Page, nombre: 'Leads' | 'Cotizaciones'): Promise<void> {
  if (esMovil(page)) {
    await page.getByRole('button', { name: 'Abrir el menú' }).click()
  }
  await page.getByRole('link', { name: nombre, exact: true }).filter({ visible: true }).click()
}

// Va a Leads y vuelve a Cotizaciones por el menú: nada abierto y la URL sin lo que se abrió.
async function irYVolver(page: Page): Promise<void> {
  await irPorElMenu(page, 'Leads')
  await expect(page).toHaveURL(/\/leads(\?|$)/)
  await irPorElMenu(page, 'Cotizaciones')
  await expect(page).toHaveURL(/\/cotizaciones(\?|$)/)
  // La pantalla de antes vuelve escondida y conservada (`<Activity>`): sus efectos corren al mostrarse. Se espera a verla y a que se asienten (dos cuadros) antes de mirar.
  await expect(tarjetaDe(page)).toBeVisible()
  await page.waitForLoadState('networkidle')
  await esperarDosCuadros(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const buscar = new URL(page.url()).searchParams
  for (const clave of ['panel', 'visor', 'foto', 'cotizacion', 'para']) {
    expect(buscar.has(clave), `la URL no debe llevar «${clave}»: ${page.url()}`).toBe(false)
  }
}

test('E2E el resumen cerrado no se reabre al volver a Cotizaciones por el menú', async ({
  page,
}) => {
  await abrirLaLista(page)
  await tarjetaDe(page).locator('[data-autor-de-la-cotizacion]').click()
  await expect(page).toHaveURL(new RegExp(`cotizacion=${id}`))
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => new URL(page.url()).searchParams.has('cotizacion')).toBe(false)
  await irYVolver(page)
})

test('E2E el visor de la imagen de la tarjeta cerrado no se reabre al volver por el menú', async ({
  page,
}) => {
  await abrirLaLista(page)
  const visor = page.getByRole('dialog', { name: /^Imagen de la tarjeta de la cotización/ })
  // La imagen abre su visor recién al hidratar: se insiste hasta que abre, sin volver a pulsar con el visor ya pedido.
  await expect(async () => {
    if (!page.url().includes(`visor=imagen-de-la-lista-${id}`))
      await tarjetaDe(page)
        .locator('[data-imagen-de-la-tarjeta]')
        .click({ position: { x: 10, y: 10 } })
    await expect(visor).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.keyboard.press('Escape')
  await expect(visor).toBeHidden()
  await expect.poll(() => new URL(page.url()).searchParams.has('visor')).toBe(false)
  await irYVolver(page)
})

test('E2E «Compartir» cerrado no se reabre al volver por el menú', async ({ page }) => {
  await abrirLaLista(page)
  await tarjetaDe(page).getByRole('button', { name: 'Compartir', exact: true }).click()
  await expect.poll(() => new URL(page.url()).searchParams.get('panel')).toBe('compartir')
  const panel = page.getByRole('dialog', { name: 'Compartir cotización' })
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect.poll(() => new URL(page.url()).searchParams.has('panel')).toBe(false)
  await irYVolver(page)
})
