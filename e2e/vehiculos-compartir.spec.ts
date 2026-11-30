import type { Page } from '@playwright/test'
import { entrar } from './soporte/alta'
import {
  limpiarFinal,
  prepararFinal,
  sembrarParaMarcar,
  type TerrenoDeLaFinal,
} from './soporte/cotizaciones-final'
import { borrarFotosDe } from './soporte/fotos'
import { menuDeVehiculo } from './soporte/inventario'
import { crearVehiculoEn } from './soporte/listado-de-cotizaciones'
import { expect, test } from './soporte/prueba'
import { capturar } from './soporte/recorrido'
import { sql } from './soporte/sql'
import { alInventario, filaDe, sembrarFotos } from './soporte/vehiculos-lista'

// «Compartir…» en el «⋯» de cada vehículo (T693): abre el mismo modal que «Costo estimado». Con una cotización que la persona ve, abre con la aprobada (o la más
// reciente) en su imagen; sin ninguna, abre en «Fotos del vehículo» con el texto base sin las líneas de la cotización y el PDF apagado («Sin cotización»).
// Las fotos se recorren con ← → y una sola elegida se comparte sola. Capturas: `E2E_CAPTURAS=e2e-capturas/t693`.
test.describe.configure({ mode: 'serial' })

const CON = 'Compartir con cotización'
const SIN = 'Compartir sin cotización'
const SIN_FOTOS = 'Compartir sin fotos'

let t: TerrenoDeLaFinal
const ids = { con: '', sin: '', vacio: '' }

const panel = (page: Page, nombre: string) => page.getByRole('dialog', { name: nombre })
const vista = (page: Page, nombre: string) =>
  page.getByRole('group', { name: 'Vista' }).getByRole('button', { name: nombre })

test.beforeAll(async ({}, info) => {
  info.setTimeout(180_000)
  t = await prepararFinal(info.project.name)
  const con = await sembrarParaMarcar(t, CON, { cuantas: 2 })
  ids.con = con.vehiculoId ?? ''
  // La aprobada la deja la base como la más antigua; lo sembrado va sin triggers.
  sql('select public._cotizaciones_aprobadas_rellenar();')
  ids.sin = crearVehiculoEn(t.origen.id, `${SIN} ${t.proyecto}`)
  ids.vacio = crearVehiculoEn(t.origen.id, `${SIN_FOTOS} ${t.proyecto}`)
  await sembrarFotos(ids.con, 2)
  await sembrarFotos(ids.sin, 3)
})

test.afterAll(async () => {
  await borrarFotosDe(Object.values(ids).filter((id) => id !== ''))
  await limpiarFinal()
})

const tituloDe = (nombre: string) => `${nombre} ${t.proyecto}`

