import { expect, test, type Page, type TestInfo } from './soporte/prueba'
import { abrirBanco, BANCO_DE_XCELL, RUTA_DEL_BANCO_DE_XCELL } from './soporte/banco'
import { capturar, sinScrollHorizontal, sinTextoCortado } from './soporte/recorrido'
import {
  accionesFueraDeLaLinea,
  altos,
  entradaIgualALaCelda,
  haceHex,
  problemasDeCaja,
  rotuloEnElBorde,
  unSoloAlto,
} from './soporte/xcell-cajas'
import { contraste } from '../src/shared/lib/color'

// La XCell sola (4.12-1), vestida con los estilos reales de la app, en claro y en oscuro, con el texto al 100 y al 200 %, a 412 y a 1.280 px
// (los dos proyectos). Se afirma lo medible: la etiqueta se parte y no se corta, ninguna caja se encima ni se sale, el orden visual es el
// del DOM, los objetivos táctiles miden 44 px, todas las celdas miden un mismo alto de una línea en todo estado, la entrada ocupa toda la celda
// sin mover nada, el valor no lleva caja en reposo, el «modificado» no se confunde con el foco, y los tonos llegan en los dos temas con contraste AA. Las capturas son para lo que se juzga mirando. El banco no es una ruta: `e2e/soporte/banco.ts`.

type Tema = 'claro' | 'oscuro'
type Zoom = '100' | '200'
const COMBINACIONES: { tema: Tema; zoom: Zoom }[] = [
  { tema: 'claro', zoom: '100' },
  { tema: 'claro', zoom: '200' },
  { tema: 'oscuro', zoom: '100' },
  { tema: 'oscuro', zoom: '200' },
]

const abrir = (page: Page, opciones: Parameters<typeof abrirBanco>[3]) =>
  abrirBanco(page, BANCO_DE_XCELL, RUTA_DEL_BANCO_DE_XCELL, opciones)

const enElCelular = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768

// En el celular, todo lo que se toca mide 44 px en px (con el texto al 200 % también: no crece con rem pero tampoco achica).
async function objetivosTactiles(page: Page): Promise<void> {
  if (!enElCelular(page)) return
  const chicos = await page.evaluate(() =>
    [...document.querySelectorAll('[data-xcell] [data-parada]')]
      .map((e) => ({
        n: e.getAttribute('aria-label') ?? e.textContent.trim(),
        c: e.getBoundingClientRect(),
      }))
      .filter(({ c }) => Math.round(c.height) < 44 || Math.round(c.width) < 44)
      .map(({ n, c }) => `«${n}» ${String(Math.round(c.width))}×${String(Math.round(c.height))}`),
  )
  expect(chicos, 'objetivos táctiles de menos de 44 px').toEqual([])
}

const COLORES_DE_TONO: Record<
  Tema,
  Record<string, { fondo: string; borde: string; tinta: string }>
> = {
  claro: {
    amarillo: { fondo: '#fff7d6', borde: '#e9d27a', tinta: '#1b2130' },
    verde: { fondo: '#e6f6ee', borde: '#8fd3b0', tinta: '#1b2130' },
    naranja: { fondo: '#ffe9d6', borde: '#f0b27a', tinta: '#1b2130' },
    neutro: { fondo: '#ffffff', borde: '#8a8f9b', tinta: '#1b2130' },
  },
  oscuro: {
    amarillo: { fondo: '#3e3f3c', borde: '#797251', tinta: '#f2f4f8' },
    verde: { fondo: '#2d3c42', borde: '#50726a', tinta: '#f2f4f8' },
    naranja: { fondo: '#3f3a3c', borde: '#876b55', tinta: '#f2f4f8' },
    neutro: { fondo: '#1d2330', borde: '#6c7482', tinta: '#f2f4f8' },
  },
}
const CASO_DE_TONO = {
  amarillo: 'tono-amarillo',
  verde: 'tono-verde',
  naranja: 'tono-naranja',
  neutro: 'tono-desconocido',
} as const

