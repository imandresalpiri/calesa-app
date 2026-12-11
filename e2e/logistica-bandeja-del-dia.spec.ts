import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { capturar } from './soporte/recorrido'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  borrarBandeja,
  DEMORADAS,
  sembrarBandeja,
  type TerrenoDeLaBandeja,
} from './soporte/bandeja-del-dia'
import { borrarFotosDe } from './soporte/fotos'

// La bandeja del día, debajo de la cadena en `/logistica` (escritorio y celular): los grupos con su número (con tope), cada fila con su miniatura, su título, qué pasa y su botón (la fila entera abre la unidad),
// «Ver todos» → la página del grupo → «Siguiente», «Resolver» → «No la ganamos» con su «Deshacer», y quien sólo ve la logística con nada pendiente. Cada regla de la base (alcance, cursor, tope) ya tiene su prueba SQL: aquí se prueba que la pantalla las dice.
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let terreno: TerrenoDeLaBandeja

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  await borrarBandeja(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  await crearDuenaDePrueba({
    email: correoDePrueba(`duena-bandeja-${proyecto}`),
    contrasena: CONTRASENA,
    nombre: 'Dalia Bandeja',
  })
  terreno = await sembrarBandeja(proyecto)
})

test.afterAll(async () => {
  await borrarBandeja(proyecto)
  await borrarFotosDe([terreno.conBl.id])
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const grupo = (page: Page, clave: string) => page.locator(`section[data-grupo="${clave}"]`)

type Caja = Awaited<ReturnType<Locator['boundingBox']>>
const medida = (caja: Caja) => caja && [caja.y, caja.width, caja.height].map(Math.round)

test('E2E los grupos con su número y la acción de cada fila', async ({ page }, info) => {
  await entrar(page, terreno.quien.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  const demorados = grupo(page, 'demorados')
  await expect(demorados.getByRole('heading', { name: 'Demorados 21' })).toBeVisible()
  // La portada lee las primeras 5 de cada grupo.
  await expect(demorados.getByRole('listitem')).toHaveCount(5)
  await expect(grupo(page, 'trabados').getByRole('heading')).toContainText('21')
  await expect(
    grupo(page, 'por_aprobar').getByRole('heading', { name: 'Documentos por aprobar 1' }),
  ).toBeVisible()
  await expect(
    grupo(page, 'llegadas').getByRole('heading', { name: 'Llegadas esperadas 1' }),
  ).toBeVisible()
  await expect(
    grupo(page, 'sin_resolver').getByRole('heading', { name: 'Subastas sin resolver 1' }),
  ).toBeVisible()
  // La bandeja va debajo de la cadena, y la cadena en una fila: sus pastillas, a la misma altura.
  const fila = page.locator('ol[aria-label^="Fases de la cadena"]')
  const titulo = page.getByRole('heading', { name: 'Bandeja del día' })
  await expect(fila.locator('a[data-fase]').first()).toBeVisible()
  const alturas = await fila
    .locator('a[data-fase]')
    .evaluateAll((pastillas) => pastillas.map((p) => Math.round(p.getBoundingClientRect().y)))
  expect(new Set(alturas).size).toBe(1)
  const cajaDeLaFila = await fila.boundingBox()
  const cajaDelTitulo = await titulo.boundingBox()
  expect(cajaDelTitulo?.y).toBeGreaterThan((cajaDeLaFila?.y ?? 0) + (cajaDeLaFila?.height ?? 0))
  await capturar(page, info, 'portada')

  // Cada fila: su miniatura (la portada, o el hueco sin fotos), el título como enlace y debajo qué pasa. Todas miden lo mismo.
  const filas = demorados.getByRole('listitem')
  for (const fila of await filas.all()) {
    await expect(fila.locator(':scope > span').first()).toBeVisible()
  }
  const conBl = filas.filter({ hasText: terreno.conBl.titulo })
  await expect(conBl.locator('img')).toHaveCount(1)
  await expect(filas.nth(1).locator('img')).toHaveCount(0)
  await expect(
    conBl.getByRole('link', { name: terreno.conBl.titulo, exact: true }),
  ).toHaveAccessibleDescription(/^Demorado \d+ días en Comprado$/)
  const porAprobar = grupo(page, 'por_aprobar').getByRole('listitem')
  await expect(
    porAprobar.getByRole('link', { name: terreno.conBl.titulo, exact: true }),
  ).toHaveAccessibleDescription(/^E2E BL bandeja .+ · subido hace (un momento|\d+ (min|h))$/)
  const altos = await page
    .locator('section[data-grupo] li')
    .evaluateAll((lis) => lis.map((li) => Math.round(li.getBoundingClientRect().height)))
  expect(new Set(altos).size, `altos de las filas: ${altos.join(', ')}`).toBe(1)

  // Tocar la fila (no su botón) abre la unidad.
  await porAprobar.click({ position: { x: 8, y: 8 } })
  await expect(page).toHaveURL(new RegExp(`/logistica/vehiculo/${terreno.conBl.id}$`))
  await page.goto(`/logistica?origen=${terreno.origen.id}`)

  // Un grupo sin nada no se dibuja, y quien no sube documentos no ve «por vencer».
  await expect(grupo(page, 'salidas')).toHaveCount(0)
  await expect(grupo(page, 'por_vencer')).toHaveCount(0)

  // «Mover» lleva a la página de la unidad, donde «Qué falta» está a la vista.
  await demorados.getByRole('link', { name: `Mover: ${terreno.conBl.titulo}` }).click()
  await expect(page).toHaveURL(new RegExp(`/logistica/vehiculo/${terreno.conBl.id}$`))
  await expect(page.getByRole('heading', { name: terreno.conBl.titulo })).toBeVisible()
  await expect(
    page.getByRole('button', { name: /^(Pasar a |Ver qué falta( \(\d+\))? para «)Embarcado/ }),
  ).toBeVisible()

  // «Revisar» abre el bloque de documentos de entrada.
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  await grupo(page, 'por_aprobar')
    .getByRole('link', { name: `Revisar: ${terreno.conBl.titulo}` })
    .click()
  await expect(page).toHaveURL(
    new RegExp(`/logistica/vehiculo/${terreno.conBl.id}\\?hueco=documentos$`),
  )
  // «Documentos» abre de entrada: en escritorio es la primera pestaña, en el celular el bloque abierto por `?hueco=`. Su hueco se ve sin tocar nada, con «Subir documentos» adentro (botón o encabezado).
  await expect(page.locator('[data-hueco="documentos"]')).toBeVisible()
  await expect(
    page.locator('[data-hueco="documentos"]').getByText('Subir documentos').first(),
  ).toBeVisible()
})

const filaConBl = (page: Page) =>
  grupo(page, 'demorados').getByRole('listitem').filter({ hasText: terreno.conBl.titulo })

const cargo = (foto: Locator) =>
  expect
    .poll(() => foto.evaluate((img: HTMLImageElement) => (img.complete ? img.naturalWidth : 0)))
    .toBeGreaterThan(0)

// La bandeja es la protagonista de Hoy: la cadena es una franja baja y, en una laptop, los grupos se ven sin desplazar.
test('E2E en 1366 × 768 la cabecera del primer grupo se ve sin desplazar, por encima de la mitad', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'escritorio', 'La ventana de la laptop es de escritorio.')
  await page.setViewportSize({ width: 1366, height: 768 })
  await entrar(page, terreno.quien.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  const cabecera = page.locator('section[data-grupo]').first().getByRole('heading')
  await expect(cabecera).toBeVisible()
  const caja = await cabecera.boundingBox()
  expect(caja?.y, 'la cabecera del primer grupo, antes de la mitad de la ventana').toBeLessThan(384)
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThanOrEqual(768)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  // «Bandeja del día» es el título de sección más grande de la página; el rótulo de la cadena, chico.
  const tamano = (l: Locator) => l.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  const titulo = await tamano(page.getByRole('heading', { name: 'Bandeja del día' }))
  expect(titulo).toBeGreaterThan(await tamano(cabecera))
  expect(titulo).toBeGreaterThan(await tamano(page.getByRole('heading', { name: 'Cadena' })))
  await capturar(page, info, 'bandeja-al-frente')
})

test('E2E la fila de un vehículo con portada carga la misma foto que su página; sin fotos, el ícono', async ({
  page,
}, info) => {
  await entrar(page, terreno.quien.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  const foto = filaConBl(page).getByRole('img', { name: terreno.conBl.titulo })
  await cargo(foto)
  await expect(foto).toHaveCSS('object-fit', 'cover')
  const src = (await foto.getAttribute('src')) ?? ''
  const sinFotos = grupo(page, 'demorados').getByRole('listitem').nth(1)
  await expect(sinFotos.locator('img')).toHaveCount(0)
  await expect(sinFotos.locator(':scope > span').first().locator('svg')).toBeVisible()
  await capturar(page, info, 'portada-de-las-filas')

  // La página del grupo usa la misma fila.
  await page.goto(`/logistica/bandeja/demorados?origen=${terreno.origen.id}`)
  await expect(page).toHaveURL(/bandeja\/demorados/)
  await cargo(page.getByRole('img', { name: terreno.conBl.titulo }).filter({ visible: true }))

  await page.goto(`/logistica/vehiculo/${terreno.conBl.id}`)
  await expect(page.locator('[data-slot="portada-de-la-unidad"] img')).toHaveAttribute('src', src)
})

test('E2E una portada que no carga deja el marco con el ícono, sin cambiar el alto de la fila', async ({
  page,
}) => {
  await page.route('**/storage/v1/object/public/vehiculos/**', (ruta) =>
    ruta.fulfill({ status: 404, body: '' }),
  )
  await entrar(page, terreno.quien.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  const marco = filaConBl(page).locator(':scope > span').first()
  await expect(marco.locator('svg')).toBeVisible()
  await expect(marco.locator('img')).toHaveCount(0)
  const altos = await grupo(page, 'demorados')
    .getByRole('listitem')
    .evaluateAll((lis) => lis.map((li) => Math.round(li.getBoundingClientRect().height)))
  expect(new Set(altos).size, `altos de las filas: ${altos.join(', ')}`).toBe(1)
})

// Se entra desde un grupo con la respuesta retenida: queda a la vista el esqueleto, y se mide contra el grupo lleno que lo reemplaza.
test('E2E el esqueleto de un grupo mide lo mismo que un grupo lleno', async ({ page }) => {
  await entrar(page, terreno.quien.correo, { fresco: true })
  let soltar = () => {}
  const retenida = new Promise<void>((resolver) => {
    soltar = resolver
  })
  await page.route('**/logistica?**', async (ruta) => {
    const cabeceras = ruta.request().headers()
    const esPrecarga = cabeceras['next-router-prefetch'] !== undefined
    if (cabeceras['rsc'] === '1' && !esPrecarga) await retenida
    await ruta.continue()
  })
  await page.goto(`/logistica/bandeja/demorados?origen=${terreno.origen.id}`)
  await page.waitForLoadState('networkidle')
  await page.getByRole('link', { name: 'La bandeja del día' }).click()
  const hueco = page.locator('[data-esqueleto-del-grupo]').filter({ visible: true }).first()
  await expect(hueco).toBeVisible()
  const esqueleto = await hueco.boundingBox()
  soltar()
  const lleno = grupo(page, 'demorados')
  await expect(lleno.getByRole('listitem')).toHaveCount(5)
  const contenido = await lleno.boundingBox()
  // Mismo lugar (alto en la página), mismo ancho y mismo alto: nada salta al llegar.
  expect(medida(esqueleto)).toEqual(medida(contenido))
})

test('E2E «Ver todos» abre la página del grupo, de a 20 por cursor', async ({ page }, info) => {
  await entrar(page, terreno.quien.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  await grupo(page, 'demorados').getByRole('link', { name: 'Ver todos: Demorados' }).click()
  await expect(page).toHaveURL(
    new RegExp(`/logistica/bandeja/demorados\\?origen=${terreno.origen.id}$`),
  )
  await expect(
    page.getByRole('heading', { name: `Demorados · ${terreno.origen.nombre}`, level: 1 }),
  ).toBeVisible()
  // Sólo lo visible: al navegar de la portada, la pantalla anterior queda oculta en el DOM (una pantalla conserva su estado al volver).
  const filas = page.locator('main li:has(a[aria-label^="Mover:"])').filter({ visible: true })
  await expect(filas).toHaveCount(20)
  await capturar(page, info, 'grupo-demorados')
  await page.getByRole('link', { name: 'Siguiente' }).click()
  await expect(page).toHaveURL(new RegExp(`origen=${terreno.origen.id}&cursor=`))
  await expect(filas).toHaveCount(DEMORADAS - 20)
  // Un grupo que no existe y uno que no se ve lo dicen.
  await page.goto(`/logistica/bandeja/inventado?origen=${terreno.origen.id}`)
  await expect(page.getByText('Esa bandeja no existe.')).toBeVisible()
  await page.goto(`/logistica/bandeja/por-vencer?origen=${terreno.origen.id}`)
  await expect(page.getByText('No tienes permiso para ver esto')).toBeVisible()
})

test('E2E «No la ganamos» se hace en la fila, con «Deshacer», y la fila sale', async ({ page }) => {
  await entrar(page, terreno.quien.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.origen.id}`)
  const sinResolver = grupo(page, 'sin_resolver')
  await expect(
    sinResolver.getByRole('link', { name: terreno.sinResolver.titulo, exact: true }),
  ).toBeVisible()
  await sinResolver.getByRole('button', { name: `Resolver: ${terreno.sinResolver.titulo}` }).click()
  await expect(
    page.getByRole('menuitem', {
      name: `La ganamos: ${terreno.sinResolver.titulo}`,
      exact: true,
    }),
  ).toHaveAttribute('href', `/logistica/vehiculo/${terreno.sinResolver.id}?ganada=si`)
  await page.getByRole('menuitem', { name: `No la ganamos: ${terreno.sinResolver.titulo}` }).click()
  await expect(page.getByText('La marcaste como no ganada')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Deshacer' })).toBeVisible()
  await expect(grupo(page, 'sin_resolver')).toHaveCount(0)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await page.reload()
  await expect(
    grupo(page, 'sin_resolver').getByRole('link', {
      name: terreno.sinResolver.titulo,
      exact: true,
    }),
  ).toBeVisible()
})

test('E2E quien sólo ve la logística y no tiene nada pendiente ve «Nada pendiente hoy» con la cadena arriba', async ({
  page,
}, info) => {
  await entrar(page, terreno.soloVer.correo, { fresco: true })
  await page.goto(`/logistica?origen=${terreno.vacio.id}`)
  await expect(page.getByText('Nada pendiente hoy')).toBeVisible()
  await expect(page.getByText('No hay vehículos demorados ni documentos esperando.')).toBeVisible()
  await capturar(page, info, 'bandeja-vacia')
  // Sin los permisos de documentos, esos grupos ni se piden.
  await expect(grupo(page, 'por_aprobar')).toHaveCount(0)
  // La cadena está en la misma página, arriba: la bandeja vacía no manda a ningún lado.
  await expect(page.locator('a[data-fase]').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver la cadena' })).toHaveCount(0)
})
