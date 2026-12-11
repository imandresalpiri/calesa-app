// @sin-celular-archivo: Configuración se usa en escritorio; la persona pidió no probarla en celular (2026-11-08)
import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  alternarActivo,
  elegirDelMenu,
  filaDeCatalogo,
  nombreDeLaFila,
} from './soporte/lista-de-catalogo'
import { crearAsesoraDeLaSemilla } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'

// Repuestos › Configuración (8.08-3): quien tiene `repuestos.configurar` entra por la raíz al flujo de repuestos y a los cuatro catálogos; la asesora de la semilla no tiene la clave y no entra. Se agrega,
// renombra, desactiva y elimina un tipo de pieza propio, y se ordenan y desactivan un taller de destino y una bodega; lo de la prueba se limpia por su nombre. Que uno en uso no se elimine lo prueba `supabase/tests/areas/repuestos/catalogos.sql` (K1, D31).
test.describe.configure({ mode: 'serial' })

let duena = ''
const NOMBRE = 'Pieza e2e'
const limpiarValores = () => {
  sql(
    `delete from repuestos_catalogos where nombre like ${literal(`${NOMBRE}%`)}` +
      ` or (catalogo in ('taller', 'bodega') and nombre like ${literal('% e2e%')})`,
  )
}
let asesora = ''

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-conf-repuestos-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Repuestos' })
  asesora = (await crearAsesoraDeLaSemilla(proyecto)).email
  limpiarValores()
})

test.afterAll(async () => {
  limpiarValores()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('quien configura repuestos entra al flujo y a los cuatro catálogos', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos/configuracion')
  // La raíz abre «Flujo»; «Cotizador» y «Catálogos» son las otras pestañas.
  await expect(page).toHaveURL(/\/repuestos\/configuracion\/flujo$/)
  await expect(
    page.getByRole('heading', { name: 'Configuración de repuestos', level: 1 }),
  ).toBeVisible()
  await expect(page.getByRole('region', { name: /^Flujo/ })).toBeVisible()
  const tira = page.getByRole('tablist')
  await expect(tira.getByRole('tab', { name: 'Flujo' })).toHaveAttribute('aria-selected', 'true')
  await tira.getByRole('tab', { name: 'Catálogos' }).click()
  await expect(page).toHaveURL(/\/repuestos\/configuracion\/catalogos$/)
  await expect(tira.getByRole('tab', { name: 'Catálogos' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  for (const catalogo of [
    'Tipo de pieza',
    'Condición',
    'Vía de transporte',
    'País de origen',
    'Taller de destino',
    'Bodega',
  ]) {
    await expect(page.getByRole('heading', { name: catalogo, level: 2 })).toBeVisible()
  }
  // Un enlace al cotizador abre el modal que pide.
  await page.goto('/repuestos/configuracion/cotizador?panel=tramo&tramo=nuevo&moneda=USD')
  await expect(page.getByRole('dialog', { name: 'Agregar tramo en USD' })).toBeVisible()
})

test('agregar, renombrar, desactivar y eliminar un tipo de pieza', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos/configuracion/catalogos')
  const bloque = page.locator('section[aria-labelledby="titulo-de-catalogo-tipo_pieza"]')
  const agregar = page.getByRole('dialog', { name: 'Agregar tipo de pieza' })

  await bloque.getByRole('button', { name: 'Agregar tipo de pieza' }).click()
  await agregar.getByLabel('Nombre').fill(NOMBRE)
  await agregar.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(agregar).toBeHidden()
  await expect(filaDeCatalogo(page, NOMBRE)).toBeVisible()

  // Un nombre repetido lo dice la base junto al campo y no crea nada.
  await bloque.getByRole('button', { name: 'Agregar tipo de pieza' }).click()
  await agregar.getByLabel('Nombre').fill(NOMBRE)
  await agregar.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(agregar.getByText('Ya hay uno con ese nombre.')).toBeVisible()
  // Con algo escrito, cancelar pregunta antes de tirarlo.
  await agregar.getByRole('button', { name: 'Cancelar' }).click()
  await agregar.getByRole('button', { name: 'Descartar' }).click()
  await expect(agregar).toBeHidden()
  await expect(nombreDeLaFila(page, NOMBRE)).toHaveCount(1)

  // Renombrar.
  const renombrado = `${NOMBRE} 2`
  await nombreDeLaFila(page, NOMBRE).click()
  const editar = page.getByRole('dialog', { name: 'Editar tipo de pieza' })
  await editar.getByLabel('Nombre').fill(renombrado)
  await editar.getByRole('button', { name: 'Guardar' }).click()
  await expect(editar).toBeHidden()
  await expect(nombreDeLaFila(page, renombrado)).toBeVisible()

  // Desactivar: se sigue nombrando, con «Desactivado».
  await alternarActivo(page, renombrado)
  await expect(filaDeCatalogo(page, renombrado).getByText('Desactivado')).toBeVisible()

  // Eliminar: el diálogo lo nombra y, al confirmar, desaparece.
  await elegirDelMenu(page, renombrado, 'Eliminar')
  const eliminar = page.getByRole('dialog', { name: `Eliminar «${renombrado}»` })
  await expect(eliminar).toBeVisible()
  await eliminar.getByRole('button', { name: 'Eliminar' }).click()
  await expect(eliminar).toBeHidden()
  await expect(nombreDeLaFila(page, renombrado)).toHaveCount(0)
})

// Agrega dos valores, pasa el primero a «Orden» 9 —queda después del segundo, también con los de la semilla (0 a 4)— y lo desactiva.
async function agregarOrdenarYDesactivar(
  page: Page,
  clave: string,
  valor: string,
  prefijo: string,
) {
  const bloque = page.locator(`section[aria-labelledby="titulo-de-catalogo-${clave}"]`)
  const agregar = page.getByRole('dialog', { name: `Agregar ${valor}` })
  const [primero, segundo] = [`${prefijo} A`, `${prefijo} B`]
  for (const nombre of [primero, segundo]) {
    await bloque.getByRole('button', { name: `Agregar ${valor}` }).click()
    await agregar.getByLabel('Nombre').fill(nombre)
    await agregar.getByRole('button', { name: 'Agregar', exact: true }).click()
    await expect(agregar).toBeHidden()
    await expect(filaDeCatalogo(page, nombre)).toBeVisible()
  }

  await nombreDeLaFila(page, primero).click()
  const editar = page.getByRole('dialog', { name: `Editar ${valor}` })
  await editar.getByLabel('Orden').fill('9')
  await editar.getByRole('button', { name: 'Guardar' }).click()
  await expect(editar).toBeHidden()
  await expect(bloque.locator('tr, li')).toContainText([segundo, primero])

  await alternarActivo(page, primero)
  await expect(filaDeCatalogo(page, primero).getByText('Desactivado')).toBeVisible()
}

test('Taller de destino y Bodega: se agregan, se ordenan y se desactivan', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos/configuracion/catalogos')
  await agregarOrdenarYDesactivar(page, 'taller', 'taller', 'Taller e2e')
  await agregarOrdenarYDesactivar(page, 'bodega', 'bodega', 'Bodega e2e')
})

test('la asesora de la semilla no entra a Repuestos › Configuración', async ({ page }) => {
  await entrar(page, asesora, { fresco: true })
  await page.goto('/repuestos/configuracion/flujo')
  await expect(page.getByText('No tienes permiso para ver esto')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Tipo de pieza' })).toHaveCount(0)
  await page.goto('/repuestos/configuracion/cotizador')
  await expect(page.getByText('No tienes permiso para ver esto')).toBeVisible()
})
