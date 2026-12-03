// Lo que miden los e2e de un alta con controles arriba y abajo (docs/GLOSARIO.md › «Acomodo del alta»): qué tan pegado al borde inferior de su tarjeta queda
// uno de abajo, el hueco con el de arriba y en qué orden los recorre el Tab.
import { expect, type Locator, type Page } from '@playwright/test'
import { quieto } from './esperas'

export const tarjetaDelAlta = (dialogo: Locator, id: string): Locator =>
  dialogo.locator(`[data-tarjeta-del-alta="${id}"]`)
export const controlDelAlta = (dialogo: Locator, clave: string): Locator =>
  dialogo.locator(`[data-control-del-alta="${clave}"]`)

export const clavesDe = (lugar: Locator, atributo: string): Promise<string[]> =>
  lugar
    .locator(`[${atributo}]`)
    .evaluateAll((nodos, a) => nodos.map((n) => n.getAttribute(a) ?? ''), atributo)

export async function cajaDe(lugar: Locator) {
  const caja = await lugar.boundingBox()
  if (caja === null) throw new Error(`Sin caja: ${lugar.toString()}`)
  return { arriba: caja.y, abajo: caja.y + caja.height }
}

// El relleno del bloque (16 px) y su borde: lo que separa del borde inferior a un control pegado a él.
const RELLENO_Y_BORDE = 17
const TOLERANCIA = 2

// Lo que dibuja `clave` termina pegado al borde inferior de la tarjeta `id`. Devuelve el hueco que deja con `conElDeArriba`.
export async function pegadoAbajo(
  dialogo: Locator,
  { id, clave, conElDeArriba }: { id: string; clave: string; conElDeArriba: string },
): Promise<number> {
  await quieto(dialogo)
  const bloque = await cajaDe(tarjetaDelAlta(dialogo, id).locator(':scope > section'))
  const deAbajo = await cajaDe(controlDelAlta(dialogo, clave).locator(':scope > *').last())
  expect(
    Math.abs(bloque.abajo - deAbajo.abajo - RELLENO_Y_BORDE),
    `«${clave}» va pegado al borde inferior de «${id}»`,
  ).toBeLessThanOrEqual(TOLERANCIA)
  const deArriba = await cajaDe(controlDelAlta(dialogo, conElDeArriba).locator(':scope > *').last())
  return deAbajo.arriba - deArriba.abajo
}

// Los controles por los que pasa el Tab desde el que tiene el foco, hasta llegar a `hasta`.
export async function ordenDelTab(page: Page, hasta: string): Promise<string[]> {
  const conElFoco = () =>
    page.evaluate(
      () =>
        document.activeElement
          ?.closest('[data-control-del-alta]')
          ?.getAttribute('data-control-del-alta') ?? '',
    )
  const orden = [await conElFoco()]
  for (let n = 0; n < 20 && orden.at(-1) !== hasta; n += 1) {
    await page.keyboard.press('Tab')
    const clave = await conElFoco()
    if (clave !== orden.at(-1)) orden.push(clave)
  }
  return orden
}
