// @sin-celular-archivo: Configuración se usa en escritorio (la persona pidió no probarla en celular); el ancho angosto se prueba aquí con la ventana y el texto al 200 %.
import { expect, test, type Locator, type Page } from './soporte/prueba'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import { publicarFormulaDeTresSumandos } from './soporte/diseno-editor'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// Nada flotante abajo tapa el chat ni «Copiar el enlace de esta página», y nada pegajoso arriba queda debajo de la barra superior (docs/UX.md ›
// «Flotantes y pegajosos»). Lo que sólo se ve midiendo cajas: en la hoja, la barra «Tienes cambios sin guardar» no se cruza con los dos botones flotantes (con el
// texto normal y al 200 %); en `/configuracion/roles` y en una guía, tras desplazar, lo pegajoso queda entero bajo la barra superior.
test.describe.configure({ mode: 'serial' })

let duena = ''
let origen = { id: '', nombre: '' }
let guia = ''

const borrarGuiasDePrueba = () => {
  sql("delete from public.web_guias where slug like 'e2e-guia-flotantes-%'")
}

// Una guía con muchos párrafos: la página se desplaza y la barra de la guía queda pegada arriba.
function sembrarGuia(proyecto: string): string {
  const parrafos = Array.from({ length: 60 }, (_, i) => ({
    type: 'paragraph',
    content: [{ type: 'text', text: `Párrafo ${String(i + 1)} de la guía de prueba.` }],
  }))
  const slug = `e2e-guia-flotantes-${proyecto}`
  sql(
    `insert into public.web_guias (titulo, slug, cuerpo_doc) values (${literal(`E2E ${slug}`)}, ${literal(slug)}, ${literal(JSON.stringify({ type: 'doc', content: parrafos }))}::jsonb)`,
  )
  return sql(`select id from public.web_guias where slug = ${literal(slug)}`)
}

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarOrigenesDeCotizar()
  borrarGuiasDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-flotantes-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Flora Flotante' })
  origen = await crearOrigenDeCotizar(proyecto, 'dflotantes', false)
  publicarFormulaDeTresSumandos(origen.id)
  guia = sembrarGuia(proyecto)
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  borrarGuiasDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

type Caja = { x: number; y: number; width: number; height: number }

async function caja(lugar: Locator): Promise<Caja> {
  await expect(lugar).toBeVisible()
  const c = await lugar.boundingBox()
  if (!c) throw new Error('sin caja')
  return c
}

const seCruzan = (a: Caja, b: Caja) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

const barraSuperior = (page: Page) => page.locator('header').first()
const copiar = (page: Page) => page.getByRole('button', { name: 'Copiar el enlace de esta página' })
const chat = (page: Page) => page.locator('[data-flotantes] button[aria-label^="Chat"]')
const alDoscientos = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })

async function cambiarLaHoja(page: Page) {
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja')
  await enLaPestana(page, 'Hoja')
  await page.locator('[data-elegir="seccion-extras"]').click({ position: { x: 24, y: 6 } })
  await page
    .locator('aside[data-inspector-de-la-hoja]')
    .getByLabel('Dónde va')
    .selectOption('avanzado')
  return page.getByRole('region', { name: 'Cambios sin guardar' })
}

for (const tamano of [
  { texto: 'normal', ancho: 1280, alto: 800 },
  { texto: 'al 200 %', ancho: 1920, alto: 1080 },
  { texto: 'al 200 % y angosto', ancho: 1100, alto: 800 },
] as const) {
  test(`E2E flotantes: en la hoja, «Tienes cambios sin guardar» no tapa el chat ni «Copiar el enlace», con el texto ${tamano.texto}`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: tamano.ancho, height: tamano.alto })
    const barra = await cambiarLaHoja(page)
    if (tamano.texto !== 'normal') await alDoscientos(page)
    await expect(barra).toContainText('Tienes cambios sin guardar')
    for (const aparte of [chat(page), copiar(page)]) {
      await expect.poll(async () => seCruzan(await caja(barra), await caja(aparte))).toBe(false)
    }
    await capturar(page, info, `hoja-${tamano.ancho}`)
    // El último botón de la barra sigue a la vista y dentro de la pantalla.
    const guardar = await caja(barra.getByRole('button', { name: 'Guardar', exact: true }))
    expect(guardar.x + guardar.width).toBeLessThanOrEqual(tamano.ancho)
    expect(guardar.y + guardar.height).toBeLessThanOrEqual(tamano.alto)
  })
}

