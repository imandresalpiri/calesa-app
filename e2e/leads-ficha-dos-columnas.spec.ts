import { expect, test, type Locator, type Page } from './soporte/prueba'
import { formatearNumero } from '../src/shared/lib/formato'
import { entrar } from './soporte/alta'
import { idDe } from './soporte/leads'
import { esMovil } from './soporte/inventario'
import {
  cabeceraDeLaFicha,
  esperarFichaHidratada,
  irAFicha,
  tituloDeLaFicha,
} from './soporte/leads-ficha'
import { leadCompleto, limpiarLeadsCompletos } from './soporte/leads-ficha-completa'
import { prepararListado, type TerrenoDelListado } from './soporte/leads-listado'
import { compartirCon, drawerDeTodos, verTodosLosSeguimientos } from './soporte/leads-seguimientos'
import { PRESUPUESTO_DE_LA_FICHA_EN_KB } from './soporte/presupuestos'
import { capturar } from './soporte/recorrido'

// La ficha del lead en dos columnas (T33): todo a la vista sin un clic (sin pestañas ni acordeones), el índice que salta a cada bloque y
// marca el actual, los enlaces de siempre (`?seccion=`, `?panel=`) que llevan a su bloque o abren lo suyo, la forma en escritorio (dos
// columnas, los bloques a la izquierda y más anchos) y en el celular (una, en el orden del índice), «Ver todos» y el documento de la ficha entera: igual con 10 que con 1.000.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado
const MARCA = 'E2E 2col'

test.beforeAll(async ({}, info) => {
  test.setTimeout(180_000)
  t = await prepararListado(`${info.project.name}-2col`)
})

test.afterAll(async () => {
  await limpiarLeadsCompletos(t, MARCA)
})

let completo: Awaited<ReturnType<typeof leadCompleto>>

const indice = (page: Page): Locator => page.getByRole('navigation', { name: 'Índice de la ficha' })
const titulo = (page: Page, nombre: string): Locator =>
  page.getByRole('heading', { name: nombre, exact: true, level: 2 })
const BLOQUES = [
  ['Seguimiento', 'Seguimiento'],
  ['Cotizaciones', 'Cotizaciones'],
  ['Vehículos', 'Vehículos'],
  ['Oportunidades', 'Oportunidades'],
] as const

test('todo a la vista sin un clic: la izquierda, el índice y los cuatro bloques; sin pestañas ni acordeones', async ({
  page,
}, info) => {
  test.setTimeout(90_000)
  completo = await leadCompleto(t, MARCA, `Completo ${info.project.name}`, 10)
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await expect(tituloDeLaFicha(page, completo.nombre)).toBeVisible()
  for (const nombre of ['Datos', 'Quién lo tiene', 'Acceso al portal']) {
    await expect(titulo(page, nombre)).toBeAttached()
  }
  await expect(indice(page).getByRole('link')).toHaveText(BLOQUES.map(([etiqueta]) => etiqueta))
  for (const [, nombre] of BLOQUES) {
    await titulo(page, nombre).scrollIntoViewIfNeeded()
    await expect(titulo(page, nombre)).toBeVisible()
  }
  // Lo que hay en cada uno, sin abrir nada: los 3 últimos seguimientos, los vínculos y el portal.
  await expect(
    page.getByRole('region', { name: 'Seguimientos', exact: true }).getByRole('article'),
  ).toHaveCount(3)
  await expect(verTodosLosSeguimientos(page)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Vinculado', exact: true })).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Acceso al portal' }).getByText(/^Tiene acceso desde /),
  ).toBeVisible()
  await expect(page.locator('main details')).toHaveCount(0)
  await expect(page.getByRole('tablist')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Secciones del lead' })).toHaveCount(0)
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
  await capturar(page, info, 'ficha-dos-columnas')
})

test('el índice salta a cada bloque: su título queda enfocado y a la vista, y su enlace marcado', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  for (const [etiqueta, nombre] of BLOQUES) {
    const enlace = indice(page).getByRole('link', { name: etiqueta })
    await enlace.click()
    await expect(titulo(page, nombre)).toBeFocused()
    await expect(titulo(page, nombre)).toBeInViewport()
    await expect(enlace).toHaveAttribute('aria-current', 'location')
    // El índice sigue a la vista (pegajoso) y la página no se ensancha.
    await expect(indice(page)).toBeInViewport()
  }
})

