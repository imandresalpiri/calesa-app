import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { limpiarChat, prepararChat, type TerrenoDelChat } from './soporte/chat'
import { esMovil } from './soporte/inventario'

// «Recargar la página» (a la izquierda del buscador, en la barra), el saludo a su derecha y «Copiar enlace» (un acceso del menú del perfil: ya no
// hay botón flotante).
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelChat

test.beforeAll(async ({}, info) => {
  t = await prepararChat(info.project.name)
})

test.afterAll(async () => {
  await limpiarChat()
})

// El acceso del menú del perfil (su `title` es el nombre largo).
const copiar = (page: Page): Locator =>
  page.getByRole('menuitem', { name: 'Copiar enlace', exact: true })

async function abrirElMenuDelPerfil(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Menú de / }).click()
  await expect(copiar(page)).toBeVisible()
}

async function izquierdaDe(a: Locator, b: Locator): Promise<void> {
  const cajaA = await a.boundingBox()
  const cajaB = await b.boundingBox()
  expect(cajaA, 'sin caja de A').not.toBeNull()
  expect(cajaB, 'sin caja de B').not.toBeNull()
  expect((cajaA?.x ?? 0) + (cajaA?.width ?? 0)).toBeLessThanOrEqual((cajaB?.x ?? 0) + 1)
}

test('E2E recargar: va a la izquierda del buscador (o en el menú del celular) y recarga la página completa', async ({
  page,
}) => {
  await entrar(page, t.ana.email)
  await page.evaluate(() => {
    ;(window as unknown as { marca: string }).marca = 'sin recargar'
  })
  const barra = page.locator('header').first()
  if (esMovil(page)) {
    // El celular angosto no tiene lugar en la barra: el botón vive en el menú.
    await expect(barra.getByRole('button', { name: 'Recargar la página' })).toBeHidden()
    await page.getByRole('button', { name: 'Abrir el menú' }).click()
    const recargar = page.getByRole('dialog').getByRole('button', { name: 'Recargar la página' })
    await Promise.all([page.waitForEvent('load'), recargar.click()])
  } else {
    const recargar = barra.getByRole('button', { name: 'Recargar la página' })
    await izquierdaDe(recargar, barra.getByRole('button', { name: 'Buscar', exact: true }))
    await Promise.all([page.waitForEvent('load'), recargar.click()])
  }
  await expect(
    page.evaluate(() => (window as unknown as { marca?: string }).marca),
  ).resolves.toBeUndefined()
})

// «Atrás» y «Adelante» de la barra (en el celular angosto, al pie del menú): usan el historial del navegador, como los botones del navegador.
async function delHistorial(page: Page, nombre: 'Ir atrás' | 'Ir adelante'): Promise<Locator> {
  if (!esMovil(page)) {
    return page.locator('header').first().getByRole('button', { name: nombre })
  }
  const menu = page.getByRole('dialog')
  if (!(await menu.isVisible())) {
    await page.getByRole('button', { name: 'Abrir el menú' }).click()
  }
  return menu.getByRole('button', { name: nombre })
}

test('E2E atrás y adelante: navegan entre dos páginas y vuelven; van a la izquierda de recargar', async ({
  page,
}) => {
  await entrar(page, t.ana.email)
  await page.goto('/')
  await page.goto('/leads')
  await expect(page).toHaveURL(/\/leads/)
  if (!esMovil(page)) {
    const barra = page.locator('header').first()
    const atras = barra.getByRole('button', { name: 'Ir atrás' })
    const adelante = barra.getByRole('button', { name: 'Ir adelante' })
    await izquierdaDe(atras, adelante)
    await izquierdaDe(adelante, barra.getByRole('button', { name: 'Recargar la página' }))
  }
  await expect(await delHistorial(page, 'Ir atrás')).toBeEnabled()
  await (await delHistorial(page, 'Ir atrás')).click()
  await expect(page).not.toHaveURL(/\/leads/)
  await expect(await delHistorial(page, 'Ir adelante')).toBeEnabled()
  await (await delHistorial(page, 'Ir adelante')).click()
  await expect(page).toHaveURL(/\/leads/)
  // Al final de la historia no hay a dónde ir hacia adelante.
  await expect(await delHistorial(page, 'Ir adelante')).toBeDisabled()
})

