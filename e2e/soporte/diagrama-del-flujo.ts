// El diagrama editable de un flujo (Configuración › Orígenes › un origen › Fases): dónde está cada cosa y cómo se arrastra con el mouse.
import type { Locator, Page } from '@playwright/test'

export const diagrama = (page: Page) => page.getByRole('region', { name: 'Diagrama del flujo' })
export const caja = (page: Page, nombre: string) =>
  diagrama(page).getByRole('button', { name: `Fase «${nombre}»`, exact: true })
export const asa = (page: Page, nombre: string) =>
  diagrama(page).getByLabel(`Crear una salida desde «${nombre}»`, { exact: true })
export const flechas = (page: Page) => diagrama(page).locator('[data-salida-id]')

// La vista quieta: el `transform` del lienzo igual durante seis cuadros seguidos (el zoom de los controles anima 200 ms con d3, que `getAnimations()` no ve).
async function vistaQuieta(page: Page) {
  await diagrama(page)
    .locator('.react-flow__viewport')
    .evaluate(async (vista: HTMLElement) => {
      const cuadro = () => new Promise<void>((seguir) => requestAnimationFrame(() => seguir()))
      const limite = performance.now() + 3000
      let antes = vista.style.transform
      let iguales = 0
      while (iguales < 6 && performance.now() < limite) {
        await cuadro()
        const ahora = vista.style.transform
        iguales = ahora === antes ? iguales + 1 : 0
        antes = ahora
      }
    })
}

// Un arrastre con el mouse, en dos movimientos: de una cosa a otra (o a un punto del fondo), sin medir nada (`force`: con una conexión en curso el destino de la caja la
// cubre). Antes, la vista quieta: con el zoom todavía en curso el `hover` se reintenta, y el cuarto intento de Playwright hace `scrollIntoView({ block: 'start' })`,
// que desplaza el contenedor de React Flow (`overflow: hidden`) si una flecha baja más allá del borde; React Flow lo devuelve a 0 y el `mouse.down()` cae donde
// estaba el asa, sobre su caja: se arrastra la fase en vez de la salida.
export async function arrastrar(
  page: Page,
  desde: Locator,
  hasta: Locator,
  en?: { x: number; y: number },
) {
  await vistaQuieta(page)
  await desde.hover()
  await page.mouse.down()
  // Un primer movimiento corto arranca el arrastre (React Flow no mueve con el primero); el segundo lo lleva al destino.
  await desde.hover({ force: true, position: { x: 4, y: 4 } })
  await hasta.hover({ force: true, ...(en ? { position: en } : {}) })
  await page.mouse.up()
}

// Un punto vacío del fondo: con la vista alejada el dibujo queda en el medio, y el borde izquierdo, debajo de la barra flotante, queda libre.
export const fondo = (page: Page) => diagrama(page).locator('.react-flow__pane')
export const VACIO = { x: 12, y: 220 }
export async function alejar(page: Page) {
  await diagrama(page).getByRole('button', { name: 'Ver todo el flujo' }).click()
  await diagrama(page).getByRole('button', { name: 'Alejar' }).click()
  await diagrama(page).getByRole('button', { name: 'Alejar' }).click()
}