test('E2E flotantes: las variables del marco miden lo que flota', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await entrar(page, duena, { fresco: true })
  await page.goto('/configuracion/roles')
  const leer = () =>
    page.evaluate(() => {
      const estilo = document.documentElement.style
      const raiz = document.querySelector<HTMLElement>('header')!.parentElement!.parentElement!
      return {
        derecha: Number.parseFloat(estilo.getPropertyValue('--reserva-flotante-derecha')),
        abajo: Number.parseFloat(estilo.getPropertyValue('--reserva-flotante-abajo')),
        barra: getComputedStyle(raiz).getPropertyValue('--alto-de-la-barra').trim(),
      }
    })
  await expect.poll(async () => (await leer()).derecha).toBeGreaterThan(0)
  const medidas = await leer()
  const flotantes = await caja(page.locator('[data-flotantes]'))
  expect(medidas.derecha).toBeGreaterThanOrEqual(1280 - flotantes.x)
  expect(medidas.abajo).toBeGreaterThanOrEqual(800 - flotantes.y)
  expect(medidas.barra).not.toBe('')
})

for (const zoom of ['normal', 'al 200 %'] as const) {
  test(`E2E flotantes: /configuracion/roles, la fila de los roles queda bajo la barra superior tras desplazar, con el texto ${zoom}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await entrar(page, duena, { fresco: true })
    await page.goto('/configuracion/roles')
    await expect(page.getByRole('heading', { name: 'Roles y permisos' })).toBeVisible()
    if (zoom === 'al 200 %') await alDoscientos(page)
    const cabecera = page.locator('thead').first()
    await expect(cabecera).toBeVisible()
    for (const [pagina, tarjeta] of [
      [400, 0],
      [100000, 600],
      [100000, 100000],
    ] as const) {
      await page.evaluate(
        ({ p, t }) => {
          window.scrollTo(0, p)
          document.querySelector<HTMLElement>('[data-slot="table-container"]')!.scrollTop = t
        },
        { p: pagina, t: tarjeta },
      )
      await page.waitForTimeout(150)
      const barra = await caja(barraSuperior(page))
      const fila = await caja(cabecera)
      expect(
        fila.y,
        `fila de roles (página ${String(pagina)}, tarjeta ${String(tarjeta)})`,
      ).toBeGreaterThanOrEqual(barra.y + barra.height - 1)
    }
  })
}

test('E2E flotantes: una guía, lo pegajoso del editor queda bajo la barra superior tras desplazar', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await entrar(page, duena, { fresco: true })
  await page.goto(`/configuracion/web/guias/${guia}`)
  const barraDeLaGuia = page.locator('main header').first()
  await expect(barraDeLaGuia).toBeVisible()
  await page.evaluate(() => {
    window.scrollTo(0, 600)
  })
  await page.waitForTimeout(150)
  await capturar(page, info, 'guia-desplazada')
  const superior = await caja(barraSuperior(page))
  const deLaGuia = await caja(barraDeLaGuia)
  expect(deLaGuia.y).toBeGreaterThanOrEqual(superior.y + superior.height - 1)
  const panel = page.locator('[data-panel-de-la-guia]')
  if (await panel.isVisible()) {
    const delPanel = await caja(panel)
    expect(delPanel.y).toBeGreaterThanOrEqual(superior.y + superior.height - 1)
    expect(delPanel.y).toBeGreaterThanOrEqual(deLaGuia.y + deLaGuia.height - 1)
  }
})

test('E2E flotantes: en una pantalla angosta, «Tienes cambios sin guardar» no tapa el chat ni «Copiar el enlace»', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await entrar(page, duena, { fresco: true })
  await page.goto(`/configuracion/origenes/${origen.id}/puesta-en-marcha/datos`)
  await page.getByLabel('Nombre', { exact: true }).first().fill(`${origen.nombre} 2`)
  const barra = page.getByRole('region', { name: 'Cambios sin guardar' })
  await expect(barra).toBeVisible()
  const alChat = page.locator('[data-flotantes] a[href="/chat"]')
  for (const desplazado of [0, 100, 100000]) {
    await page.evaluate((y) => {
      window.scrollTo(0, y)
    }, desplazado)
    for (const aparte of [alChat, copiar(page)]) {
      await expect.poll(async () => seCruzan(await caja(barra), await caja(aparte))).toBe(false)
    }
  }
  await capturar(page, info, 'datos-390')
})
