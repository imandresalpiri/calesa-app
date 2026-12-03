import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { borrarRolesDePrueba } from './soporte/base'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import { limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import { aLaVista, esMovil } from './soporte/inventario'
import { crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { capturar, textoGrandeAlCargar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'

// La barra pegajosa de un listado con filtros y «Volver arriba» (`docs/UX.md` › «Barra de un listado»): la página se desplaza como
// siempre; la barra y los chips quedan pegados debajo de la barra superior, la cabecera de la tabla debajo de ellos y la paginación al final
// de la lista. «Volver arriba» aparece tras bajar una pantalla, lleva al inicio y deja el foco en la barra. Al volver de la ficha o cerrar el
// resumen, la fila sigue a la vista. Si la barra pasa de un tercio del alto de la ventana, deja de pegarse.
test.describe.configure({ mode: 'serial' })

const DE_SOBRA = 30
const ETIQUETA = 'E2E Pegajosa'
const ALTO_BAJO = { width: 1280, height: 600 } as const

let duena = ''
let origen = { id: '', nombre: '' }

const limpiarRepuestos = () => {
  sql(
    `delete from public.repuestos_proyectos where vehiculo_etiqueta like ${literal(`${ETIQUETA}%`)}`,
  )
}

test.beforeAll(async ({}, info) => {
  test.setTimeout(180_000)
  await borrarRolesDePrueba()
  limpiarRepuestos()
  const proyecto = info.project.name
  const terreno = await prepararGuardado(proyecto, 'pegajosa')
  duena = terreno.duena
  origen = terreno.origen
  // Más de una pantalla en cada lista, en escritorio (a 600 px de alto) y en el celular.
  for (let i = 1; i <= DE_SOBRA; i++) {
    await crearLead({
      nombre: `Pegajosa ${proyecto} ${String(i).padStart(2, '0')}`,
      telefono: telefonoAlAzar(),
      deQuien: duena,
    })
  }
  sql(
    `insert into public.vehiculos (origen_id, titulo) select ${literal(origen.id)}::uuid, ${literal(ETIQUETA)} || ' ' || g from generate_series(1, ${String(DE_SOBRA)}) g`,
  )
  sembrarCotizaciones({
    origenId: origen.id,
    leadId: terreno.lead,
    creadoPor: idDePersona(duena),
    cuantas: DE_SOBRA,
  })
  sql(
    `insert into public.repuestos_proyectos (vehiculo_etiqueta) select ${literal(ETIQUETA)} || ' ' || g from generate_series(1, ${String(DE_SOBRA)}) g`,
  )
})

test.afterAll(async () => {
  limpiarRepuestos()
  await limpiarGuardado()
})

const rutas = (): string[] => [
  '/leads?por=50',
  `/vehiculos?origen=${origen.id}&por=50`,
  `/cotizaciones?origen=${origen.id}&vista=tabla&agrupar=no&por=50`,
  '/repuestos?origen=sin-vehiculo',
]

const barra = (page: Page): Locator =>
  aLaVista(page.getByRole('group', { name: 'Barra del listado' }))
const volver = (page: Page): Locator => page.getByRole('button', { name: 'Volver arriba' })
const filas = (page: Page): Locator => aLaVista(page.locator('main tbody tr, main li article'))
const chat = (page: Page): Locator =>
  aLaVista(page.locator('[data-flotantes] [aria-label^="Chat"]'))

const desplazado = (page: Page) => page.evaluate(() => Math.round(window.scrollY))
const bajarA = (page: Page, y: number) => page.evaluate((a) => window.scrollTo(0, a), y)
const bajarDelTodo = (page: Page) => bajarA(page, 1_000_000)

async function caja(lugar: Locator) {
  await expect(lugar).toBeVisible()
  const c = await lugar.boundingBox()
  if (!c) throw new Error('sin caja')
  return c
}

type Caja = Awaited<ReturnType<typeof caja>>

const seCruzan = (a: Caja, b: Caja) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

const bajoLaBarraSuperior = async (page: Page): Promise<number> => {
  const superior = await caja(page.locator('header').first())
  return superior.y + superior.height
}

// Que la lista llegó y se hidrató: hay filas y «Volver arriba» ya tiene su lugar entre los flotantes.
async function listaLista(page: Page): Promise<void> {
  await expect(filas(page).first()).toBeVisible()
  await expect(page.locator('[data-flotantes] button[aria-label="Volver arriba"]')).toHaveCount(1)
}

async function afirmarLaBarraPegada(page: Page): Promise<void> {
  const linea = await bajoLaBarraSuperior(page)
  await expect
    .poll(async () => Math.abs((await caja(barra(page))).y - linea))
    .toBeLessThanOrEqual(1)
}

// En escritorio, lo que cuelga de la barra: la cabecera de la tabla y el panel de filtros, pegados justo debajo.
async function afirmarLoQueCuelga(page: Page): Promise<void> {
  const deLaBarra = await caja(barra(page))
  const linea = deLaBarra.y + deLaBarra.height
  const cabecera = aLaVista(page.locator('main thead th')).first()
  if ((await cabecera.count()) > 0) {
    await expect.poll(async () => Math.abs((await caja(cabecera)).y - linea)).toBeLessThanOrEqual(2)
    // Y encima de las filas: en su lugar de la pantalla está ella.
    expect(
      await cabecera.evaluate((th) => {
        const c = th.getBoundingClientRect()
        const arriba = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2)
        return arriba !== null && th.contains(arriba)
      }),
    ).toBe(true)
  }
  const panel = page.getByRole('complementary', { name: 'Filtros' })
  if (await panel.isVisible()) {
    const delPanel = await caja(panel)
    expect(Math.abs(delPanel.y - linea)).toBeLessThanOrEqual(2)
    expect(delPanel.y + delPanel.height).toBeLessThanOrEqual((page.viewportSize()?.height ?? 0) + 1)
  }
}

test('E2E en leads, vehículos, cotizaciones y repuestos la página se desplaza, la barra queda pegada y «Volver arriba» vuelve al inicio', async ({
  page,
}, info) => {
  test.setTimeout(150_000)
  await entrar(page, duena, { fresco: true })
  if (!esMovil(page)) await page.setViewportSize(ALTO_BAJO)
  for (const [i, ruta] of rutas().entries()) {
    await page.goto(ruta)
    await listaLista(page)
    const alto = page.viewportSize()?.height ?? 0
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
      `${ruta}: la página se desplaza`,
    ).toBeGreaterThan(alto * 2)
    await expect(volver(page), ruta).toBeHidden()

    await bajarA(page, alto + 40)
    await afirmarLaBarraPegada(page)
    await expect(volver(page), ruta).toBeVisible()
    if (!esMovil(page)) await afirmarLoQueCuelga(page)
    await capturar(page, info, `pegada-${String(i)}`)

    // Al final de la lista: la paginación, sin quedar debajo de los flotantes.
    await bajarDelTodo(page)
    await afirmarLaBarraPegada(page)
    expect(seCruzan(await caja(volver(page)), await caja(chat(page))), ruta).toBe(false)
    const paginas = page.getByRole('navigation', { name: 'Páginas' })
    if ((await paginas.count()) > 0) {
      await expect(paginas).toBeInViewport()
      for (const lado of await paginas.locator(':scope > *').all()) {
        expect(seCruzan(await caja(lado), await caja(volver(page))), ruta).toBe(false)
      }
    }
    await capturar(page, info, `final-${String(i)}`)

    await volver(page).click()
    await expect.poll(() => desplazado(page), { message: ruta }).toBe(0)
    await expect(barra(page)).toBeFocused()
    await expect(volver(page)).toBeHidden()
  }
})

test('E2E al volver de la ficha de un lead y al cerrar el resumen de una cotización, la fila sigue a la vista', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  if (!esMovil(page)) await page.setViewportSize(ALTO_BAJO)

  await page.goto('/leads?por=50')
  await listaLista(page)
  const enlace = aLaVista(page.locator('main a[href^="/leads/"]'))
    .filter({ hasText: 'E2E Pegajosa' })
    .nth(20)
  await enlace.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  const antes = await desplazado(page)
  expect(antes).toBeGreaterThan(0)
  await enlace.click()
  await expect(page).toHaveURL(/\/leads\/[0-9a-f-]{36}/)
  await page.goBack()
  await listaLista(page)
  await expect.poll(async () => Math.abs((await desplazado(page)) - antes)).toBeLessThanOrEqual(2)
  await expect(enlace).toBeInViewport()

  await page.goto(`/cotizaciones?origen=${origen.id}&vista=tabla&agrupar=no&por=50`)
  await listaLista(page)
  const boton = aLaVista(page.locator('main [data-abre-resumen]')).nth(20)
  await boton.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  const alAbrir = await desplazado(page)
  expect(alAbrir).toBeGreaterThan(0)
  await boton.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/cotizacion=/)
  const resumen = page.getByRole('dialog').first()
  await expect(resumen).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(resumen).toBeHidden()
  await expect(boton).toBeFocused()
  await expect(boton).toBeInViewport()
  expect(Math.abs((await desplazado(page)) - alAbrir)).toBeLessThanOrEqual(2)
})

test('E2E con el texto al 200 % en una ventana baja la barra deja de pegarse y «Volver arriba» sigue', async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  await page.setViewportSize(
    esMovil(page) ? { width: 390, height: 500 } : { width: 900, height: 480 },
  )
  await textoGrandeAlCargar(page)
  await page.goto('/leads?por=50')
  await listaLista(page)
  const deLaBarra = aLaVista(page.locator('[data-barra-pegajosa]'))
  await expect(deLaBarra).toHaveAttribute('data-barra-pegajosa', 'no')
  await bajarA(page, 2000)
  const c = await caja(barra(page)).catch(() => null)
  expect(c === null || c.y + c.height < 0).toBe(true)
  await capturar(page, info, 'sin-pegar')
  await volver(page).click()
  await expect.poll(() => desplazado(page)).toBe(0)
})
