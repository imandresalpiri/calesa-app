import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { esMovil } from './soporte/inventario'
import { literal, sql } from './soporte/sql'
import { formatearMonto } from '../src/shared/lib/formato'

// La ayuda al cotizar repuestos en la hoja de una cotización: «Ayuda» abre el panel (al costado desde 1280 px, un drawer en el celular) con los tramos y las
// cajas del snapshot y las tablas de ayuda de la empresa; tocar una cifra la pone en la celda elegida (con «Deshacer»), y lo que no va se dice. La preferencia
// recuerda si quedó abierta. En una aceptada, las cifras son texto. Todo se siembra por SQL con un snapshot propio (no toca los tramos ni las cajas de la
// configuración) y se borra al final; las tablas llevan el proyecto en el título porque los dos proyectos de Playwright corren a la vez. La etiqueta no
// empieza con «E2E» (la limpieza de `repuestos-proyecto.spec.ts` borra esas).
test.describe.configure({ mode: 'serial' })

const BASE = 'USD'
const monto = (valor: number) => formatearMonto(valor, { moneda: BASE, locale: 'es-BO' })
const TRAMOS: [number, number, number][] = [
  [0, 101, 30],
  [101, 301, 40],
  [301, 501, 70],
  [501, 701, 80],
  [701, 1001, 100],
  [1001, 2001, 200],
  [2001, 3001, 300],
  [3001, 4001, 400],
  [4001, 5001, 500],
  [5001, 6001, 600],
]

let etiqueta = ''
let duena = ''
let proyecto = ''
let borrador = ''
let aceptada = ''
let enCaja = ''
let chaperio = ''

function snapshot() {
  return JSON.stringify({
    version: 1,
    moneda: BASE,
    config: {
      id: 1,
      factor_importado: '1.1500',
      recargo_local: '0.0000',
      redondeo: '1.00',
      vigente_desde: '2026-12-01T00:00:00+00:00',
    },
    tramos: TRAMOS.map(([min, max, m]) => ({
      costo_min: `${String(min)}.00`,
      costo_max: `${String(max)}.00`,
      monto: `${String(m)}.00`,
    })),
    cajas: [
      { id: crypto.randomUUID(), monto: '60.00' },
      { id: crypto.randomUUID(), monto: '150.00' },
    ],
  })
}

function limpiar() {
  if (etiqueta === '') return
  sql(`
    delete from repuestos_proyectos where vehiculo_etiqueta = ${literal(etiqueta)};
    delete from repuestos_cotizador_ayudas where titulo in (${literal(enCaja)}, ${literal(chaperio)})`)
}

function cotizacion(estado: 'borrador' | 'aceptada') {
  const aceptadaEn = estado === 'aceptada' ? 'now()' : 'null'
  const id = sql(`
    insert into repuestos_cotizaciones (proyecto_id, moneda, config_snapshot, estado, aceptada_en)
      values (${literal(proyecto)}, ${literal(BASE)}, ${literal(snapshot())}::jsonb, ${literal(estado)}, ${aceptadaEn}) returning id`)
  sql(`
    insert into repuestos_cotizaciones_lineas (cotizacion_id, descripcion, bloque, cantidad, costo, logistica_sugerida, caja, orden)
      values (${literal(id)}, 'Parachoque ayuda', 'importado', 1, 50, 30, 60, 0)`)
  return id
}

function tabla(titulo: string, orden: number, filas: [string, number, number | null][]) {
  const id = sql(`
    insert into repuestos_cotizador_ayudas (moneda, titulo, orden) values (${literal(BASE)}, ${literal(titulo)}, ${String(orden)}) returning id`)
  const valores = filas
    .map(
      ([texto, m, hasta], i) =>
        `(${literal(id)}, ${String(i)}, ${literal(texto)}, ${String(m)}, ${hasta === null ? 'null' : String(hasta)})`,
    )
    .join(', ')
  sql(
    `insert into repuestos_cotizador_ayudas_filas (ayuda_id, orden, texto, monto, hasta) values ${valores}`,
  )
}

