import { expect, type Locator, type Page } from '@playwright/test'

// Los anchos de ventana en los que la fila de tarjetas de cotizaciones de una ficha (la del lead y la del vehículo) tiene que caber en su bloque: el celular, la tablet,
// la laptop, el escritorio y el escritorio grande.
export const ANCHOS_DE_LA_FICHA = [390, 768, 1024, 1280, 1366, 1440, 1920] as const

const ALTO_DE_VENTANA = 900
// Lo que un borde puede quedar fuera por el redondeo de los píxeles.
const HOLGURA = 1

type Lectura = {
  // Lo que se sale de su bloque o tapa al que sigue; vacío si todo cabe.
  fallas: string[]
  // El alto de la primera tarjeta de la fila (0 si no hay).
  altoDeLaTarjeta: number
}

// Lo que se mide en el navegador: cada tarjeta (de la fila y de la ranura) y la fila misma terminan dentro del bloque, y el bloque siguiente de su columna empieza debajo
// del de cotizaciones. Una sola evaluación: la medida es de un mismo cuadro.
function leerLaFicha(bloque: HTMLElement, holgura: number): Lectura {
  const dueno = bloque.closest<HTMLElement>('[data-bloque-de-ficha]') ?? bloque
  const caja = dueno.getBoundingClientRect()
  const fallas: string[] = []
  const dentro = (nombre: string, el: Element) => {
    const r = el.getBoundingClientRect()
    if (r.bottom > caja.bottom + holgura) {
      fallas.push(
        `${nombre} termina en ${String(Math.round(r.bottom))} y el bloque en ${String(Math.round(caja.bottom))}`,
      )
    }
  }
  const tarjetas = [...dueno.querySelectorAll('article')]
  tarjetas.forEach((t, i) => {
    dentro(`la tarjeta ${String(i + 1)}`, t)
  })
  dueno.querySelectorAll('ul[aria-label]').forEach((ul) => {
    dentro(`la lista «${ul.getAttribute('aria-label') ?? ''}»`, ul)
  })
  // La tarjeta de la ranura mide lo que una de la fila (17 rem) y no se estira a lo ancho del bloque: la imagen crecería con la ventana.
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  dueno.querySelectorAll('[data-ranura-de-la-destacada] article').forEach((t) => {
    const ancho = t.getBoundingClientRect().width
    if (ancho > 17 * rem + holgura) {
      fallas.push(`la tarjeta de la ranura mide ${String(Math.round(ancho))} px de ancho`)
    }
  })
  const lado = dueno.getAttribute('data-bloque-de-ficha')
  const todos = [...document.querySelectorAll<HTMLElement>('[data-bloque-de-ficha]')]
  const siguiente = todos
    .slice(todos.indexOf(dueno) + 1)
    .find(
      (b) =>
        b.getAttribute('data-bloque-de-ficha') === lado && b.getBoundingClientRect().height > 0,
    )
  if (siguiente) {
    const arriba = siguiente.getBoundingClientRect().top
    if (arriba < caja.bottom - holgura) {
      fallas.push(
        `el bloque siguiente empieza en ${String(Math.round(arriba))} y el de cotizaciones termina en ${String(Math.round(caja.bottom))}`,
      )
    }
  }
  const primera = dueno.querySelector('[data-fila-de-tarjetas] article')
  return { fallas, altoDeLaTarjeta: primera ? primera.getBoundingClientRect().height : 0 }
}

// Recorre los anchos y, en cada uno, espera a que la fila de tarjetas de `bloque` quepa entera en él sin tapar al bloque de abajo. Devuelve el alto de la primera tarjeta de la
// fila por ancho, para comparar que no crece con la ventana. Deja la ventana en el último ancho.
export async function afirmarQueLaFilaCabe(
  page: Page,
  bloque: Locator,
  anchos: readonly number[] = ANCHOS_DE_LA_FICHA,
): Promise<Map<number, number>> {
  const altos = new Map<number, number>()
  for (const ancho of anchos) {
    await page.setViewportSize({ width: ancho, height: ALTO_DE_VENTANA })
    await expect(bloque).toBeVisible()
    await expect
      .poll(async () => (await bloque.evaluate(leerLaFicha, HOLGURA)).fallas, {
        message: `con ${String(ancho)} px de ancho`,
        timeout: 10_000,
      })
      .toEqual([])
    altos.set(ancho, (await bloque.evaluate(leerLaFicha, HOLGURA)).altoDeLaTarjeta)
  }
  return altos
}

// La tarjeta de la fila mide lo mismo de alto en todos los anchos desde la tablet (768 px): la imagen no crece con la ventana. En el celular el botón «Aprobar esta» es más
// alto (su zona de toque), y es el único cambio.
export function afirmarAltoIgual(altos: Map<number, number>, a: number, b: number): void {
  const alto = altos.get(a) ?? 0
  expect(alto, `la tarjeta tiene alto con ${String(a)} px`).toBeGreaterThan(0)
  expect(
    Math.abs(alto - (altos.get(b) ?? 0)),
    `alto con ${String(a)} y con ${String(b)} px`,
  ).toBeLessThanOrEqual(1)
  for (const [ancho, otro] of altos) {
    if (ancho < 768) {
      continue
    }
    expect(
      Math.abs(otro - alto),
      `alto con ${String(ancho)} px y con ${String(a)}`,
    ).toBeLessThanOrEqual(1)
  }
}
