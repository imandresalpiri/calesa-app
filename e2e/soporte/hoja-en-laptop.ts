// Arrastrar en el lienzo de la hoja como lo hace una persona: desde el centro de la pieza (`arrastre-del-lienzo.ts` la toma por la esquina, donde el «+» no llega).
// No mide cajas: sirve a las pruebas sin celular.
import type { Locator, Page } from './prueba'

// La marca de soltar dentro de la rejilla de una sección: la de otra no cuenta.
export const marcaEn = (page: Page, seccion: string): Locator =>
  page.locator(`[data-rejilla="rejilla/${seccion}"] [data-marca-de-soltar]`)

// De cuánto en cuánto baja el puntero y hasta dónde, en px de la pantalla.
const PASO = 8
const PASOS = 12

// Toma la pieza por su centro y la baja recto dentro de `seccion` hasta que su marca diga que hay un lugar libre (o hasta el tope de pasos). `force` no toca la
// pieza: sólo quita la espera de Playwright a que ella reciba el puntero, y el navegador le da el gesto a quien esté encima. Primero la centra en la ventana:
// cerca del borde el arrastre desplaza la página y la marca pasa a otra sección. Dónde quedó el puntero lo dice su `pointerdown`. No suelta.
export async function arrastrarDesdeElCentro(
  page: Page,
  pieza: string,
  seccion: string,
): Promise<void> {
  const boton = page.locator(`[data-elegir="${pieza}"]`)
  await boton.evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
  })
  const tomada = page.evaluate(
    () =>
      new Promise<{ x: number; y: number }>((listo) => {
        window.addEventListener(
          'pointerdown',
          (e) => {
            listo({ x: e.clientX, y: e.clientY })
          },
          { once: true, capture: true },
        )
      }),
  )
  await boton.hover({ force: true })
  await page.mouse.down()
  const { x, y } = await tomada
  const libre = marcaEn(page, seccion).and(page.locator('[data-marca-de-soltar="libre"]'))
  for (let paso = 1; paso <= PASOS; paso += 1) {
    await page.mouse.move(x, y + paso * PASO)
    if ((await libre.count()) > 0) return
  }
}

export async function cancelarElArrastre(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await page.mouse.up()
}