test('los enlaces de siempre: `?seccion=` lleva a su bloque y `?panel=` abre lo suyo', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  const casos = [
    ['seguimientos', 'Seguimiento'],
    ['vehiculos', 'Vehículos'],
    ['oportunidades', 'Oportunidades'],
    ['portal', 'Acceso al portal'],
  ] as const
  for (const [seccion, nombre] of casos) {
    await irAFicha(page, completo.id, `?seccion=${seccion}`)
    await expect(titulo(page, nombre)).toBeFocused()
    await expect(titulo(page, nombre)).toBeInViewport()
  }
  await irAFicha(page, completo.id, '?seccion=seguimientos&panel=anotar-seguimiento')
  await expect(page.getByRole('dialog', { name: 'Anotar seguimiento' })).toBeVisible()
})

test('la forma: en escritorio, los bloques a la izquierda (más anchos) y «Datos» a la derecha; en el celular, una columna en el orden del índice', async ({
  page,
}, info) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  const caja = async (localizador: Locator) => {
    const medida = await localizador.boundingBox()
    if (!medida) {
      throw new Error('sin caja')
    }
    return medida
  }
  const datos = await caja(titulo(page, 'Datos'))
  const seguimientos = await caja(titulo(page, 'Seguimiento'))
  if (esMovil(page)) {
    const orden = [
      page.getByRole('heading', { level: 1 }),
      titulo(page, 'Datos'),
      titulo(page, 'Acceso al portal'),
      indice(page),
      ...BLOQUES.map(([, nombre]) => titulo(page, nombre)),
    ]
    const alturas: number[] = []
    for (const localizador of orden) {
      const medida = await localizador.evaluate(
        (e) => e.getBoundingClientRect().top + window.scrollY,
      )
      alturas.push(medida)
    }
    expect(alturas).toEqual([...alturas].sort((a, b) => a - b))
    await capturar(page, info, 'ficha-celular')
  } else {
    // «Seguimiento» a la izquierda de «Datos», en la misma franja de arriba.
    expect(seguimientos.x + seguimientos.width).toBeLessThanOrEqual(datos.x)
    expect(Math.abs(datos.y - seguimientos.y)).toBeLessThan(400)
    // Y la columna de los bloques, más ancha que la de los datos (3/5 y 2/5).
    const bloques = await caja(page.locator('[data-columna-de-ficha="principal"]'))
    const lateral = await caja(page.locator('[data-columna-de-ficha="lateral"]'))
    expect(bloques.x + bloques.width).toBeLessThanOrEqual(lateral.x)
    expect(bloques.width).toBeGreaterThan(lateral.width * 1.2)
  }
  // Ninguna de las dos formas ensancha la página.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
})

test('la franja de arriba, a todo el ancho: el nombre, su número y el «⋯» quedan arriba de las dos columnas; el «⋯» abre «Editar lead»', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  const caja = async (localizador: Locator) => {
    const medida = await localizador.boundingBox()
    if (!medida) {
      throw new Error('sin caja')
    }
    return medida
  }
  const nombre = await caja(tituloDeLaFicha(page, completo.nombre))
  const menuDelLead = page.getByRole('button', { name: `Más acciones de ${completo.nombre}` })
  const menu = await caja(menuDelLead)
  const bloques = await caja(page.locator('[data-columna-de-ficha="principal"]'))
  const lateral = await caja(page.locator('[data-columna-de-ficha="lateral"]'))
  // Arriba de las dos columnas, en cualquier forma.
  expect(nombre.y + nombre.height).toBeLessThanOrEqual(Math.min(bloques.y, lateral.y) + 1)
  expect(menu.y).toBeLessThan(Math.min(bloques.y, lateral.y))
  if (!esMovil(page)) {
    // El «⋯» en el borde derecho de la franja, sobre la columna de la derecha; las columnas no lo tapan.
    expect(menu.x).toBeGreaterThan(lateral.x)
    expect(menu.x + menu.width).toBeLessThanOrEqual(lateral.x + lateral.width + 16)
  }
  await menuDelLead.click()
  await page.getByRole('menuitem', { name: 'Editar lead' }).click()
  await expect(page.getByRole('dialog', { name: /^Editar / })).toBeVisible()
})

// La forma de una tarjeta: fondo, borde, radio y relleno.
const formaDeTarjeta = (lugar: Locator) =>
  lugar.evaluate((e) => {
    const s = getComputedStyle(e)
    const { backgroundColor, borderTopWidth, borderTopStyle, borderTopColor } = s
    const { borderTopLeftRadius, paddingTop, paddingLeft } = s
    return {
      backgroundColor,
      borderTopWidth,
      borderTopStyle,
      borderTopColor,
      borderTopLeftRadius,
      paddingTop,
      paddingLeft,
    }
  })

// El botón de la cabecera de cada bloque de la izquierda.
const botonesDeLosBloques = (page: Page): Locator[] => [
  page.getByRole('button', { name: 'Seguimiento: anotar o agendar' }),
  page
    .getByRole('region', { name: 'Cotizaciones', exact: true })
    .getByRole('link', { name: 'Cotizar', exact: true }),
  page.getByRole('button', { name: 'Vincular o marcar', exact: true }),
  page.getByRole('button', { name: 'Nueva oportunidad' }),
]

