import { expect, test } from './soporte/prueba'
import {
  entrar,
  esMovil,
  limpiarInventario,
  prepararInventario,
  type Terreno,
} from './soporte/inventario'
import { capturar } from './soporte/recorrido'
import { cargarVehiculos } from './soporte/vehiculos'
import { laTablaVaEnCebra } from './soporte/cebra'

// Toda tabla alterna el fondo de sus filas (T697): el inventario de vehículos, en tema claro y oscuro. La de leads, en `leads-tabla-ancha.spec.ts`.
test.describe.configure({ mode: 'serial' })

let terreno: Terreno
const MARCA = 'Cebra'

test.beforeAll(async ({}, info) => {
  terreno = await prepararInventario(info.project.name, [])
  await cargarVehiculos(
    terreno.corea.id,
    Array.from({ length: 5 }, (_, i) => ({ titulo: `${MARCA} V${String(i + 1)}` })),
  )
})

test.afterAll(async () => {
  await limpiarInventario()
})

for (const tema of ['light', 'dark'] as const) {
  test(`las filas de vehículos alternan el fondo (${tema})`, async ({ page }, info) => {
    test.skip(esMovil(page), 'La tabla es de escritorio: el celular dibuja tarjetas.')
    await page.emulateMedia({ colorScheme: tema })
    await entrar(page, terreno.duena)
    await page.goto(`/vehiculos?q=${MARCA}&origen=${terreno.corea.id}`)
    await expect(page.getByRole('link', { name: `${MARCA} V5` })).toBeVisible()
    await laTablaVaEnCebra(page)
    await capturar(page, info, `tabla-en-cebra-${tema}`)
  })
}
