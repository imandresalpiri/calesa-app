import { quieto } from './esperas'
import { expect, type Page } from './prueba'

// «Ver como» desde el menú del perfil: el acceso «Ver como» abre la lista de roles (un submenú), se elige uno —o «Yo, con mis permisos»— y se cierra el menú.
// Elegir una perspectiva no cierra el menú: se espera a que quede marcada y se cierra con Esc (el primero cierra el submenú, el segundo el menú).
// Cada menú se toca ya quieto: si todavía entra animado, Playwright reintenta forzando `scrollIntoView`, que desplaza la página bajo el menú (anclado a la
// barra, que no se mueve): el puntero queda fuera y el submenú se cierra. Pasa con la página ya desplazada (en el celular, la matriz de Roles).
export async function verComoDesdeElMenu(
  page: Page,
  nombreDeQuienMira: string,
  rol: string | null,
): Promise<void> {
  await page.getByRole('button', { name: `Menú de ${nombreDeQuienMira}` }).click()
  const acceso = page.getByRole('menuitem', { name: 'Ver como', exact: true })
  await quieto(page.getByRole('menu').filter({ has: acceso }))
  await acceso.click()
  const opcion = page.getByRole('menuitemradio', { name: rol ?? 'Yo, con mis permisos' })
  await quieto(page.getByRole('menu').filter({ has: opcion }))
  await opcion.click()
  await expect(opcion).toBeChecked()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(acceso).toBeHidden()
}