test.beforeAll(async ({}, info) => {
  etiqueta = `Prueba ayuda al cotizar ${info.project.name}`
  enCaja = `Precio de repuesto en caja ${info.project.name}`
  chaperio = `Chaperío ${info.project.name}`
  limpiar()
  await borrarPersonasDePrueba()
  duena = correoDePrueba(`duena-ayuda-cotizar-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Ayuda' })
  proyecto = sql(`
    insert into repuestos_proyectos (vehiculo_etiqueta) values (${literal(etiqueta)}) returning id`)
  borrador = cotizacion('borrador')
  aceptada = cotizacion('aceptada')
  tabla(enCaja, 0, [
    ['Parachoque del./tras.', 150, null],
    ['Fender LH/RH', 100, null],
  ])
  tabla(chaperio, 1, [['Chaperío', 900, 2500]])
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
})

// Los textos en orden, con cualquier blanco (o salto de una fila que se parte) entre ellos.
const enOrden = (...partes: string[]) =>
  new RegExp(partes.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*[^]*?'))

const hoja = (id: string, ayuda?: 'abierta' | 'cerrada') =>
  `/repuestos/${proyecto}/cotizaciones/${id}${ayuda ? `?ayuda=${ayuda}` : ''}`

// El panel: al costado en escritorio (un `<aside>`), un diálogo en el celular.
function panelDe(page: Page): Locator {
  return esMovil(page)
    ? page.getByRole('dialog', { name: 'Ayuda al cotizar' })
    : page.getByRole('complementary', { name: 'Ayuda al cotizar' })
}

const botonDeAyuda = (page: Page) => page.getByRole('button', { name: 'Ayuda', exact: true })
const linea = (page: Page) =>
  page.getByRole('region', { name: 'Importado' }).getByRole('row', { name: 'Línea 1 de Importado' })

// Elige una celda (el foco en su valor) y deja el panel a la vista: en el celular el drawer (modal) tapa la hoja, así que se elige con él cerrado y se abre después.
async function elegirYAbrir(page: Page, celda: Locator) {
  if (esMovil(page)) await expect(panelDe(page)).toBeHidden()
  await celda.focus()
  if (esMovil(page)) await botonDeAyuda(page).click()
  await expect(panelDe(page).getByRole('region', { name: 'Cajas' })).toBeVisible()
}

// En el celular, el drawer se cierra solo al poner una cifra; si no la puso, con su ✕.
async function cerrarEnElCelular(page: Page, { solo }: { solo: boolean }) {
  if (!esMovil(page)) return
  if (!solo) await panelDe(page).getByRole('button', { name: 'Cerrar' }).click()
  await expect(panelDe(page)).toBeHidden()
}

function preferencia(): string {
  return sql(`
    select coalesce(valor::text, '') from preferencias_usuario
      where clave = 'repuestos.cotizar.ayuda' and usuario_id = (select id from perfiles where email = ${literal(duena)})`)
}

test('«Ayuda» abre el panel con los tramos, las cajas y las tablas', async ({ page }) => {
  if (!esMovil(page)) await page.setViewportSize({ width: 1440, height: 900 })
  await entrar(page, duena, { fresco: true })
  await page.goto(hoja(borrador))
  await expect(botonDeAyuda(page)).toHaveAttribute('aria-expanded', 'false')
  await botonDeAyuda(page).click()
  await expect(page).toHaveURL(/[?&]ayuda=abierta/)
  const panel = panelDe(page)
  const tramos = panel.getByRole('region', { name: 'Logística por tramo' }).getByRole('listitem')
  await expect(tramos).toHaveCount(TRAMOS.length)
  await expect(tramos.first()).toHaveText(enOrden(`${monto(0)} – ${monto(101)} →`, monto(30)), {
    useInnerText: true,
  })
  await expect(panel.getByRole('region', { name: enCaja })).toContainText('Fender LH/RH')
  await expect(panel.getByRole('region', { name: chaperio })).toHaveText(
    enOrden(monto(900), '–', monto(2500)),
    { useInnerText: true },
  )
  if (esMovil(page)) {
    const caja = await panel.boundingBox()
    expect(caja?.width).toBe(page.viewportSize()?.width)
  } else {
    const cabecera = await page
      .locator('header')
      .filter({ has: page.getByRole('heading', { level: 1 }) })
      .boundingBox()
    const aside = await panel.boundingBox()
    expect(aside && cabecera && aside.x >= cabecera.x + cabecera.width).toBe(true)
  }
})

test('una cifra de un tramo va a la Logística, con «Deshacer»', async ({ page }) => {
  if (!esMovil(page)) await page.setViewportSize({ width: 1440, height: 900 })
  await entrar(page, duena, { fresco: true })
  await page.goto(hoja(borrador, esMovil(page) ? 'cerrada' : 'abierta'))
  const logistica = linea(page).getByRole('group', { name: 'Logística' })
  await expect(logistica).toContainText('30,00')
  const total = page.locator('[data-total-de-la-cotizacion]')
  const antes = await total.innerText()
  await elegirYAbrir(page, logistica.locator('[data-parada="0"]'))
  await expect(panelDe(page).locator('[data-se-pone-en]')).toContainText(
    'Logística de la línea «Parachoque ayuda»',
  )
  await panelDe(page)
    .getByRole('region', { name: 'Logística por tramo' })
    .getByRole('button', { name: `Usar ${monto(70)}` })
    .click()
  await cerrarEnElCelular(page, { solo: true })
  await expect(logistica).toContainText('70,00')
  await expect(total).not.toHaveText(antes, { useInnerText: true })
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(logistica).toContainText('30,00')
  await expect(total).toHaveText(antes, { useInnerText: true })
})

test('en Caja sólo va una caja de la cotización; en Cantidad, ninguna cifra', async ({ page }) => {
  if (!esMovil(page)) await page.setViewportSize({ width: 1440, height: 900 })
  await entrar(page, duena, { fresco: true })
  await page.goto(hoja(borrador, esMovil(page) ? 'cerrada' : 'abierta'))
  const caja = linea(page).getByLabel('Caja', { exact: true })
  await expect(caja).toHaveValue('60.00')
  await elegirYAbrir(page, caja)
  await panelDe(page)
    .getByRole('region', { name: enCaja })
    .getByRole('button', { name: `Usar ${monto(150)}` })
    .click()
  await expect(caja).toHaveValue('150.00')
  await cerrarEnElCelular(page, { solo: true })

  await elegirYAbrir(page, caja)
  await panelDe(page)
    .getByRole('region', { name: enCaja })
    .getByRole('button', { name: `Usar ${monto(100)}` })
    .click()
  await expect(
    page.getByText('Esa caja no está entre las de esta cotización: elige una de «Cajas».'),
  ).toBeVisible()
  await cerrarEnElCelular(page, { solo: false })
  await expect(caja).toHaveValue('150.00')

  const cantidad = linea(page).getByRole('group', { name: 'Cantidad' })
  await elegirYAbrir(page, cantidad.locator('[data-parada="0"]'))
  await panelDe(page)
    .getByRole('region', { name: chaperio })
    .getByRole('button', { name: `Usar ${monto(900)}` })
    .click()
  await expect(
    page.getByText('Esa celda no lleva un monto: toca Costo, Logística o Caja.'),
  ).toBeVisible()
  await cerrarEnElCelular(page, { solo: false })
  await expect(cantidad).toContainText('1')
})

test('la preferencia recuerda si quedó abierta, y el panel no mueve la cabecera', async ({
  page,
}) => {
  if (!esMovil(page)) await page.setViewportSize({ width: 1440, height: 900 })
  await entrar(page, duena, { fresco: true })
  await page.goto(hoja(borrador, 'cerrada'))
  await botonDeAyuda(page).click()
  await expect(panelDe(page).getByRole('region', { name: 'Cajas' })).toBeVisible()
  await expect.poll(preferencia).toBe('true')

  await page.goto(hoja(borrador))
  const total = page.locator('[data-total-de-la-cotizacion]')
  await expect(total).toBeVisible()
  const antes = await total.boundingBox()
  await expect(panelDe(page).getByRole('region', { name: 'Cajas' })).toBeVisible()
  expect(await total.boundingBox()).toEqual(antes)

  if (esMovil(page)) await panelDe(page).getByRole('button', { name: 'Cerrar' }).click()
  else await botonDeAyuda(page).click()
  await expect(panelDe(page)).toBeHidden()
  await expect.poll(preferencia).toBe('false')
  await page.goto(hoja(borrador))
  await expect(botonDeAyuda(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(panelDe(page)).toHaveCount(0)
})

test('en una aceptada la ayuda se ve, pero sus cifras son texto', async ({ page }) => {
  if (!esMovil(page)) await page.setViewportSize({ width: 1440, height: 900 })
  await entrar(page, duena, { fresco: true })
  await page.goto(hoja(aceptada, 'abierta'))
  const panel = panelDe(page)
  await expect(panel.getByRole('region', { name: 'Logística por tramo' })).toBeVisible()
  await expect(panel.getByRole('region', { name: 'Cajas' })).toContainText('150,00')
  await expect(panel.getByRole('region', { name: enCaja })).toContainText('Parachoque del./tras.')
  await expect(panel.getByRole('button', { name: /^Usar / })).toHaveCount(0)
  await expect(panel.locator('[data-se-pone-en]')).toHaveCount(0)
})
