import { expect, test, type Locator, type Page } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { celdaDeLaHoja } from './soporte/cotizar-guardar'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import { publicarLaHojaConTiposDeCambio } from './soporte/hoja-con-tipos-de-cambio'
import { publicarFormulaDeTresSumandos } from './soporte/diseno-editor'
import {
  disenoDeDosGrupos,
  disenoDeTresEnFila,
  PRECIO_CON_EL_HUECO,
  publicarLaHojaEnLaRejilla,
} from './soporte/hoja-en-rejilla'
import { capturar, sinScrollHorizontal, textoGrandeAlCargar } from './soporte/recorrido'
import { sql } from './soporte/sql'

// La hoja de cotizar en la rejilla libre (docs/UX.md › «Flujo 2 — Cotizar», 3; docs/GLOSARIO.md › «Posición (en la rejilla)» y «Orden de lectura»), en los dos
// proyectos: el hueco que deja el editor (`configuracion-hoja-rejilla-libre.spec.ts`, el mismo diseño de `soporte/hoja-en-rejilla.ts`) se respeta a 1.920 px; a
// 412 px las piezas se apilan en orden de lectura y, al 200 %, nada se encima ni desplaza la página de costado; la subasta sembrada (un diseño de antes, que se
// convierte al leerlo) dibuja «Avanzado» entre «Aduana» y «Garantía», con sus secciones de 6 columnas de a dos por fila.
test.describe.configure({ mode: 'serial' })

let duena = ''
let hoja = { id: '', nombre: '' }
let subasta = ''

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-hoja-rejilla-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Hilda Hueco' })
  hoja = await crearOrigenDeCotizar(proyecto, 'hrejilla', false)
  publicarLaHojaEnLaRejilla(hoja.id, PRECIO_CON_EL_HUECO)
  subasta = sql("select id from public.origenes where clave = 'subasta_usa'")
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const ESCRITORIO = { width: 1920, height: 1080 }
const CELULAR = { width: 412, height: 915 }
// Un píxel de redondeo entre cajas que se tocan.
const UN_PIXEL = 1

type Caja = { nombre: string; x: number; y: number; ancho: number; alto: number }

