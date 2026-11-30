// Lo que mide `e2e/compartir-presupuesto-de-tiempo.spec.ts` (`docs/RENDIMIENTO.md` › «Imagen de la tarjeta»): cuánto tarda una vista previa desde el clic hasta
// la imagen dibujada, con su desglose por la red (el código, los datos, la imagen con su `Server-Timing`, las fuentes, las fotos y el logo; lo que queda tras el
// último recurso es dibujar), en un contexto nuevo por muestra (en frío: la caché HTTP y la memoria de los módulos vacías), y si dos imágenes son la misma
// píxel a píxel. Es la excepción a «sin cronómetros»: la persona pidió un tope en segundos; por eso la mediana de cinco en frío y una muestra de calentamiento.
import sharp from 'sharp'
import type { Browser, BrowserContext, Locator, Page, TestInfo } from '@playwright/test'
import { anotar } from './cotizar-vista-previa'

// Lo que se pide desde el clic, por lo que es. El orden importa: gana la primera que calza.
const CATEGORIAS = [
  ['codigo', /\/_next\/static\//],
  ['arte', /\/cotizaciones\/[0-9a-f-]{36}\/compartir\/arte/],
  ['datos', /\/cotizaciones\/[0-9a-f-]{36}\/compartir(\?|$)/],
  ['imagen', /\/cotizaciones\/[0-9a-f-]{36}\/imagen/],
  ['fuentes', /\/fuentes\/|\.(woff2?|ttf)(\?|$)/],
  ['fotos', /\/artes\/fotos\/|\/storage\/v1\/object\/public\/vehiculos\//],
  ['logo', /\/storage\/v1\/object\/public\/(marca|avatares)\//],
] as const

export type Categoria = (typeof CATEGORIAS)[number][0] | 'otros'

// Desde el clic, en ms: cuándo empezó el primero de la categoría, cuándo terminó el último y cuántos fueron.
export type Tramo = { desde: number; hasta: number; cuantos: number }

export type Medida = {
  // Del clic a la imagen dibujada.
  ms: number
  recursos: Partial<Record<Categoria, Tramo>>
  // El `Server-Timing` de cada pedido de la app (`imagen`, `datos`, `arte`): el último de cada uno.
  servidor: Partial<Record<Categoria, Record<string, number>>>
  // Del último recurso a la imagen dibujada: armar el PNG, Konva, decodificar.
  dibujar: number
  // Lo que cayó en «otros», para saber qué falta clasificar.
  otros: string[]
}

type Entrada = { nombre: string; inicio: number; fin: number; servidor: [string, number][] }

const categoriaDe = (url: string): Categoria =>
  CATEGORIAS.find(([, patron]) => patron.test(url))?.[0] ?? 'otros'

declare global {
  interface Window {
    __clicDeLaMedida?: number
  }
}

// Mide una apertura: limpia lo que llevaba la página, toma el clic (en captura, antes que nadie) y espera, cuadro a cuadro, a que la imagen `objetivo`
// tenga una `src` nueva ya cargada y decodificada (`complete` y con ancho: una `src=blob:` sola no dice que se ve).
export async function medirApertura(
  page: Page,
  { abrir, objetivo }: { abrir: () => Promise<void>; objetivo: string },
): Promise<Medida> {
  const antes = await page.evaluate((selector) => {
    performance.clearResourceTimings()
    performance.setResourceTimingBufferSize(2000)
    delete window.__clicDeLaMedida
    document.addEventListener(
      'click',
      () => {
        window.__clicDeLaMedida = performance.now()
      },
      { capture: true, once: true },
    )
    return [...document.querySelectorAll<HTMLImageElement>(selector)].map((i) => i.currentSrc)
  }, objetivo)
  await abrir()
  const dibujada = await page.waitForFunction(
    ({ selector, vistas }) => {
      const img = document.querySelector(selector)
      const lista =
        img instanceof HTMLImageElement &&
        img.complete &&
        img.naturalWidth > 0 &&
        img.currentSrc !== '' &&
        !vistas.includes(img.currentSrc)
      return lista ? performance.now() : false
    },
    { selector: objetivo, vistas: antes },
    { polling: 'raf', timeout: 30_000 },
  )
  const t1 = await dibujada.jsonValue()
  const { t0, entradas } = await page.evaluate(() => ({
    t0: window.__clicDeLaMedida ?? 0,
    entradas: performance.getEntriesByType('resource').map((e) => {
      const r = e as PerformanceResourceTiming
      return {
        nombre: r.name,
        inicio: r.startTime,
        fin: r.responseEnd,
        servidor: r.serverTiming.map((s): [string, number] => [s.name, s.duration]),
      }
    }),
  }))
  return resumir(t0, Number(t1), entradas)
}

function resumir(t0: number, t1: number, entradas: Entrada[]): Medida {
  const recursos: Medida['recursos'] = {}
  const servidor: Medida['servidor'] = {}
  const otros: string[] = []
  let ultimo = t0
  for (const e of entradas) {
    if (e.inicio < t0 || e.inicio > t1) continue
    const categoria = categoriaDe(e.nombre)
    const previo = recursos[categoria]
    recursos[categoria] = {
      desde: Math.min(previo?.desde ?? Infinity, e.inicio - t0),
      hasta: Math.max(previo?.hasta ?? 0, e.fin - t0),
      cuantos: (previo?.cuantos ?? 0) + 1,
    }
    ultimo = Math.max(ultimo, e.fin)
    if (e.servidor.length > 0) servidor[categoria] = Object.fromEntries(e.servidor)
    if (categoria === 'otros') otros.push(new URL(e.nombre).pathname)
  }
  return { ms: t1 - t0, recursos, servidor, dibujar: Math.max(0, t1 - ultimo), otros }
}

export const mediana = (valores: readonly number[]): number => {
  const orden = [...valores].sort((a, b) => a - b)
  const medio = orden.length >> 1
  return orden.length % 2 === 1
    ? (orden[medio] ?? 0)
    : ((orden[medio - 1] ?? 0) + (orden[medio] ?? 0)) / 2
}

// La mediana de cada número de varias medidas (cada tramo y cada paso del servidor por su cuenta: no es una medida que haya pasado, es la tabla del PR).
export function medianaDe(medidas: readonly Medida[]) {
  const de = (f: (m: Medida) => number | undefined) =>
    Math.round(mediana(medidas.map(f).filter((n): n is number => n !== undefined)))
  const categorias = [...new Set(medidas.flatMap((m) => Object.keys(m.recursos)))] as Categoria[]
  const recursos = Object.fromEntries(
    categorias.map((c) => [
      c,
      { desde: de((m) => m.recursos[c]?.desde), hasta: de((m) => m.recursos[c]?.hasta) },
    ]),
  )
  const delServidor = [...new Set(medidas.flatMap((m) => Object.keys(m.servidor)))] as Categoria[]
  const servidor = Object.fromEntries(
    delServidor.map((c) => {
      const pasos = [...new Set(medidas.flatMap((m) => Object.keys(m.servidor[c] ?? {})))]
      return [c, Object.fromEntries(pasos.map((p) => [p, de((m) => m.servidor[c]?.[p])]))]
    }),
  )
  return {
    ms: de((m) => m.ms),
    muestras: medidas.map((m) => Math.round(m.ms)),
    dibujar: de((m) => m.dibujar),
    recursos,
    servidor,
  }
}

// Anota la mediana (al reporte y a la consola, `[medido]`) y deja la tabla entera en una línea `[medido-json]`, para el PR y `docs/RENDIMIENTO.md`.
export function anotarLaMedida(info: TestInfo, lugar: string, medidas: readonly Medida[]) {
  const tabla = medianaDe(medidas)
  anotar(info, `ms de ${lugar} (mediana de ${String(medidas.length)})`, tabla.ms)
  console.warn(`[medido-json] ${JSON.stringify({ lugar, proyecto: info.project.name, ...tabla })}`)
  const otros = [...new Set(medidas.flatMap((m) => m.otros))]
  if (otros.length > 0) console.warn(`[medido-otros] ${lugar}: ${otros.join(' ')}`)
  // Una muestra del doble de la mediana, entera: la mediana la deja afuera, pero dice qué se trabó.
  for (const m of medidas.filter((x) => x.ms > 2 * tabla.ms)) {
    console.warn(`[medido-atipica] ${lugar}: ${JSON.stringify(m)}`)
  }
  return tabla
}

// Un contexto nuevo con la sesión guardada y lo del proyecto (la pantalla, el toque, el idioma): la caché HTTP y la memoria de los módulos vacías.
export async function enFrio<T>(
  browser: Browser,
  info: TestInfo,
  storageState: Awaited<ReturnType<BrowserContext['storageState']>>,
  hacer: (page: Page) => Promise<T>,
): Promise<T> {
  const u = info.project.use
  const contexto = await browser.newContext({
    storageState,
    ...(u.baseURL === undefined ? {} : { baseURL: u.baseURL }),
    ...(u.viewport === undefined ? {} : { viewport: u.viewport }),
    ...(u.userAgent === undefined ? {} : { userAgent: u.userAgent }),
    ...(u.deviceScaleFactor === undefined ? {} : { deviceScaleFactor: u.deviceScaleFactor }),
    ...(u.isMobile === undefined ? {} : { isMobile: u.isMobile }),
    ...(u.hasTouch === undefined ? {} : { hasTouch: u.hasTouch }),
    ...(u.locale === undefined ? {} : { locale: u.locale }),
    ...(u.timezoneId === undefined ? {} : { timezoneId: u.timezoneId }),
  })
  try {
    return await hacer(await contexto.newPage())
  } finally {
    await contexto.close()
  }
}

// Los bytes de lo que muestra un `<img>` (un `blob:` o una ruta de la app), leídos en la página.
export async function bytesDeLaImagen(img: Locator): Promise<Buffer> {
  const base64 = await img.evaluate(async (el: HTMLImageElement) => {
    const bytes = new Uint8Array(await (await fetch(el.currentSrc)).arrayBuffer())
    let texto = ''
    for (let i = 0; i < bytes.length; i += 0x8000) {
      texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    }
    return btoa(texto)
  })
  return Buffer.from(base64, 'base64')
}

// Cuántos píxeles difieren en más de `tolerancia` en algún canal (RGBA), con las medidas de las dos; distintas medidas, todos.
export async function pixelesDistintos(a: Buffer, b: Buffer, tolerancia = 0) {
  const [x, y] = await Promise.all(
    [a, b].map((datos) => sharp(datos).ensureAlpha().raw().toBuffer({ resolveWithObject: true })),
  )
  if (!x || !y) throw new Error('Falta una imagen.')
  const medidas = [
    `${String(x.info.width)}×${String(x.info.height)}`,
    `${String(y.info.width)}×${String(y.info.height)}`,
  ]
  if (x.info.width !== y.info.width || x.info.height !== y.info.height) {
    return { distintos: x.info.width * x.info.height, medidas }
  }
  let distintos = 0
  for (let i = 0; i < x.data.length; i += 4) {
    for (let c = 0; c < 4; c += 1) {
      if (Math.abs((x.data[i + c] ?? 0) - (y.data[i + c] ?? 0)) > tolerancia) {
        distintos += 1
        break
      }
    }
  }
  return { distintos, medidas }
}
