import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
  PREFIJO_ROL_E2E,
} from './soporte/base'
import { agregarItems } from './soporte/repuestos-tarjetas'
import { filasDe } from './soporte/compras-y-pagos'
import { laTablaVaEnCebra } from './soporte/cebra'
import { esMovil } from './soporte/inventario'
import { capturar } from './soporte/recorrido'
import { sql } from './soporte/sql'
import { formatearMonto } from '../src/shared/lib/formato'

// La pestaña «Compras» de `/repuestos/[id]` (8.11-2): la dueña (con `repuestos.costos.ver`) abre «Compras» desde la barra, ve la compra sembrada y el margen por moneda
// (precios 2 × 50, compras 60, margen 40); al quitarle la moneda al ítem, el margen ya no es un monto sino «Sin precio en 1 ítem» (nulo no es 0). Quien sólo tiene
// `repuestos.ver` no ve la pestaña y `?pestana=compras` le abre la hoja. Con costos (8.11-3): registrar una compra en el Drawer la suma al margen con el `monto_base`
// que pone la base; eliminarla la saca y «Deshacer» la devuelve.
// La etiqueta no empieza con «E2E»: la limpieza de `repuestos-proyecto.spec.ts` borra esas. Borrar el proyecto borra sus ítems y compras en cascada.
test.describe.configure({ mode: 'serial' })

const BOMBA = 'Bomba de agua'
const PROVEEDOR = 'Repuestos Andinos'
const OTRO_PROVEEDOR = 'Frenos del Sur'
// La moneda base del seed (`ajustes_empresa.moneda_base`, `DEFAULT 'USD'`): la compra va en la base para que `monto_base = monto`.
const BASE = 'USD'
const monto = (valor: number) => formatearMonto(valor, { moneda: BASE, locale: 'es-BO' })

let etiqueta = ''
let duena = ''
let lectora = ''
let proyecto = ''
const limpiar = () => {
  if (etiqueta !== '') {
    sql(`delete from repuestos_proyectos where vehiculo_etiqueta = '${etiqueta}'`)
  }
}

test.beforeAll(async ({}, info) => {
  const nombre = info.project.name
  etiqueta = `Prueba compras e2e ${nombre}`
  limpiar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-compras-${nombre}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Compras' })
  lectora = correoDePrueba(`lectora-compras-${nombre}`)
  await crearPersona({
    email: lectora,
    contrasena: CONTRASENA,
    nombre: 'Lola Compras',
    invitada: true,
  })
  await darRolDePrueba({
    email: lectora,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}Ve repuestos compras ${nombre}`,
      clave: `e2e_ve_repuestos_compras_${nombre}`,
    },
    permisos: ['repuestos.ver'],
  })
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('con costos: la pestaña «Compras» lista la compra y el margen; sin precio no es 0', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  const nuevo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  await nuevo.getByLabel('Vehículo', { exact: true }).fill(etiqueta)
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  proyecto = new URL(page.url()).pathname.split('/').pop() ?? ''

  await agregarItems(page, [BOMBA])
  // Las compras se escriben por RPC (el Drawer es de 8.11-3): acá se siembran como `postgres`.
  sql(
    `update repuestos_items set cantidad = 2, precio_cliente = 50, moneda = '${BASE}' where proyecto_id = '${proyecto}'`,
  )
  sql(
    `insert into repuestos_compras (proyecto_id, item_id, proveedor, moneda, monto, monto_base) select proyecto_id, id, '${PROVEEDOR}', '${BASE}', 60, 60 from repuestos_items where proyecto_id = '${proyecto}'`,
  )
  await page.reload()

  await page.getByRole('tab', { name: 'Compras', exact: true }).click()
  await expect(page).toHaveURL(/[?&]pestana=compras/)
  await expect(page.getByRole('tab', { name: 'Compras', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  const fila = filasDe(page, 'Compras del proyecto').filter({ hasText: PROVEEDOR })
  await expect(fila).toContainText(BOMBA)
  await expect(fila).toContainText(monto(60))

  const margen = page.getByRole('region', { name: 'Margen del proyecto' })
  const valorDe = (titulo: string) =>
    margen.getByText(titulo, { exact: true }).locator('xpath=following-sibling::dd')
  await expect(valorDe('Comprado')).toContainText(monto(60))
  await expect(valorDe('Margen')).toContainText(monto(40))

  // Un ítem con precio y sin moneda: el margen no se sabe (nulo), no es un monto.
  sql(`update repuestos_items set moneda = null where proyecto_id = '${proyecto}'`)
  await page.reload()
  await expect(valorDe('Margen')).toHaveText('Sin margen · faltan precios')
  await expect(valorDe('Margen').getByText('Sin margen · faltan precios')).toHaveAttribute(
    'title',
    'Sin precio en 1 ítem',
  )
  await expect(valorDe('Margen').locator('[data-monto]')).toHaveCount(0)
})

test('sin costos: no hay pestaña «Compras» y su URL abre la hoja', async ({ page }) => {
  await entrar(page, lectora, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=compras`)
  await expect(page.getByText(BOMBA)).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Compras', exact: true })).toHaveCount(0)
  await expect(page.getByText(PROVEEDOR)).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Margen del proyecto' })).toHaveCount(0)
})