async function abrir(page: Page, origenId: string) {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/cotizaciones/nuevo?origen=${origenId}`)
  await expect(page.locator('[data-hoja]')).toBeVisible()
}

const secciones = (page: Page) => page.locator('[data-secciones]')
const seccion = (page: Page, id: string) => secciones(page).locator(`[data-seccion="${id}"]`)
// Las piezas de una sección: los hijos de su rejilla de celdas, en el orden del DOM.
const piezasDe = (lugar: Locator) => lugar.locator(':scope > div > [data-nodo]')
// Las secciones principales y el bloque «Avanzado», en el orden del DOM.
const lugaresDeLaHoja = (page: Page) =>
  secciones(page).locator(
    ':scope > div > [data-seccion], :scope > div > [data-bloque-del-avanzado]',
  )

// Las cajas de lo que hay en `lista`, con su nombre (el nodo, la sección o «avanzado»), en el orden del DOM.
const cajasDe = (lista: Locator): Promise<Caja[]> =>
  lista.evaluateAll((es) =>
    es.map((e) => {
      const r = e.getBoundingClientRect()
      const nombre = e.getAttribute('data-nodo') ?? e.getAttribute('data-seccion') ?? 'avanzado'
      return { nombre, x: r.x, y: r.y, ancho: r.width, alto: r.height }
    }),
  )

async function cajaDe(lugar: Locator): Promise<Caja> {
  const [caja] = await cajasDe(lugar)
  if (caja === undefined) throw new Error('no está')
  return caja
}

// Los pares de cajas que se encima más de un píxel.
function encimadas(cajas: readonly Caja[]): string[] {
  const seEncima = (a: Caja, b: Caja) =>
    Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x) > UN_PIXEL &&
    Math.min(a.y + a.alto, b.y + b.alto) - Math.max(a.y, b.y) > UN_PIXEL
  return cajas.flatMap((a, i) =>
    cajas.slice(i + 1).flatMap((b) => (seEncima(a, b) ? [`${a.nombre} y ${b.nombre}`] : [])),
  )
}

// Cada caja empieza donde termina la anterior o más abajo: apiladas en ese orden.
function apiladas(cajas: readonly Caja[]): boolean {
  return cajas.every((c, i) => {
    const anterior = cajas[i - 1]
    return anterior === undefined || c.y >= anterior.y + anterior.alto - UN_PIXEL
  })
}

test('R1: a 1.920 px «Precio» empieza en la mitad de «Base» y ninguna pieza ocupa la mitad izquierda de su fila', async ({
  page,
}, info) => {
  await page.setViewportSize(ESCRITORIO)
  await abrir(page, hoja.id)
  const base = seccion(page, 'base')
  const rejilla = await cajaDe(base.locator(':scope > div'))
  const precio = await cajaDe(base.locator('[data-nodo="precio"]'))
  const mitad = rejilla.x + rejilla.ancho / 2
  expect(precio.x).toBeGreaterThanOrEqual(mitad - UN_PIXEL)
  expect(Math.abs(precio.x + precio.ancho - (rejilla.x + rejilla.ancho))).toBeLessThan(2)
  // Lo demás de «Base» va debajo de la fila de «Precio» o a su derecha: la mitad izquierda, libre.
  const otras = (await cajasDe(piezasDe(base))).filter((c) => c.nombre !== 'precio')
  expect(otras.map((c) => c.nombre)).toEqual(['flete'])
  for (const c of otras) {
    expect(c.y >= precio.y + precio.alto - UN_PIXEL || c.x >= mitad - UN_PIXEL, c.nombre).toBe(true)
  }
  await capturar(page, info, 'hueco-1920')
})

test('R5: a 412 px las piezas se apilan en orden de lectura y, al 200 %, nada se encima ni desplaza de costado', async ({
  page,
}, info) => {
  await page.setViewportSize(CELULAR)
  await abrir(page, hoja.id)
  const base = seccion(page, 'base')
  // «Precio» (columna 7, fila 1) se lee antes que «Flete» (columna 1, fila 2): primero en el DOM y arriba.
  const piezas = await cajasDe(piezasDe(base))
  expect(piezas.map((c) => c.nombre)).toEqual(['precio', 'flete'])
  expect(apiladas(piezas)).toBe(true)
  expect(apiladas(await cajasDe(lugaresDeLaHoja(page)))).toBe(true)
  await capturar(page, info, 'celular-412')

  await textoGrandeAlCargar(page)
  await page.reload()
  await expect(page.locator('[data-hoja]')).toBeVisible()
  await sinScrollHorizontal(page)
  expect(encimadas(await cajasDe(lugaresDeLaHoja(page)))).toEqual([])
  for (const id of ['base', 'extras', 'resumen']) {
    expect(encimadas(await cajasDe(piezasDe(seccion(page, id)))), id).toEqual([])
  }
  await capturar(page, info, 'celular-200')
})

test('R6: la subasta sembrada, un diseño de antes, a 1.920 px: «Avanzado» entre «Aduana» y «Garantía» y las secciones de 6 columnas de a dos; a 412 px, apiladas', async ({
  page,
}, info) => {
  await page.setViewportSize(ESCRITORIO)
  await abrir(page, subasta)
  await celdaDeLaHoja(page, 'mostrar_garantia').getByRole('switch').click()
  await expect(seccion(page, 'garantia')).toBeVisible()
  const orden = ['hoja', 'cambio', 'compra', 'logistica', 'aduana', 'avanzado', 'garantia']
  const lugares = await cajasDe(lugaresDeLaHoja(page))
  expect(lugares.map((c) => c.nombre)).toEqual(orden)
  const rejilla = await cajaDe(secciones(page).locator(':scope > div'))
  const mitad = rejilla.x + rejilla.ancho / 2
  const de = (nombre: string): Caja => {
    const caja = lugares.find((c) => c.nombre === nombre)
    if (caja === undefined) throw new Error(`no está ${nombre}`)
    return caja
  }
  // Las principales, «Automáticas»: la mitad de la rejilla, a la izquierda o a la derecha; el bloque, la fila entera.
  for (const c of lugares.filter((l) => l.nombre !== 'avanzado')) {
    expect(Math.abs(c.ancho / rejilla.ancho - 0.5), c.nombre).toBeLessThan(0.03)
  }
  for (const nombre of ['cambio', 'logistica']) expect(de(nombre).x).toBeGreaterThan(mitad)
  for (const nombre of ['hoja', 'compra', 'aduana', 'garantia']) {
    expect(Math.abs(de(nombre).x - rejilla.x), nombre).toBeLessThan(2)
  }
  expect(Math.abs(de('avanzado').ancho - rejilla.ancho)).toBeLessThan(2)
  expect(apiladas([de('aduana'), de('avanzado'), de('garantia')])).toBe(true)
  expect(encimadas(lugares)).toEqual([])
  await capturar(page, info, 'subasta-1920')

  await page.setViewportSize(CELULAR)
  await expect.poll(async () => apiladas(await cajasDe(lugaresDeLaHoja(page)))).toBe(true)
  expect((await cajasDe(lugaresDeLaHoja(page))).map((c) => c.nombre)).toEqual(orden)
  await capturar(page, info, 'subasta-412')
})

test('R7: la celda de tipo de cambio ensanchada en el editor sale más ancha que su vecina de 4 columnas, a 1.920 px', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'hcambio', false)
  publicarLaHojaConTiposDeCambio(origen.id, 'ensanchada')
  await page.setViewportSize(ESCRITORIO)
  await abrir(page, origen.id)
  const cambio = seccion(page, 'cambio')
  const rejilla = await cajaDe(cambio.locator(':scope > div'))
  const oficial = await cajaDe(cambio.locator('[data-nodo="tc_oficial"]'))
  const paralelo = await cajaDe(cambio.locator('[data-nodo="paralelo"]'))
  // 6 de 12 columnas (menos medio hueco) frente a 4 de 12: la ensanchada se lleva casi la mitad de la rejilla.
  expect(oficial.ancho / rejilla.ancho).toBeGreaterThan(0.45)
  expect(oficial.ancho / rejilla.ancho).toBeLessThan(0.5)
  expect(oficial.ancho).toBeGreaterThan(paralelo.ancho * 1.3)
  await capturar(page, info, 'tipo-de-cambio-ensanchado')
})

// La alineación de la sección (docs/GLOSARIO.md › «Alineación (de la sección)»): «Extras» con las piezas abajo, junto a «Base» (más alta), pega «Aduana» a su
// borde de abajo a 1.920 px; a 412 px las secciones se apilan y no hay hueco: «Aduana» queda donde quedaría arriba, como «Total» en «Resumen».
test('R8: «Extras» con las piezas abajo: a 1.920 px «Aduana» abajo y «Resumen» arriba; a 412 px, igual que arriba', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'habajo', false)
  publicarFormulaDeTresSumandos(origen.id, disenoDeTresEnFila('extras'))
  await page.setViewportSize(ESCRITORIO)
  await abrir(page, origen.id)
  const caja = (id: string) =>
    cajaDe(secciones(page).locator(`[data-seccion="${id}"], [data-nodo="${id}"]`))
  const [base, extras, resumen, precio, flete, aduana, total] = await Promise.all([
    caja('base'),
    caja('extras'),
    caja('resumen'),
    caja('precio'),
    caja('flete'),
    caja('aduana'),
    caja('total'),
  ])
  const abajo = (c: Caja) => c.y + c.alto
  expect(Math.abs(abajo(aduana) - abajo(flete))).toBeLessThanOrEqual(UN_PIXEL)
  expect(Math.abs(extras.alto - base.alto)).toBeLessThanOrEqual(UN_PIXEL)
  expect(Math.abs(total.y - precio.y)).toBeLessThanOrEqual(UN_PIXEL)
  expect(resumen.alto).toBeLessThan(base.alto - UN_PIXEL)
  await capturar(page, info, 'abajo-1920')

  await page.setViewportSize(CELULAR)
  await expect.poll(async () => apiladas(await cajasDe(lugaresDeLaHoja(page)))).toBe(true)
  const [extrasApilada, resumenApilada, aduanaApilada, totalApilada] = await Promise.all([
    caja('extras'),
    caja('resumen'),
    caja('aduana'),
    caja('total'),
  ])
  // Lo mismo desde el borde de arriba de su sección y hasta el de abajo: sin hueco que repartir.
  expect(
    Math.abs(aduanaApilada.y - extrasApilada.y - (totalApilada.y - resumenApilada.y)),
  ).toBeLessThanOrEqual(UN_PIXEL)
  expect(
    Math.abs(
      abajo(extrasApilada) - abajo(aduanaApilada) - (abajo(resumenApilada) - abajo(totalApilada)),
    ),
  ).toBeLessThanOrEqual(UN_PIXEL)
  await capturar(page, info, 'abajo-412')
})

// La alineación de la pieza: «Extras» con «Aduana» arriba y «Flete» abajo, junto a «Base» (más alta): a 1.920 px, una en cada borde con el hueco en medio, y el
// DOM y el Tab van primero por la de arriba aunque «Flete» sea la fila 1; a 412 px, apiladas en ese orden y sin hueco.
test('R9: «Extras» con «Aduana» arriba y «Flete» abajo: a 1.920 px el hueco queda en medio y el Tab va en ese orden; a 412 px, apiladas sin hueco', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'hgrupos', false)
  publicarFormulaDeTresSumandos(origen.id, disenoDeDosGrupos('abajo'))
  await page.setViewportSize(ESCRITORIO)
  await abrir(page, origen.id)
  const extras = seccion(page, 'extras')
  const celdas = async () => {
    const [aduana, flete] = await cajasDe(piezasDe(extras))
    if (aduana === undefined || flete === undefined) throw new Error('faltan las de «Extras»')
    return { aduana, flete, hueco: flete.y - (aduana.y + aduana.alto) }
  }
  const { aduana, flete, hueco } = await celdas()
  expect([aduana.nombre, flete.nombre]).toEqual(['aduana', 'flete'])
  const precio = await cajaDe(celdaDeLaHoja(page, 'precio'))
  const total = await cajaDe(celdaDeLaHoja(page, 'total'))
  expect(Math.abs(aduana.y - precio.y)).toBeLessThanOrEqual(UN_PIXEL)
  expect(Math.abs(flete.y + flete.alto - (total.y + total.alto))).toBeLessThanOrEqual(UN_PIXEL)
  expect(hueco).toBeGreaterThan(aduana.alto)
  await capturar(page, info, 'dos-grupos-1920')

  // Del monto de «Aduana», el primer Tab que sale de su celda llega a «Flete».
  await celdaDeLaHoja(page, 'aduana').locator('[data-parada="0"]').focus()
  const enfocada = () =>
    page.evaluate(() => document.activeElement?.closest('[data-nodo]')?.getAttribute('data-nodo'))
  await expect.poll(enfocada).toBe('aduana')
  for (let i = 0; i < 4 && (await enfocada()) === 'aduana'; i++) await page.keyboard.press('Tab')
  expect(await enfocada()).toBe('flete')

  await page.setViewportSize(CELULAR)
  await expect.poll(async () => apiladas(await cajasDe(lugaresDeLaHoja(page)))).toBe(true)
  // La separación de siempre entre dos celdas (0,75 rem), y nada más.
  await expect.poll(async () => (await celdas()).hueco).toBeLessThanOrEqual(12 + UN_PIXEL)
  const apiladasEnOrden = await cajasDe(piezasDe(extras))
  expect(apiladasEnOrden.map((c) => c.nombre)).toEqual(['aduana', 'flete'])
  expect(apiladas(apiladasEnOrden)).toBe(true)
  await capturar(page, info, 'dos-grupos-412')
})