// El tono llega a la celda en este tema (claro u oscuro) y, desconocido, cae a un neutro; la tinta se lee sobre el fondo (AA) en todas.
async function tonosYContraste(page: Page, tema: Tema): Promise<void> {
  for (const [tono, caso] of Object.entries(CASO_DE_TONO)) {
    const celda = page.locator(`[data-caso="${caso}"] [data-xcell]`)
    const leido = await celda.evaluate((e) => {
      const s = getComputedStyle(e)
      return { fondo: s.backgroundColor, borde: s.borderTopColor, tinta: s.color }
    })
    const esperado = COLORES_DE_TONO[tema][tono]
    expect(
      { fondo: haceHex(leido.fondo), borde: haceHex(leido.borde), tinta: haceHex(leido.tinta) },
      `tono ${tono} en ${tema}`,
    ).toEqual(esperado)
    expect(
      contraste(haceHex(leido.tinta), haceHex(leido.fondo)),
      `contraste del tono ${tono}`,
    ).toBeGreaterThanOrEqual(4.5)
  }
}

// El «modificado» es un anillo INTERIOR de la celda; el foco, un contorno EXTERIOR de la celda y de otro color: se ven los dos a la vez y no se
// confunden. El valor no lleva caja propia, tampoco con el foco.
async function anilloDistintoDelFoco(page: Page): Promise<void> {
  const leer = (caso: string, selector: string) =>
    page.locator(`[data-caso="${caso}"] ${selector}`).evaluate((e) => {
      const s = getComputedStyle(e)
      return {
        sombra: s.boxShadow,
        estilo: s.outlineStyle,
        ancho: s.outlineWidth,
        separacion: s.outlineOffset,
        color: s.outlineColor,
      }
    })
  const celda = (caso: string) => leer(caso, '[data-xcell]')
  const valor = (caso: string) => leer(caso, '[data-parada="0"]')
  expect((await celda('normal')).sombra).not.toContain('inset')
  expect((await celda('sugerido')).sombra).not.toContain('inset')
  const reposo = await celda('modificado')
  expect(reposo.sombra, 'el modificado lleva su anillo interior en la celda').toContain('inset')
  expect(reposo.estilo).toBe('none')
  expect((await valor('modificado')).sombra, 'el valor no lleva anillo').toBe('none')
  // Con el foco por teclado (:focus-visible): el contorno de afuera aparece en la celda y el anillo de adentro sigue.
  await page.locator('[data-caso="sugerido"] [data-parada="0"]').focus()
  await page.keyboard.press('Tab')
  const conFoco = await celda('modificado')
  expect(conFoco).toMatchObject({ estilo: 'solid', ancho: '2px', separacion: '2px' })
  expect(conFoco.sombra, 'el anillo interior sigue con el foco').toContain('inset')
  expect(await valor('modificado'), 'el valor enfocado no lleva caja').toMatchObject({
    sombra: 'none',
    estilo: 'none',
  })
  const primario = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--color-primario-ink').trim(),
  )
  expect(haceHex(conFoco.color), 'el contorno del foco es el -ink del color primario').toBe(
    primario.toLowerCase(),
  )
  // Un indicador de foco se ve contra lo que tiene alrededor (WCAG 1.4.11, 3:1) en los dos temas.
  const fondo = await page
    .locator('[data-caso="modificado"] [data-xcell]')
    .evaluate((e) => getComputedStyle(e).backgroundColor)
  expect(
    contraste(haceHex(conFoco.color), haceHex(fondo)),
    'contraste del contorno de foco',
  ).toBeGreaterThanOrEqual(3)
  expect(conFoco.sombra, 'el anillo no es del color del foco').not.toContain(haceHex(conFoco.color))
}