const bloquesDeLaIzquierda = (page: Page): Locator =>
  page.locator('[data-columna-de-ficha="principal"] > [data-bloque-de-ficha]')

// El alto de la cabecera de cada bloque, por su título.
async function altosDeLasCabeceras(page: Page): Promise<Record<string, number>> {
  const cabeceras = await bloquesDeLaIzquierda(page).locator('[data-cabecera-de-bloque]').all()
  const altos: Record<string, number> = {}
  for (const cabecera of cabeceras) {
    const nombre = await cabecera.getByRole('heading', { level: 2 }).innerText()
    altos[nombre] = (await cabecera.boundingBox())?.height ?? 0
  }
  return altos
}

test('la franja y los cuatro bloques son la tarjeta de «Datos», cada uno con su botón principal y su pastilla', async ({
  page,
}, info) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  const datos = await formaDeTarjeta(page.locator('[data-columna-de-ficha="lateral"]'))
  expect(datos.borderTopWidth).not.toBe('0px')
  expect(await formaDeTarjeta(cabeceraDeLaFicha(page))).toEqual(datos)
  const bloques = bloquesDeLaIzquierda(page)
  await expect(bloques).toHaveCount(BLOQUES.length)
  for (const bloque of await bloques.all()) {
    expect(await formaDeTarjeta(bloque)).toEqual(datos)
  }
  for (const boton of botonesDeLosBloques(page)) {
    await boton.scrollIntoViewIfNeeded()
    await expect(boton).toBeVisible()
    await expect(boton).toHaveClass(/(^|\s)bg-primary(\s|$)/)
    await expect(boton.locator('svg')).toHaveCount(1)
  }
  await expect(botonesDeLosBloques(page)[0]!).toHaveText('Seguimiento')
  await expect(bloques.first().locator('[data-contador-de-bloque]')).toHaveText('10')
  await capturar(page, info, 'ficha-bloques')
})

test('sin `leads.editar` no hay botones de escritura y cada cabecera mide lo mismo', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  await expect(botonesDeLosBloques(page)[3]!).toBeVisible()
  const conBotones = await altosDeLasCabeceras(page)
  // En su cartera, sólo con `leads.ver`.
  const { sinCrear, duena } = t.personas
  await compartirCon(completo.id, await idDe(sinCrear), await idDe(duena))
  await page.context().clearCookies()
  await entrar(page, sinCrear)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  await expect(titulo(page, 'Oportunidades')).toBeAttached()
  for (const boton of botonesDeLosBloques(page)) {
    await expect(boton).toHaveCount(0)
  }
  await expect
    .poll(async () => {
      const sinBotones = await altosDeLasCabeceras(page)
      return Object.entries(sinBotones).filter(([nombre, alto]) => alto !== conBotones[nombre])
    })
    .toEqual([])
})

test('«Ver todos» abre la línea completa en su drawer (`?todos=`) y Esc lo cierra', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, completo.id)
  await esperarFichaHidratada(page)
  await verTodosLosSeguimientos(page).click()
  await expect(page).toHaveURL(/todos=seguimientos/)
  const drawer = drawerDeTodos(page)
  await expect(drawer.getByRole('article')).toHaveCount(10)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page).not.toHaveURL(/todos=/)
  await expect(verTodosLosSeguimientos(page)).toBeFocused()
})

test('el documento de la ficha entera pesa lo mismo con 10 que con 1.000 seguimientos, recordatorios y oportunidades', async ({
  page,
}, info) => {
  test.setTimeout(120_000)
  const conMil = await leadCompleto(t, MARCA, `Mil ${info.project.name}`, 1000)
  await entrar(page, t.personas.duena)
  const documento = async (ruta: string) =>
    ((await (await page.goto(ruta))?.body())?.length ?? 0) as number
  const base = await documento('/perfil')
  const deDiez = (await documento(`/leads/${completo.id}`)) - base
  const deMil = (await documento(`/leads/${conMil.id}`)) - base
  const kb = (bytes: number) => formatearNumero(bytes / 1024, { decimales: 1 })
  const resumen = `la ficha entera aporta ${kb(deDiez)} KB con 10 y ${kb(deMil)} KB con 1.000 (presupuesto ${String(PRESUPUESTO_DE_LA_FICHA_EN_KB)})`
  console.warn(`[ficha entera] ${info.project.name}: ${resumen}`)
  info.annotations.push({ type: 'KB de la ficha entera', description: resumen })
  expect(deDiez).toBeLessThan(PRESUPUESTO_DE_LA_FICHA_EN_KB * 1024)
  expect(deMil).toBeLessThanOrEqual(deDiez + 2 * 1024)
})
