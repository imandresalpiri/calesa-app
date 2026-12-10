import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { CONTRASENA, entrar } from './soporte/alta'
import { encenderElLive } from './soporte/live'
import { literal, sql } from './soporte/sql'

// La ventana de cámara minimizada (docs/UX.md › «Modo Live»): la píldora se arrastra y se mueve con las flechas, queda ahí al recargar y un clic sin
// arrastre abre la ventana en ese lugar. Sin permiso de cámara se mueve igual.
test.use({ viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false })

let duena = ''

const ventana = (page: Page) => page.locator('[data-ventana-de-camara]:not([data-minimizada])')
const pildora = (page: Page) => page.locator('[data-ventana-de-camara][data-minimizada]')
const guardada = () =>
  JSON.parse(
    sql(
      `select coalesce((select valor::text from public.preferencias_usuario where clave = 'live.ventana' and usuario_id = (select id from public.perfiles where email = ${literal(duena)})), '{}')`,
    ),
  ) as { x?: number; minimizada?: boolean }

async function caja(lugar: Locator) {
  const c = await lugar.boundingBox()
  if (!c) {
    throw new Error('sin caja')
  }
  return c
}

// La caja cuando dejó de moverse: lo recién montado se reacomoda al medirse.
async function cajaQuieta(lugar: Locator) {
  let previa = await caja(lugar)
  await expect
    .poll(async () => {
      const ahora = await caja(lugar)
      const quieta = JSON.stringify(ahora) === JSON.stringify(previa)
      previa = ahora
      return quieta
    })
    .toBe(true)
  return previa
}

async function arrastrar(page: Page, desde: Locator, hasta: { x: number; y: number }) {
  const c = await caja(desde)
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
  await page.mouse.down()
  await page.mouse.move(hasta.x, hasta.y, { steps: 8 })
  await page.mouse.up()
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(120_000)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-pildora-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dana Pildora' })
})

test.afterAll(async () => {
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('E2E escritorio: la píldora se arrastra y se mueve con las flechas, queda ahí al recargar y la ventana abre en ese lugar', async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('negado', 'NotAllowedError'))
  })
  await entrar(page, duena, { fresco: true })
  await encenderElLive(page)
  await ventana(page).getByRole('button', { name: 'Minimizar la ventana de cámara' }).click()
  await expect(pildora(page)).toBeVisible()
  const antes = await cajaQuieta(pildora(page))

  // Arrastrarla: se mueve lo que el puntero y soltar no la abre.
  await arrastrar(page, pildora(page), {
    x: antes.x + antes.width / 2 - 400,
    y: antes.y + antes.height / 2 + 250,
  })
  const movida = await caja(pildora(page))
  expect(movida.x).toBeCloseTo(antes.x - 400, 0)
  expect(movida.y).toBeCloseTo(antes.y + 250, 0)
  await expect(ventana(page)).toHaveCount(0)

  // Más allá del borde se detiene en él, también arriba: queda por encima de la barra superior.
  await arrastrar(page, pildora(page), { x: -500, y: -500 })
  const enElBorde = await caja(pildora(page))
  expect(enElBorde.x).toBeCloseTo(12, 0)
  expect(enElBorde.y).toBeCloseTo(12, 0)
  expect(
    await pildora(page).evaluate((el) => {
      const c = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2))
    }),
  ).toBe(true)

  // Con las flechas, enfocada, y lo anuncia.
  await pildora(page).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect.poll(async () => (await caja(pildora(page))).x).toBeCloseTo(12 + 128, 0)
  await expect.poll(async () => (await caja(pildora(page))).y).toBeCloseTo(12 + 80, 0)
  await expect(page.locator('[data-anuncio-de-la-pildora]')).toHaveText(
    /^Ventana de cámara a \d+ % desde la izquierda y \d+ % desde arriba\.$/,
  )
  const dejada = await caja(pildora(page))

  await expect.poll(() => guardada().x ?? 100).toBeLessThan(20)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/\blive\b/)
  await expect.poll(async () => (await caja(pildora(page))).x).toBeCloseTo(dejada.x, 0)
  await expect.poll(async () => (await caja(pildora(page))).y).toBeCloseTo(dejada.y, 0)

  // Al achicar el navegador sigue adentro.
  await page.setViewportSize({ width: 1024, height: 600 })
  await expect
    .poll(async () => {
      const c = await caja(pildora(page))
      return c.x >= 0 && c.y >= 0 && c.x + c.width <= 1024 && c.y + c.height <= 600
    })
    .toBe(true)
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect.poll(async () => (await caja(pildora(page))).x).toBeCloseTo(dejada.x, 0)

  // Un clic sin arrastre (menos de 4 px) la abre, donde estaba la píldora y entera adentro.
  await page.mouse.move(dejada.x + 20, dejada.y + dejada.height / 2)
  await page.mouse.down()
  await page.mouse.move(dejada.x + 22, dejada.y + dejada.height / 2)
  await page.mouse.up()
  await expect(ventana(page)).toBeVisible()
  const abierta = await cajaQuieta(ventana(page))
  expect(abierta.x).toBeGreaterThanOrEqual(0)
  expect(abierta.y).toBeGreaterThanOrEqual(0)
  expect(abierta.x).toBeLessThanOrEqual(dejada.x + 1)
  expect(abierta.y).toBeLessThanOrEqual(dejada.y + 1)
  expect(abierta.x + abierta.width).toBeGreaterThanOrEqual(dejada.x + dejada.width - 1)
  expect(abierta.y + abierta.height).toBeGreaterThanOrEqual(dejada.y + dejada.height - 1)

  // Con Intro, tras haberla arrastrado, también abre.
  await ventana(page).getByRole('button', { name: 'Minimizar la ventana de cámara' }).click()
  await arrastrar(page, pildora(page), { x: 640, y: 360 })
  await pildora(page).press('Enter')
  await expect(ventana(page)).toBeVisible()
  await expect.poll(() => guardada().minimizada).toBe(false)
})