// Las capturas, a la vista de quien las mira: la hoja entera por tramos del alto de la pantalla.
async function capturarTramos(page: Page, info: TestInfo, nombre: string): Promise<void> {
  const alto = await page.evaluate(() => document.documentElement.scrollHeight)
  const vista = page.viewportSize()?.height ?? 720
  for (let y = 0, n = 1; y < alto; y += vista - 40, n++) {
    await page.evaluate((arriba) => {
      window.scrollTo(0, arriba)
    }, y)
    await capturar(page, info, `${nombre}-${String(n)}`)
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
}

// 4.12-2: la celda más cargada (par modificado con error, ayuda, ⚙ y ↺) con el foco en cada acción, para verlo y medirlo: las tres a la vista
// con su nombre, ninguna encimada, y el contorno del foco no tapa a la de al lado.
async function accionesConFoco(page: Page, info: TestInfo, nombre: string): Promise<void> {
  const celda = page.locator('[data-caso="todas-las-acciones"]')
  await celda.scrollIntoViewIfNeeded()
  await celda.locator('[data-parada="0"]').focus()
  // Las flechas recorren 0 · 1 · ⚙ (11) · ayuda (12) · ↺ (13), el orden de V1.
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
  await expect(celda.locator('[data-parada="13"]')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(celda.locator('[data-parada="12"]')).toBeFocused()
  await expect(celda.locator('[data-parada="12"]')).toHaveAttribute('aria-label', /^Ayuda de /)
  await expect(celda.locator('[data-parada="11"]')).toHaveAttribute(
    'aria-label',
    /^Cambiar el valor por defecto de /,
  )
  expect(await problemasDeCaja(page)).toEqual([])
  await capturar(page, info, `${nombre}-acciones-con-foco`)
  await celda.locator('[data-parada="0"]').focus()
}

for (const { tema, zoom } of COMBINACIONES) {
  test(`la celda en ${tema}, con el texto al ${zoom} %`, async ({ page }, info) => {
    await abrir(page, { tema, zoom })
    await expect(page.locator('[data-xcell]')).toHaveCount(22)
    await sinScrollHorizontal(page)
    await sinTextoCortado(page.locator('#banco'))
    expect(await problemasDeCaja(page)).toEqual([])
    await objetivosTactiles(page)
    await tonosYContraste(page, tema)
    await anilloDistintoDelFoco(page)
    await capturarTramos(page, info, `${tema}-${zoom}`)
    await accionesConFoco(page, info, `${tema}-${zoom}`)
    const antes = await altos(page)
    unSoloAlto(antes, 'en reposo')
    expect(await accionesFueraDeLaLinea(page)).toEqual([])
    await entradaIgualALaCelda(page, 'normal', 0)
    expect(await altos(page), 'editando').toEqual(antes)
    await page.locator('[data-caso="normal"]').scrollIntoViewIfNeeded()
    await capturar(page, info, `${tema}-${zoom}-editando`)
    await page.keyboard.press('Escape')
    expect(await altos(page), 'tras cancelar').toEqual(antes)
    await entradaIgualALaCelda(page, 'normal', 0)
    await page.keyboard.type('98765,4')
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-caso="normal"] input')).toHaveCount(0)
    expect(await altos(page), 'tras confirmar').toEqual(antes)
    await entradaIgualALaCelda(page, 'par-modificado', 1)
    await page.keyboard.type('abc')
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-caso="par-modificado"] [role="alert"]')).toBeVisible()
    expect(await altos(page), 'con el aviso de lo tipeado').toEqual(antes)
    await rotuloEnElBorde(page.locator('[data-caso="par-modificado"] [data-xcell]'))
    expect(await problemasDeCaja(page)).toEqual([])
    await page.locator('[data-caso="par-modificado"]').scrollIntoViewIfNeeded()
    await capturar(page, info, `${tema}-${zoom}-editando-con-error`)
    await entradaIgualALaCelda(page, 'todas-las-acciones', 0)
    expect(await altos(page), 'editando la más cargada').toEqual(antes)
    expect(await problemasDeCaja(page)).toEqual([])
    await page.locator('[data-caso="todas-las-acciones"]').scrollIntoViewIfNeeded()
    await capturar(page, info, `${tema}-${zoom}-editando-todas-las-acciones`)
    await entradaIgualALaCelda(page, 'error', 0)
    expect(await altos(page), 'editando con el error').toEqual(antes)
    await sinScrollHorizontal(page)
    await ladoBloqueadoSinCaja(page)
  })
}

