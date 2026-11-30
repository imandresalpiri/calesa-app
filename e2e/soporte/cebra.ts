import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

// La cebra de una tabla (`--color-fila-alterna`): el fondo calculado de la fila 2 difiere del de la 1 y es el de la 4; la 3 es el de la 1.
export async function laTablaVaEnCebra(page: Page): Promise<void> {
  const fondos = await page
    .locator('tbody tr')
    .evaluateAll((filas) =>
      filas.slice(0, 4).map((f) => getComputedStyle(f.querySelector('td') ?? f).backgroundColor),
    )
  expect(fondos).toHaveLength(4)
  expect(fondos[1], 'la fila 2 se distingue de la 1').not.toBe(fondos[0])
  expect(fondos[3], 'la fila 4 es igual a la 2').toBe(fondos[1])
  expect(fondos[2], 'la fila 3 es igual a la 1').toBe(fondos[0])
}