test('con costos: registrar una compra en el Drawer suma al margen; eliminarla y deshacer', async ({
  page,
}) => {
  // El caso 1 le quitó la moneda al ítem: vuelve a la base para que el margen sea un monto.
  sql(`update repuestos_items set moneda = '${BASE}' where proyecto_id = '${proyecto}'`)
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=compras`)
  const margen = page.getByRole('region', { name: 'Margen del proyecto' })
  const valorDe = (titulo: string) =>
    margen.getByText(titulo, { exact: true }).locator('xpath=following-sibling::dd')
  await expect(valorDe('Margen')).toContainText(monto(40))

  // Abrir va fuera del diálogo; guardar, dentro (el pie repite «Registrar compra», D6).
  await page.getByRole('button', { name: 'Registrar compra' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Registrar compra' })
  await dialogo.getByRole('option', { name: BOMBA }).click()
  await dialogo.getByLabel('Proveedor').fill(OTRO_PROVEEDOR)
  await dialogo.getByLabel('Monto').fill('15')
  await dialogo.getByRole('button', { name: 'Registrar compra' }).click()
  await expect(dialogo).toBeHidden()

  const fila = filasDe(page, 'Compras del proyecto').filter({ hasText: OTRO_PROVEEDOR })
  await expect(fila).toContainText(monto(15))
  await expect(valorDe('Comprado')).toContainText(monto(75))
  await expect(valorDe('Margen')).toContainText(monto(25))
  // El equivalente en la base lo puso la base (en la moneda base, sin tipo de cambio).
  expect(
    sql(
      `select monto_base || '|' || coalesce(tipo_cambio_id::text, 'nulo') from repuestos_compras where proyecto_id = '${proyecto}' and proveedor = '${OTRO_PROVEEDOR}'`,
    ).trim(),
  ).toBe('15.00|nulo')

  await fila.getByRole('button', { name: /^Más acciones de / }).click()
  await page.getByRole('menuitem', { name: 'Eliminar' }).click()
  await expect(page.getByText('Compra eliminada.')).toBeVisible()
  await expect(fila).toHaveCount(0)
  await expect(valorDe('Margen')).toContainText(monto(40))

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Compra restituida.')).toBeVisible()
  await expect(fila).toContainText(monto(15))
  await expect(valorDe('Margen')).toContainText(monto(25))
})

// @sin-celular: la tabla con sus columnas es de escritorio; el celular dibuja una tarjeta por compra (cubierta arriba).
test('E2E la tabla de compras: columnas en orden y «Registrar compra» eligiendo el repuesto con el teclado', async ({
  page,
}, info) => {
  // Cuatro compras más (con la del caso 1 y 3 son más de cuatro filas) para ver la cebra; una con notas y otra en otra moneda.
  sql(
    `insert into repuestos_compras (proyecto_id, item_id, proveedor, moneda, monto, monto_base, notas) select proyecto_id, id, 'Cebra ' || g, '${BASE}', 10 * g, 10 * g, case when g = 1 then 'Pidió factura a nombre de la empresa' end from repuestos_items, generate_series(1, 3) g where proyecto_id = '${proyecto}'`,
  )
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=compras`)
  const tabla = page.getByRole('table', { name: 'Compras del proyecto', exact: true })
  const columnas = tabla.getByRole('columnheader')
  await expect(columnas).toHaveText([
    'Fecha de compra',
    'Repuesto',
    'Proveedor',
    'Monto',
    'Comprobante',
    'Notas',
    'Acciones',
  ])
  await expect(tabla.getByRole('row').filter({ hasText: 'Cebra 1' })).toContainText(
    'Pidió factura a nombre de la empresa',
  )

  // El repuesto se elige de una lista con buscador, sólo con el teclado: escribir filtra, ↓ marca, Enter elige y no envía el formulario.
  await page.getByRole('button', { name: 'Registrar compra' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Registrar compra' })
  const buscador = dialogo.getByRole('combobox', { name: 'Repuesto', exact: true })
  await buscador.fill('bomb')
  const opciones = dialogo.getByRole('listbox', { name: 'Repuestos para elegir' })
  await expect(opciones.getByRole('option')).toHaveCount(1)
  await buscador.press('ArrowDown')
  await buscador.press('Enter')
  await expect(dialogo.getByRole('option', { name: BOMBA })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(dialogo).toBeVisible()
  await capturar(page, info, 'compras-panel')
  await buscador.fill('zzz')
  await expect(dialogo.getByText('Ningún repuesto coincide con «zzz».')).toBeVisible()
  await buscador.fill('')
  await dialogo.getByLabel('Proveedor').fill('Con teclado')
  await dialogo.getByLabel('Monto').fill('5')
  await dialogo.getByRole('button', { name: 'Registrar compra' }).click()
  await expect(dialogo).toBeHidden()
  const fila = filasDe(page, 'Compras del proyecto').filter({ hasText: 'Con teclado' })
  await expect(fila).toContainText(BOMBA)
  await expect(fila).toContainText(monto(5))
})

test('E2E las filas de la tabla de compras alternan el fondo', async ({ page }) => {
  test.skip(esMovil(page), 'La tabla es de escritorio: el celular dibuja tarjetas.')
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=compras`)
  await expect(page.getByRole('table', { name: 'Compras del proyecto', exact: true })).toBeVisible()
  await laTablaVaEnCebra(page)
})

test('E2E el comprobante de una compra se abre desde su fila', async ({ page }, info) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=compras&panel=compra&compra=nueva`)
  const dialogo = page.getByRole('dialog', { name: 'Registrar compra' })
  await dialogo.getByLabel('Proveedor').fill('Con comprobante')
  await dialogo.getByLabel('Monto').fill('7')
  await dialogo
    .getByRole('group', { name: 'Comprobante de la compra' })
    .locator('input[type=file]')
    .setInputFiles({
      name: 'factura.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'),
    })
  await expect(dialogo.getByText('factura.pdf')).toBeVisible()
  await dialogo.getByRole('button', { name: 'Registrar compra' }).click()
  await expect(dialogo).toBeHidden()

  const fila = filasDe(page, 'Compras del proyecto').filter({ hasText: 'Con comprobante' })
  await capturar(page, info, 'compras-tabla')
  // La vista previa se abre en otra pestaña con una URL firmada: se mira a dónde pide abrir (una pestaña con `noopener` no deja ver su dirección).
  await page.evaluate(() => {
    const w = window as unknown as { abierta: string | null }
    w.abierta = null
    window.open = (url) => {
      w.abierta = String(url)
      return null
    }
  })
  await fila.getByRole('button', { name: /^Ver comprobante/ }).click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { abierta: string | null }).abierta))
    .toContain('/storage/v1/object/sign/comprobantes/')
  // Una compra sin archivo dice «—» en lugar del ícono.
  await expect(
    filasDe(page, 'Compras del proyecto')
      .filter({ hasText: OTRO_PROVEEDOR })
      .getByRole('button', { name: /^Ver comprobante/ }),
  ).toHaveCount(0)
})
