import { expect, test } from './soporte/prueba'
import { entrar, menuDeVehiculo } from './soporte/inventario'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import {
  TITULO,
  alInventario,
  limpiarLista,
  prepararLista,
  type TerrenoDeLaLista,
} from './soporte/vehiculos-lista'

// «Editar» del vehículo: el mismo modal de tarjetas que el alta, con lo guardado y «Guardar cambios». Capturas:
// `E2E_CAPTURAS=e2e-capturas/t835`.
let t: TerrenoDeLaLista

test.beforeAll(async ({}, info) => {
  t = await prepararLista(`${info.project.name}_veditar`, [])
})

test.afterAll(async () => {
  await limpiarLista(t.id)
})

test('«Editar» abre el modal de tarjetas del alta con lo guardado; Enter y Ctrl/Cmd+S guardan y cierran', async ({
  page,
}, info) => {
  const kilometraje = () =>
    sql(`select kilometraje from public.vehiculos where id = ${literal(t.id)}::uuid`).trim()
  const modal = page.getByRole('dialog', { name: new RegExp(`^Editar .+ · ${TITULO}$`) })
  const abrirElModal = async () => {
    await expect(async () => {
      await menuDeVehiculo(page, TITULO).click({ timeout: 1_000 })
      await page.getByRole('menuitem', { name: 'Editar', exact: true }).click({ timeout: 1_000 })
      await expect(modal).toBeVisible({ timeout: 1_000 })
    }).toPass()
    await expect(modal.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled()
  }
  await entrar(page, t.terreno.duena)
  await alInventario(page, t.terreno.corea.id)
  await abrirElModal()
  await expect(page).toHaveURL(new RegExp(`editar=${t.id}`))
  // Las tarjetas del alta, lo guardado y el foco en el primer campo del acomodo; nada de «Traer de la subasta».
  for (const tarjeta of ['principales', 'precio']) {
    await expect(modal.locator(`[data-tarjeta-del-alta="${tarjeta}"]`)).toBeVisible()
  }
  await expect(modal.getByLabel('Título (obligatorio)')).toHaveValue(TITULO)
  await expect(modal.getByLabel('Título (obligatorio)')).toBeFocused()
  await expect(modal.getByText('Traer de la subasta')).toHaveCount(0)
  await capturar(page, info, 'editar-vehiculo-modal')

  await modal.getByLabel('Kilometraje').fill('12345')
  await modal.getByLabel('Kilometraje').press('Enter')
  await expect(page.getByText('Cambios guardados')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(kilometraje).toBe('12345')

  await abrirElModal()
  await expect(modal.getByLabel('Kilometraje')).toHaveValue(/12\.?345/)
  await modal.getByLabel('Kilometraje').fill('23456')
  await page.keyboard.press('Control+s')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(kilometraje).toBe('23456')
})