// Un tamaño más chico: con el relleno mínimo y la letra muy chica de una sección, la celda es más baja que con el relleno de siempre (la de V1) y sigue
// de un solo alto con y sin acciones, en una línea, y con la edición en toda la celda.
test('con el relleno mínimo y la letra muy chica la celda es más baja y de un solo alto', async ({
  page,
}) => {
  await abrir(page, {})
  const comoda = await altos(page)
  await abrir(page, { aspecto: 'minimo' })
  const minima = await altos(page)
  unSoloAlto(minima, 'con el relleno mínimo')
  for (const caso of ['normal', 'todas-las-acciones']) {
    expect(minima[caso], `${caso}: más baja que con el relleno de siempre`).toBeLessThan(
      comoda[caso] ?? 0,
    )
  }
  expect(await problemasDeCaja(page)).toEqual([])
  expect(await accionesFueraDeLaLinea(page)).toEqual([])
  await objetivosTactiles(page)
  await entradaIgualALaCelda(page, 'todas-las-acciones', 0)
  expect(await altos(page), 'editando').toEqual(minima)
})

// 4.13-3c (P3): con un solo lado del par bloqueado, ese lado va sin caja (ni borde ni fondo propios: lo dice su candado); con la celda entera
// bloqueada, la celda lleva el borde discontinuo.
async function ladoBloqueadoSinCaja(page: Page): Promise<void> {
  const estilo = (caso: string, selector: string) =>
    page.locator(`[data-caso="${caso}"] ${selector}`).evaluate((e) => {
      const s = getComputedStyle(e)
      return { borde: s.borderTopStyle, ancho: s.borderTopWidth, fondo: s.backgroundColor }
    })
  expect(await estilo('par-con-un-lado-bloqueado', '[data-parada="0"]')).toMatchObject({
    ancho: '0px',
    fondo: 'rgba(0, 0, 0, 0)',
  })
  expect((await estilo('par-con-un-lado-bloqueado', '[data-xcell]')).borde).not.toBe('dashed')
  expect((await estilo('deshabilitado-con-acciones', '[data-xcell]')).borde).toBe('dashed')
  expect((await estilo('deshabilitado-con-acciones', '[data-parada="0"]')).ancho).toBe('0px')
}

// Lo que el navegador le entrega a un lector de pantalla: el árbol de accesibilidad de verdad (CDP), no `ariaSnapshot()`, que se arma
// desde el DOM y lee `input.value` aunque el campo sea de contraseña. Devuelve el valor de cada cuadro de texto con ese nombre.
async function valoresEnElArbol(page: Page, nombre: string): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page)
  const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as {
    nodes: { role?: { value?: string }; name?: { value?: string }; value?: { value?: unknown } }[]
  }
  await cdp.detach()
  return nodes
    .filter((n) => n.role?.value === 'textbox' && n.name?.value === nombre)
    .map((n) => String(n.value?.value ?? ''))
}

test('Modo Live: el número sin símbolo, sin contraseña; encenderlo a mitad de una edición no la toca', async ({
  page,
}) => {
  await abrir(page, { live: true })
  const boton = page.locator('[data-caso="normal"] [data-parada="0"]')
  expect(await boton.getAttribute('aria-labelledby'), 'el valor sin editar').not.toBeNull()
  await expect(boton.locator('[data-monto-sin-moneda]')).toBeVisible()
  await expect(boton.locator('[data-monto-valor]')).toBeHidden()
  await expect(boton.locator('[data-monto-sin-moneda]')).toHaveText(/^-?[\d.,]+$/)
  await boton.focus()
  await page.keyboard.press('Enter')
  const entrada = page.locator('[data-caso="normal"] input')
  await expect(entrada).toBeVisible()
  await expect(entrada).toHaveAttribute('type', 'text')
  expect(await valoresEnElArbol(page, 'Fees')).toEqual(['1234,567'])
  // Se apaga y se vuelve a encender el modo mientras se edita: lo tipeado y el foco siguen.
  await entrada.press('End')
  await page.keyboard.type('8')
  await page.evaluate(() => document.documentElement.classList.toggle('live'))
  await page.evaluate(() => document.documentElement.classList.toggle('live'))
  await expect(entrada).toBeFocused()
  await expect(entrada).toHaveValue('1234,5678')
  await expect(entrada).toHaveAttribute('type', 'text')
})

test('sin el Modo Live la entrada es un cuadro de texto con su valor a la vista del lector', async ({
  page,
}) => {
  await abrir(page, {})
  await page.locator('[data-caso="normal"] [data-parada="0"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-caso="normal"] input')).toHaveAttribute('type', 'text')
  expect(await valoresEnElArbol(page, 'Fees')).toEqual(['1234,567'])
})
