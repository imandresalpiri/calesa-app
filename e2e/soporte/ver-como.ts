import { expect, type Page } from './prueba'

// «Ver como» desde el menú del perfil: el acceso «Ver como» abre la lista de roles (un submenú), se elige uno —o «Yo, con mis permisos»— y se cierra el menú.
// Elegir una perspectiva no cierra el menú: se espera a que quede marcada y se cierra con Esc (el primero cierra el submenú, el segundo el menú).
export async function verComoDesdeElMenu(
  page: Page,
  nombreDeQuienMira: string,
  rol: string | null,
): Promise<void> {
  await page.getByRole('button', { name: `Menú de ${nombreDeQuienMira}` }).click()
  await page.getByRole('menuitem', { name: 'Ver como', exact: true }).click()
  const opcion = page.getByRole('menuitemradio', { name: rol ?? 'Yo, con mis permisos' })
  await opcion.click()
  await expect(opcion).toBeChecked()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menuitem', { name: 'Ver como', exact: true })).toBeHidden()
}
