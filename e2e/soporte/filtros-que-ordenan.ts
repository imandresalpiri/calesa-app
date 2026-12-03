// Una lista que ordena por sus filtros (`?modo=ordenar`), leída de arriba abajo: de cada fila o tarjeta, lo que la nombra (`patron`), y la línea que separa a las que
// no cumplen.
import { expect, type Page } from '@playwright/test'
import { aLaVista, panelDeFiltros } from './inventario'

export const SEPARADOR = 'No cumplen los filtros'

async function leerLista(page: Page, patron: RegExp): Promise<string[]> {
  const renglones = await aLaVista(page.locator('main tbody tr, main li:has(article)'))
    .or(aLaVista(page.locator('main [data-separador="no-cumplen"]')))
    .allTextContents()
  return renglones.map((texto) =>
    texto.includes(SEPARADOR) ? SEPARADOR : (patron.exec(texto)?.[0] ?? texto),
  )
}

// Se espera por el contenido: con la navegación a medias, la lista es la de antes.
export const esperarLista = (page: Page, patron: RegExp, renglones: readonly string[]) =>
  expect.poll(() => leerLista(page, patron)).toEqual(renglones)

type Paginas = readonly (readonly string[])[]

const lado = (page: Page, nombre: 'Anterior' | 'Siguiente') =>
  aLaVista(page.getByRole('link', { name: nombre, exact: true }))

// Camina todas las páginas hacia adelante: ninguna repite ni salta a nadie.
export async function ida(page: Page, patron: RegExp, paginas: Paginas): Promise<void> {
  for (const [i, esperada] of paginas.entries()) {
    if (i > 0) await lado(page, 'Siguiente').click()
    await esperarLista(page, patron, esperada)
  }
  await expect(lado(page, 'Siguiente')).toHaveCount(0)
}

// Y de vuelta hasta la primera.
export async function idaYVuelta(page: Page, patron: RegExp, paginas: Paginas): Promise<void> {
  await ida(page, patron, paginas)
  for (const esperada of [...paginas].reverse().slice(1)) {
    await lado(page, 'Anterior').click()
    await esperarLista(page, patron, esperada)
  }
  await expect(lado(page, 'Anterior')).toHaveCount(0)
}

// El botón «Filtrar» u «Ordenar» del panel de filtros (lo abre).
export const modoDeLosFiltros = async (page: Page, nombre: 'Filtrar' | 'Ordenar') =>
  (await panelDeFiltros(page))
    .getByRole('group', { name: 'Qué hacen los filtros' })
    .getByRole('button', { name: nombre })
