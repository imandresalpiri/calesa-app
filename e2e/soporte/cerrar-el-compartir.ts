import { expect, type Page } from '@playwright/test'

// El diálogo de «Compartir» se carga al pedirlo: se espera a que esté antes de cerrarlo con Esc, y a que se vaya antes de mirar la URL.
export async function cerrarElCompartir(page: Page): Promise<void> {
  const panel = page.getByRole('dialog', { name: 'Compartir cotización' })
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(page).not.toHaveURL(/panel=compartir/)
}