async function abrirElCompartir(page: Page, nombre: string) {
  const boton = menuDeVehiculo(page, tituloDe(nombre))
  await expect(async () => {
    if (!(await page.getByRole('menu').isVisible())) await boton.click()
    await expect(page.getByRole('menuitem', { name: 'Compartir…' })).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.getByRole('menuitem', { name: 'Compartir…' }).click()
}

test('E2E la fila y la tarjeta ofrecen «Compartir…»; con una aprobada abre en su imagen', async ({
  page,
}, info) => {
  info.setTimeout(120_000)
  await entrar(page, t.duena)
  await alInventario(page, t.origen.id)
  await expect(filaDe(page, tituloDe(CON))).toBeVisible()
  await abrirElCompartir(page, CON)
  await expect(page).toHaveURL(/[?&]panel=compartir-vehiculo/)
  await expect(page).toHaveURL(new RegExp(`para=${ids.con}`))
  const dialogo = panel(page, 'Compartir cotización')
  await expect(dialogo).toBeVisible()
  await expect(vista(page, 'Ver la imagen')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialogo.locator('img[data-compartir-imagen]')).toHaveAttribute('src', /^blob:/, {
    timeout: 30_000,
  })
  await expect(
    dialogo.getByRole('button', { name: 'Imagen: Tarjeta de la cotización' }),
  ).toBeVisible()
  await capturar(page, info, 'compartir-con-cotizacion')
  // «Fotos (2)» de la línea del vehículo lleva a sus fotos sin abrir el visor.
  await dialogo.getByRole('button', { name: 'Fotos (2)' }).click()
  await expect(dialogo.getByRole('group', { name: /^Fotos de / })).toBeVisible()
  await expect(page).not.toHaveURL(/visor=/)
  await page.keyboard.press('Escape')
  await expect(dialogo).toBeHidden()

  // La tarjeta: el mismo «Compartir…».
  await alInventario(page, t.origen.id, '&vista=tarjetas')
  await abrirElCompartir(page, CON)
  await expect(panel(page, 'Compartir cotización')).toBeVisible()
})

test('E2E sin cotización abre en las fotos: las recorre con →, comparte una sola, el texto no lleva precio y el PDF está apagado', async ({
  page,
  context,
  isMobile,
}, info) => {
  info.setTimeout(120_000)
  await page.addInitScript(() => {
    const llamadas: { texto?: string; archivos: number }[] = []
    Object.assign(window, { __compartidos: llamadas })
    navigator.canShare = (datos) => (datos?.files?.length ?? 0) > 0
    navigator.share = (datos) => {
      llamadas.push({ texto: datos?.text, archivos: datos?.files?.length ?? 0 })
      return Promise.resolve()
    }
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await entrar(page, t.duena)
  await alInventario(page, t.origen.id)
  await abrirElCompartir(page, SIN)
  const dialogo = panel(page, 'Compartir vehículo')
  await expect(dialogo).toBeVisible()
  await expect(vista(page, 'Ver la imagen')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialogo.getByText('1 de 3')).toBeVisible({ timeout: 30_000 })
  await capturar(page, info, 'compartir-sin-cotizacion-fotos')

  await dialogo.getByRole('button', { name: 'Foto siguiente' }).click()
  await expect(dialogo.getByText('2 de 3')).toBeVisible()
  await dialogo.getByRole('button', { name: 'Elegir esta foto' }).click()
  await expect(dialogo.getByRole('button', { name: 'Foto elegida' })).toBeVisible()

  // El texto: el del origen, sin las líneas de la cotización.
  await vista(page, 'Ver el texto').click()
  const texto = dialogo.locator('textarea')
  await expect(texto).toHaveValue(new RegExp(`^${tituloDe(SIN)}`))
  const valor = await texto.inputValue()
  expect(valor).not.toMatch(/Total/i)
  expect(valor).not.toMatch(/USD|US\$|Bs/)
  await capturar(page, info, 'compartir-sin-cotizacion-texto')

  // El PDF, apagado con su motivo.
  await expect(vista(page, 'Ver el PDF: Sin cotización')).toHaveAttribute('aria-disabled', 'true')

  // Una sola foto elegida se comparte sola.
  await vista(page, 'Ver la imagen').click()
  if (isMobile) {
    await dialogo.getByRole('button', { name: 'Compartir', exact: true }).click()
    await page.getByRole('menuitem', { name: /^Compartir con…/ }).click()
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __compartidos: { texto?: string; archivos: number }[] })
              .__compartidos,
        ),
      )
      .toEqual([{ texto: valor, archivos: 1 }])
  } else {
    // Con una sola foto elegida «Copiar imagen» está disponible (con varias, sólo el collage).
    await dialogo.getByRole('button', { name: 'Compartir', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: 'Copiar imagen' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
      { timeout: 30_000 },
    )
  }
})

test('E2E un vehículo sin fotos ni cotización lo dice y no ofrece nada que compartir', async ({
  page,
}, info) => {
  info.setTimeout(120_000)
  await entrar(page, t.duena)
  await alInventario(page, t.origen.id)
  await abrirElCompartir(page, SIN_FOTOS)
  const dialogo = panel(page, 'Compartir vehículo')
  await expect(dialogo.getByText('Este vehículo no tiene fotos')).toBeVisible({ timeout: 30_000 })
  await capturar(page, info, 'compartir-sin-fotos')
})

test('E2E la ficha tiene el mismo «Compartir…» en su «⋯»', async ({ page }) => {
  await entrar(page, t.duena)
  await page.goto(`/vehiculos/${ids.sin}`)
  await page.getByRole('button', { name: `Más acciones de ${tituloDe(SIN)}` }).click()
  await page.getByRole('menuitem', { name: 'Compartir…' }).click()
  await expect(panel(page, 'Compartir vehículo')).toBeVisible()
  await expect(page).toHaveURL(/[?&]panel=compartir-vehiculo/)
})
