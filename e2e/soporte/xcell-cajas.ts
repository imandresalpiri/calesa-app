// Lo que mide la geometría de la XCell en el banco (`e2e/xcell-geometria.spec.ts`): las cajas de cada celda, su alto, la línea de las acciones y el
// rótulo en el borde de la edición.
import { expect, type Locator, type Page } from './prueba'

// Un color de `getComputedStyle` (`rgb(…)`) en `#rrggbb`.
export const haceHex = (rgb: string): string => {
  const [rojo = 0, verde = 0, azul = 0] = (rgb.match(/[\d.]+/g) ?? []).map(Number)
  return `#${[rojo, verde, azul].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`
}

// Las cajas de cada celda: ninguna se encima con otra, ninguna se sale de la celda, dos controles quedan a 4 px o más (el contorno del foco
// ocupa 4) y el orden visual (de arriba abajo y, en una fila, de izquierda a derecha) es el del DOM. La entrada abierta no cuenta: es el marco de la
// celda mientras se edita (cubre toda la celda y lo demás queda encima).
export const problemasDeCaja = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const problemas: string[] = []
    const nombre = (e: Element) => e.getAttribute('aria-label') ?? e.textContent.trim().slice(0, 24)
    const esControl = (e: Element) => ['BUTTON', 'INPUT'].includes(e.tagName)
    // Lo que dice el par (a, b), en el orden del DOM; vacío si está bien.
    const juzgar = (a: Element, b: Element): string => {
      const ca = a.getBoundingClientRect()
      const cb = b.getBoundingClientRect()
      const ancho = Math.min(ca.right, cb.right) - Math.max(ca.left, cb.left)
      const alto = Math.min(ca.bottom, cb.bottom) - Math.max(ca.top, cb.top)
      if (ancho > 1 && alto > 1) return 'se encima con'
      const aparte = Math.max(
        cb.left - ca.right,
        ca.left - cb.right,
        cb.top - ca.bottom,
        ca.top - cb.bottom,
      )
      if (esControl(a) && esControl(b) && aparte < 4)
        return `queda a ${String(Math.round(aparte))} px (el contorno del foco lo tocaría) de`
      const mismaFila = cb.top < ca.bottom - 1 && cb.bottom > ca.top + 1
      const antes = cb.top < ca.top - 1 && !mismaFila
      return antes || (mismaFila && cb.left < ca.left - 1)
        ? 'se lee antes en el DOM y después en la pantalla que'
        : ''
    }
    for (const celda of document.querySelectorAll('[data-xcell]')) {
      const marco = celda.getBoundingClientRect()
      const hitos = [
        ...celda.querySelectorAll(
          '[id$="e"], [data-parada="10"], [data-parada="11"], [data-parada="12"], [data-parada="13"], :scope > button, :scope > p',
        ),
      ]
      hitos.forEach((a, i) => {
        const ca = a.getBoundingClientRect()
        const donde = `${nombre(celda)} › «${nombre(a)}»`
        if (ca.left < marco.left - 0.5 || ca.right > marco.right + 0.5)
          problemas.push(`${donde} se sale de su celda`)
        for (const b of hitos.slice(i + 1)) {
          const dicho = juzgar(a, b)
          if (dicho !== '') problemas.push(`${donde} ${dicho} «${nombre(b)}»`)
        }
      })
    }
    return problemas
  })

// El alto de cada celda del banco (al medio píxel): el mismo en todo estado (abrir, cancelar, confirmar, un aviso, un error). Sólo lo cambian la letra,
// el puntero y el ancho de la celda.
export const altos = (page: Page): Promise<Record<string, number>> =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-caso]')].map((caso) => [
        caso.getAttribute('data-caso') ?? '',
        Math.round((caso.querySelector('[data-xcell]')?.getBoundingClientRect().height ?? 0) * 2) /
          2,
      ]),
    ),
  )

// Una sola línea: en cada celda sin nota y sin edición, cada cosa de la fila de acciones tiene el centro a la altura del centro del rótulo (±1 px).
// Devuelve lo que no.
export const accionesFueraDeLaLinea = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const centro = (e: Element) => {
      const c = e.getBoundingClientRect()
      return c.top + c.height / 2
    }
    return [...document.querySelectorAll('[data-xcell]')]
      .filter((celda) => celda.querySelector(':scope > [data-nota], :scope > input') === null)
      .flatMap((celda) => {
        const rotulo = celda.querySelector(':scope > [data-rotulo]')
        if (rotulo === null) return []
        return [...celda.querySelectorAll(':scope > [data-acciones] > *')]
          .filter((accion) => Math.abs(centro(accion) - centro(rotulo)) > 1)
          .map(
            (accion) =>
              `${celda.getAttribute('aria-label') ?? ''} › «${accion.getAttribute('aria-label') ?? ''}» a ${String(Math.round(centro(accion) - centro(rotulo)))} px del rótulo`,
          )
      })
  })

