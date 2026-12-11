import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { aLaVista, otraPersona } from './soporte/inventario'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import {
  cabeceraDeLaFicha,
  irAFicha,
  nuevoLead,
  tituloDeLaFicha,
  versionDe,
} from './soporte/leads-ficha'
import {
  delLead,
  irALeads,
  limpiarListado,
  nombre,
  prepararListado,
  type TerrenoDelListado,
} from './soporte/leads-listado'
import {
  abrirMenuDeFila,
  esperarMarcaEnLaFicha,
  marcarEnLaFicha,
  marcasEnLaBase,
  menuDeFila,
  ponerMarcaDe,
} from './soporte/leads-marcas'

// Favorito y tachado: en la franja de la ficha (botones con `aria-pressed` y casillas en su «⋯») y en el «⋯» de
// cada fila del listado. Son de quien mira: otra persona que ve el mismo lead no los ve. No mueven
// la versión del lead. El drawer los muestra sin acciones.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado

test.beforeAll(async ({}, info) => {
  t = await prepararListado(info.project.name)
})

test.afterAll(async () => {
  await limpiarListado(t)
})

async function leadDeBerta(corto: string) {
  return nuevoLead({ corto, telefono: completoCon(t, nacional()), deQuien: t.personas.berta })
}

// @sin-celular: igual en pasos y elementos en escritorio y celular, y su JS del celular lo ejecuta otra prueba que se queda (scripts/comparar-anchos.mjs, 5a-fix-3)
test('favorito y tachado desde el «⋯» de la ficha: siguen al recargar y no mueven la versión', async ({
  page,
  browser,
}, info) => {
  const lead = await leadDeBerta(`Marca Ficha ${info.project.name}`)
  const version = await versionDe(lead.id)
  await entrar(page, t.personas.berta)
  await irAFicha(page, lead.id)
  await expect(tituloDeLaFicha(page, lead.nombre)).toBeVisible()

  await esperarMarcaEnLaFicha(page, 'Favorito', false)
  // Doble clic: el segundo llega mientras viaja el primero y no lo deja al revés.
  await marcarEnLaFicha(page, 'Favorito', { doble: true })
  await esperarMarcaEnLaFicha(page, 'Favorito', true)
  await marcarEnLaFicha(page, 'Tachado')
  await esperarMarcaEnLaFicha(page, 'Tachado', true)
  await expect(aLaVista(page.getByText('Lead tachado.'))).toBeVisible()
  await expect
    .poll(() => marcasEnLaBase(lead.id, t.personas.berta))
    .toEqual({
      favorito: true,
      tachado: true,
      etiquetas: [],
    })

  await page.reload()
  await esperarMarcaEnLaFicha(page, 'Favorito', true)
  await esperarMarcaEnLaFicha(page, 'Tachado', true)
  expect(await versionDe(lead.id)).toBe(version)

  // La dueña ve el mismo lead («todos») sin las marcas de Berta.
  const otra = await otraPersona(browser, page)
  await entrar(otra, t.personas.duena)
  await irAFicha(otra, lead.id)
  await esperarMarcaEnLaFicha(otra, 'Favorito', false)
  await esperarMarcaEnLaFicha(otra, 'Tachado', false)
  await otra.context().close()

  // Quitar: lo mismo con el valor contrario.
  await marcarEnLaFicha(page, 'Tachado')
  await esperarMarcaEnLaFicha(page, 'Tachado', false)
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.berta)).tachado)
    .toBe(false)
})

test('el «⋯» de la fila marca sin salir de la lista, y la ficha muestra las marcas en su franja y en su «⋯»', async ({
  page,
}, info) => {
  const corto = `Marca Fila ${info.project.name}`
  const lead = await leadDeBerta(corto)
  await entrar(page, t.personas.berta)
  await irALeads(page)

  const menu = await abrirMenuDeFila(page, corto)
  await menu.getByRole('menuitemcheckbox', { name: 'Favorito' }).click()
  await expect(menu.getByRole('menuitemcheckbox', { name: 'Favorito' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await page.keyboard.press('Escape')
  await expect(page).not.toHaveURL(/[?&]lead=/)
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.berta)).favorito)
    .toBe(true)
  // La tabla lo dice con la insignia; la tarjeta, con la estrella apretada junto al nombre.
  const fila = delLead(page, corto)
  await expect(
    fila
      .getByText('Favorito', { exact: true })
      .or(fila.getByRole('button', { name: /^Favorito/, pressed: true })),
  ).toBeAttached()

  // La ficha: lo dice en la estrella de la franja y en su «⋯».
  await aLaVista(page.getByRole('link', { name: nombre(corto), exact: true }))
    .first()
    .click()
  await expect(page.getByRole('heading', { name: nombre(corto), level: 1 })).toBeVisible()
  await page.getByRole('button', { name: `Más acciones de ${nombre(corto)}` }).click()
  await expect(page.getByRole('menuitemcheckbox', { name: 'Favorito' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await page.keyboard.press('Escape')
  const franja = cabeceraDeLaFicha(page)
  await expect(franja.getByRole('button', { name: 'Marcar como favorito' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  // Tachar desde la franja: el mismo aviso con «Deshacer», y el «⋯» lo dice.
  const tachar = franja.getByRole('button', { name: 'Tachar este lead' })
  await tachar.click()
  await expect(tachar).toHaveAttribute('aria-pressed', 'true')
  await expect(aLaVista(page.getByText('Lead tachado.'))).toBeVisible()
  await esperarMarcaEnLaFicha(page, 'Tachado', true)
  await aLaVista(page.getByRole('button', { name: 'Deshacer', exact: true })).click()
  await expect(tachar).toHaveAttribute('aria-pressed', 'false')
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.berta)).tachado)
    .toBe(false)
})

test('tachar desde el «⋯» ofrece «Deshacer», y una marca puesta en otra pestaña aparece al volver', async ({
  page,
}, info) => {
  const corto = `Marca Volver ${info.project.name}`
  const lead = await leadDeBerta(corto)
  await entrar(page, t.personas.berta)
  await irALeads(page)
  const menu = await abrirMenuDeFila(page, corto)
  await menu.getByRole('menuitemcheckbox', { name: 'Tachado' }).click()
  await expect(aLaVista(page.getByText('Lead tachado.'))).toBeVisible()
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.berta)).tachado)
    .toBe(true)
  await aLaVista(page.getByRole('button', { name: 'Deshacer', exact: true })).click()
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.berta)).tachado)
    .toBe(false)
  await expect(menuDeFila(page, corto)).toBeVisible()

  // Otra pestaña (la misma persona) lo marca favorito: al volver a esta, la fila lo dice.
  await ponerMarcaDe(t.personas.berta, lead.id, 'favorito')
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  // La tabla lo dice con la insignia; la tarjeta, con la estrella apretada junto al nombre.
  const delFavorito = delLead(page, corto)
  await expect(
    delFavorito
      .getByText('Favorito', { exact: true })
      .or(delFavorito.getByRole('button', { name: /^Favorito/, pressed: true })),
  ).toBeAttached()
})
