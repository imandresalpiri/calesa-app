import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { capturar } from './soporte/recorrido'
import { tarjetaDe } from './soporte/repuestos-tarjetas'
import { literal, sql } from './soporte/sql'

// Los repuestos de un proyecto como la hoja «Pedidos» (`docs/UX.md` › «Repuestos: proyecto»): una tabla en escritorio (en el celular, tarjetas) con tracking, estado, taller, bodega, vía, contenedor,
// fechas y observaciones; el tracking y las observaciones se editan en su celda; el conmutador «Tabla | Tarjetas» se recuerda por persona; las pastillas de estado filtran; «Más tiempo sin moverse»
// ordena. Todo se siembra por SQL; cada proyecto de Playwright usa los suyos.
test.describe.configure({ mode: 'serial' })

const FARO = 'Faro izquierdo'
const BOMBA = 'Bomba de agua'
const TRACKING = '9234690365070800229791'

let duena = ''
let etiqueta = ''
let proyecto = ''
const ids: Record<string, string> = {}

function limpiar() {
  if (etiqueta !== '') {
    sql(`delete from repuestos_proyectos where vehiculo_etiqueta = ${literal(etiqueta)}`)
  }
}

test.beforeAll(async ({}, info) => {
  const nombre = info.project.name
  etiqueta = `Prueba pedidos ${nombre}`
  limpiar()
  proyecto = sql(
    `insert into repuestos_proyectos (vehiculo_etiqueta) values (${literal(etiqueta)}) returning id`,
  )
    .trim()
    .split('\n')[0] as string
  const item = (descripcion: string, tracking: string | null) =>
    sql(
      `insert into repuestos_items (proyecto_id, descripcion, creado_en, tracking)
       values ('${proyecto}', ${literal(descripcion)}, clock_timestamp(), ${tracking === null ? 'null' : literal(tracking)})
       returning id`,
    )
      .trim()
      .split('\n')[0] as string
  ids[FARO] = item(FARO, TRACKING)
  ids[BOMBA] = item(BOMBA, null)
  await borrarPersonasDePrueba()
  duena = correoDePrueba(`duena-pedidos-${nombre}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Paula Pedidos' })
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
})

test('E2E los repuestos se ven con los datos de «Pedidos», se editan en la celda y se siguen por estado', async ({
  page,
}, info) => {
  const movil = info.project.name === 'movil'
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  await expect(page.getByRole('tab', { name: /^Repuestos \(2\)$/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(tarjetaDe(page, FARO)).toBeVisible()
  await expect(tarjetaDe(page, BOMBA)).toBeVisible()

  // El estado se sigue con pastillas: sin fase, los dos están en «Sin estado» y el botón ofrece la fase de entrada.
  await expect(page.locator('[data-pastilla-de-estado="sin-estado"]')).toContainText('2')
  await expect(page.getByRole('button', { name: /^Mover a «.+» · Faro izquierdo$/ })).toBeVisible()

  // La tabla es la vista por defecto desde 768 px y el celular va en tarjetas.
  if (movil) {
    await expect(page.getByRole('table')).toHaveCount(0)
  } else {
    await expect(page.getByRole('table')).toBeVisible()
    for (const columna of [
      'Repuesto',
      'Precio',
      'Tracking',
      'Estado',
      'Fecha de pedido',
      'Taller',
    ]) {
      await expect(page.getByRole('columnheader', { name: columna, exact: true })).toBeVisible()
    }
  }
  await capturar(page, info, 'pedidos')

  // El tracking se guarda al salir de la celda.
  const tracking = page.getByLabel(`Tracking del ítem ${FARO}`)
  await expect(tracking).toHaveValue(TRACKING)
  await tracking.fill('9234690365070800229799')
  await tracking.press('Enter')
  await expect
    .poll(() => sql(`select tracking from repuestos_items where id = '${ids[FARO] ?? ''}'`).trim())
    .toBe('9234690365070800229799')

  // Las observaciones también.
  const notas = page.getByLabel(`Notas del ítem ${BOMBA}`)
  await notas.fill('Llega con la caja rota')
  await notas.press('Enter')
  await expect
    .poll(() => sql(`select notas from repuestos_items where id = '${ids[BOMBA] ?? ''}'`).trim())
    .toBe('Llega con la caja rota')

  // «Tabla | Tarjetas» se recuerda por persona (sólo en escritorio).
  if (!movil) {
    await page.getByRole('button', { name: 'Tarjetas', exact: true }).click()
    await expect(page).toHaveURL(/[?&]vista=tarjetas/)
    await expect(page.getByRole('table')).toHaveCount(0)
    await page.goto(`/repuestos/${proyecto}`)
    await expect(page.getByRole('table')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Tarjetas', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.getByRole('button', { name: 'Tabla', exact: true }).click()
    await expect(page.getByRole('table')).toBeVisible()
  }

  // Sin coincidencias, el vacío por filtro ofrece «Quitar filtros».
  await page.getByRole('searchbox', { name: 'Buscar repuestos' }).fill('zzzzzz')
  await expect(page.getByText('Ningún repuesto con estos filtros.')).toBeVisible()
  await page.getByRole('button', { name: 'Quitar filtros' }).first().click()
  await expect(tarjetaDe(page, FARO)).toBeVisible()
})