// Con la entrada abierta el rótulo sube al borde de arriba y lo corta como un `legend`: en tres cuartos y con el centro sobre la línea de 2 px (±2).
// Por `transform`: se espera a que termine la transición.
export async function rotuloEnElBorde(celda: Locator): Promise<void> {
  await expect
    .poll(() =>
      celda.evaluate((celda) => {
        const rotulo = celda.querySelector(':scope > [data-rotulo]')
        if (rotulo === null) return 'sin rótulo'
        const c = rotulo.getBoundingClientRect()
        const desvio = c.top + c.height / 2 - (celda.getBoundingClientRect().top + 1)
        return `${getComputedStyle(rotulo).scale} ${Math.abs(desvio) <= 2 ? 'en el borde' : `a ${String(Math.round(desvio))} px del borde`}`
      }),
    )
    .toBe('0.75 en el borde')
}

// Abrir la edición: la entrada ocupa toda la celda (su caja es la de la celda), transparente, con el borde de 2 px en el `-ink` del primario y la tinta
// de la celda; la cifra no se mueve (su final queda donde terminaba en el botón) y nada más de la celda se mueve (el otro lado del par, las acciones).
// Queda abierta.
export async function entradaIgualALaCelda(
  page: Page,
  caso: string,
  parada: number,
): Promise<void> {
  const celda = page.locator(`[data-caso="${caso}"] [data-xcell]`)
  const boton = celda.locator(`[data-parada="${String(parada)}"]`)
  const resto = () =>
    celda.evaluate((c, abierta) => {
      const fijo = [...c.querySelectorAll<HTMLElement>('[data-parada]')].filter(
        (e) => e.dataset['parada'] !== abierta,
      )
      return fijo.map((e) => {
        const r = e.getBoundingClientRect()
        return `${e.dataset['parada'] ?? ''}: ${String(Math.round(r.left * 2) / 2)} ${String(Math.round(r.width * 2) / 2)}`
      })
    }, String(parada))
  await boton.focus()
  const finDelBoton = await boton.evaluate(
    (e) => e.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(e).paddingRight),
  )
  const antes = await resto()
  await page.keyboard.press('Enter')
  const entrada = celda.locator('input')
  await expect(entrada).toBeVisible()
  const leido = await entrada.evaluate((e) => {
    const s = getComputedStyle(e)
    const raiz = e.closest('[data-xcell]')
    const r = e.getBoundingClientRect()
    const c = raiz?.getBoundingClientRect()
    return {
      caja: [r.left, r.top, r.width, r.height],
      celda: c ? [c.left, c.top, c.width, c.height] : [],
      finDeLaCifra:
        r.right - Number.parseFloat(s.borderRightWidth) - Number.parseFloat(s.paddingRight),
      fondo: s.backgroundColor,
      borde: `${s.borderTopWidth} ${s.borderTopStyle}`,
      colorDelBorde: s.borderTopColor,
      tinta: s.color,
      tintaDeLaCelda: raiz ? getComputedStyle(raiz).color : '',
      primario: getComputedStyle(document.documentElement).getPropertyValue('--color-primario-ink'),
    }
  })
  leido.caja.forEach((v, i) => {
    expect(
      Math.abs(v - (leido.celda[i] ?? -9)),
      `${caso}: la caja de la entrada es la de la celda`,
    ).toBeLessThanOrEqual(0.5)
  })
  expect(
    Math.abs(leido.finDeLaCifra - finDelBoton),
    `${caso}: la cifra no se mueve al abrir`,
  ).toBeLessThanOrEqual(1)
  expect(await resto(), `${caso}: lo demás de la celda no se mueve al abrir`).toEqual(antes)
  expect(leido.fondo, `${caso}: fondo de la entrada`).toBe('rgba(0, 0, 0, 0)')
  expect(leido.borde, `${caso}: borde de la entrada`).toBe('2px solid')
  expect(haceHex(leido.colorDelBorde), `${caso}: el borde es el -ink del primario`).toBe(
    leido.primario.trim().toLowerCase(),
  )
  expect(leido.tinta, `${caso}: tinta de la entrada`).toBe(leido.tintaDeLaCelda)
  await rotuloEnElBorde(celda)
}

// Un solo alto: todas las celdas del banco comparten el ancho (la misma columna) y miden lo mismo, con y sin acciones, con un par, un error o una
// celda deshabilitada (al medio píxel).
export function unSoloAlto(medidos: Record<string, number>, cuando: string): void {
  expect(new Set(Object.values(medidos)), `${cuando}: ${JSON.stringify(medidos)}`).toHaveProperty(
    'size',
    1,
  )
}