test('E2E atrás sin historial en la pestaña: apagado y dice por qué', async ({ page, context }) => {
  await entrar(page, t.ana.email)
  const nueva = await context.newPage()
  await nueva.goto('/')
  const atras = await delHistorial(nueva, 'Ir atrás')
  await expect(atras).toBeDisabled()
  await expect(atras).toHaveAttribute('title', 'No hay página anterior')
  await nueva.close()
})

// El reloj del navegador, hoy a esa hora de la zona de los e2e (America/La_Paz, UTC−4 todo el año).
function hoyALas(hora: string): Date {
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date())
  return new Date(`${hoy}T${hora}:00-04:00`)
}

test('E2E saludo: a la derecha de «Recargar», según la hora del dispositivo, y cambia solo al cruzarla', async ({
  page,
}) => {
  await entrar(page, t.ana.email)
  const [primero = ''] = t.ana.nombre.split(' ')
  await page.clock.install({ time: hoyALas('18:59') })
  await page.goto('/')
  const barra = page.locator('header').first()
  const hueco = barra.locator('[data-hueco="saludo"]')
  if (esMovil(page)) {
    // Bajo 28 rem de barra no se dibuja.
    await expect(hueco).toBeHidden()
    return
  }
  const saludo = hueco.locator('p')
  await expect(saludo).toHaveText(`Buenas tardes, ${primero}`)
  await expect(saludo).toHaveAttribute('title', `Buenas tardes, ${primero}`)
  // Entero: a este ancho no se recorta.
  expect(
    await saludo.locator('span').evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(0)
  const recargar = barra.getByRole('button', { name: 'Recargar la página' })
  await izquierdaDe(recargar, saludo)
  await izquierdaDe(saludo, barra.locator('[data-hueco="tipo-cambio"]'))

  const anchoDeTarde = (await saludo.boundingBox())?.width
  await page.clock.fastForward('02:00')
  await expect(saludo).toHaveText(`Buenas noches, ${primero}`)
  // El lugar estaba reservado: nada se corre.
  expect((await saludo.boundingBox())?.width).toBe(anchoDeTarde)
})

test('E2E copiar: sale del menú del perfil, copia la URL y avisa; no queda ningún botón flotante', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await entrar(page, t.ana.email)
  await expect(page.getByRole('button', { name: 'Copiar el enlace de esta página' })).toHaveCount(0)
  await abrirElMenuDelPerfil(page)
  await expect(copiar(page)).toHaveAttribute('title', 'Copiar el enlace de esta página')

  await copiar(page).click()
  await expect(
    page.locator('[data-sonner-toast]').filter({ hasText: 'Enlace copiado.' }),
  ).toBeVisible()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(page.url())
})

test('E2E copiar: con el portapapeles bloqueado, un modal deja el enlace seleccionado', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new DOMException('bloqueado', 'NotAllowedError')) },
    })
  })
  await entrar(page, t.ana.email)
  await abrirElMenuDelPerfil(page)
  await copiar(page).click()
  const modal = page.getByRole('dialog', { name: 'Copia el enlace de esta página' })
  await expect(modal).toBeVisible()
  const campo = modal.getByRole('textbox', { name: 'Enlace de esta página' })
  await expect(campo).toHaveValue(page.url())
  await expect(campo).toBeFocused()
  expect(
    await campo.evaluate((el: HTMLInputElement) =>
      el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0),
    ),
  ).toBe(page.url())
  await page.keyboard.press('Escape')
  await expect(modal).toBeHidden()
})

test('E2E sin permiso de chat, nada flota abajo a la derecha', async ({ page }) => {
  await entrar(page, t.sofia.email)
  await expect(page.locator('header').first()).toBeVisible()
  await expect(page.locator('[data-flotantes] button, [data-flotantes] a')).toHaveCount(0)
})
