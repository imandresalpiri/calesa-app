import type { Locator, Page } from '@playwright/test'

// Las compras y los pagos de un proyecto son una tabla desde 768 px y tarjetas debajo (`UnaSolaVista`): el mismo nombre accesible, filas o ítems. Una prueba que no es de escritorio no pregunta
// cuál es.
export function lugarDe(page: Page, nombre: string): Locator {
  return page
    .getByRole('table', { name: nombre, exact: true })
    .or(page.getByRole('list', { name: nombre, exact: true }))
}

export function filasDe(page: Page, nombre: string): Locator {
  return page
    .getByRole('table', { name: nombre, exact: true })
    .getByRole('row')
    .or(page.getByRole('list', { name: nombre, exact: true }).getByRole('listitem'))
}
