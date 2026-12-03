import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { cerrarPanelDeFiltros, aLaVista, panelDeFiltros } from './soporte/inventario'
import { nuevoLead } from './soporte/leads-ficha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import {
  irALeads,
  limpiarListado,
  prepararListado,
  type TerrenoDelListado,
} from './soporte/leads-listado'
import { capturar, sinScrollHorizontal } from './soporte/recorrido'
import { sql } from './soporte/sql'
import { abrirVistaYOpciones } from './soporte/vista-y-opciones'

// «Filtrar | Ordenar» del panel de filtros en `/leads` (`?modo=ordenar`): con «Último seguimiento: Últimos 7 días», primero los que cumplen, después «No cumplen los
// filtros» y el resto, cada grupo del más nuevo al más viejo. Son 24 leads de Berta (más el del terreno); cumplen los pares, 12: la frontera cae en la segunda página de 10.
test.describe.configure({ mode: 'serial' })

const CUANTOS = 24
const SEPARADOR = 'No cumplen los filtros'
const corto = (i: number) => `Orden ${String(i).padStart(2, '0')}`
const nombreDe = (i: number) => `E2E ${corto(i)}`

// Como los lista la base: `Orden 00` es el más nuevo. El del terreno («Propio Berta») es más nuevo que todos y no tiene seguimiento.
const PARES = Array.from({ length: CUANTOS }, (_, i) => i).filter((i) => i % 2 === 0)
const IMPARES = Array.from({ length: CUANTOS }, (_, i) => i).filter((i) => i % 2 === 1)
const CUMPLEN = PARES.map(nombreDe)
const RESTO = ['E2E Propio Berta', ...IMPARES.map(nombreDe)]
const EN_ORDEN = [...CUMPLEN, SEPARADOR, ...RESTO]
const ORDENANDO = '?ultimo_seguimiento=7d&modo=ordenar&por=10'

let t: TerrenoDelListado

test.beforeAll(async ({}, info) => {
  test.setTimeout(120_000)
  t = await prepararListado(info.project.name)
  for (let i = 0; i < CUANTOS; i += 1) {
    await nuevoLead({
      corto: corto(i),
      telefono: completoCon(t, nacional()),
      deQuien: t.personas.berta,
    })
  }
  sql(
    `update public.leads
        set creado_en = now() - make_interval(hours => 1 + right(nombre, 2)::int),
            ultimo_seguimiento_en = case when right(nombre, 2)::int % 2 = 0
              then now() - interval '2 days' else now() - interval '20 days' end
      where nombre like 'E2E Orden %'`,
  )
})

test.afterAll(async () => {
  await limpiarListado(t)
})

// Lo que se lee de arriba abajo: el nombre de cada lead y la línea que separa los grupos.
async function leerLista(page: Page): Promise<string[]> {
  const renglones = await aLaVista(page.locator('main tbody tr, main li:has(article)'))
    .or(aLaVista(page.locator('main [data-separador="no-cumplen"]')))
    .allTextContents()
  return renglones.map((texto) =>
    texto.includes(SEPARADOR)
      ? SEPARADOR
      : (/E2E (?:Orden \d\d|Propio Berta)/.exec(texto)?.[0] ?? texto),
  )
}

const esperarLista = (page: Page, nombres: string[]) =>
  expect.poll(() => leerLista(page)).toEqual(nombres)

const irA = (page: Page, lado: 'Anterior' | 'Siguiente') =>
  aLaVista(page.getByRole('link', { name: lado, exact: true })).click()

const boton = async (page: Page, nombre: 'Filtrar' | 'Ordenar') =>
  (await panelDeFiltros(page))
    .getByRole('group', { name: 'Qué hacen los filtros' })
    .getByRole('button', { name: nombre })

test('«Ordenar» deja ver a todos: primero los que cumplen; recargar lo conserva y «Filtrar» quita al resto', async ({
  page,
}, info) => {
  await entrar(page, t.personas.berta)
  await irALeads(page, '?ultimo_seguimiento=7d&por=25')
  await esperarLista(page, CUMPLEN)
  await (await boton(page, 'Ordenar')).click()
  await capturar(page, info, 'control-ordenar')
  await cerrarPanelDeFiltros(page)
  await expect(page).toHaveURL(/modo=ordenar/)
  await esperarLista(page, EN_ORDEN)
  const chip = page.getByRole('button', { name: 'Ordenando por 1 filtro: volver a filtrar' })
  await expect(chip).toBeVisible()
  await expect(page.getByText('Primero los que cumplen los filtros')).toBeVisible()
  await sinScrollHorizontal(page)
  await capturar(page, info, 'ordenando')
  await page.reload()
  await esperarLista(page, EN_ORDEN)
  await (await boton(page, 'Filtrar')).click()
  await cerrarPanelDeFiltros(page)
  await expect(page).not.toHaveURL(/modo=/)
  await expect(page).toHaveURL(/ultimo_seguimiento=7d/)
  await esperarLista(page, CUMPLEN)
})

test('paginar hacia adelante y de vuelta no repite ni salta a nadie', async ({ page }, info) => {
  const paginas = [
    EN_ORDEN.slice(0, 10),
    // 12 cumplen: dos acá, la línea y ocho del resto.
    EN_ORDEN.slice(10, 21),
    // La página entera es del resto: la línea va arriba.
    [SEPARADOR, ...EN_ORDEN.slice(21)],
  ]
  await entrar(page, t.personas.berta)
  await irALeads(page, ORDENANDO)
  for (const [i, esperada] of paginas.entries()) {
    if (i > 0) await irA(page, 'Siguiente')
    await esperarLista(page, esperada)
  }
  await expect(aLaVista(page.getByRole('link', { name: 'Siguiente', exact: true }))).toHaveCount(0)
  await capturar(page, info, 'ultima-pagina')
  for (const esperada of [...paginas].reverse().slice(1)) {
    await irA(page, 'Anterior')
    await esperarLista(page, esperada)
  }
  await expect(aLaVista(page.getByRole('link', { name: 'Anterior', exact: true }))).toHaveCount(0)
})

test('la búsqueda sigue quitando y un `?modo=` desconocido filtra', async ({ page }) => {
  await entrar(page, t.personas.berta)
  await irALeads(page, `${ORDENANDO}&q=Orden+1`)
  // «Orden 10» a «Orden 19»: los pares cumplen.
  await esperarLista(page, [
    ...[10, 12, 14, 16, 18].map(nombreDe),
    SEPARADOR,
    ...[11, 13, 15, 17, 19].map(nombreDe),
  ])
  await irALeads(page, '?ultimo_seguimiento=7d&por=25&modo=otro')
  await esperarLista(page, CUMPLEN)
  await expect(page.getByText(/^Ordenando por/)).toHaveCount(0)
})

test('si ninguno cumple lo dice y se ve a todos; si cumplen todos, no hay línea', async ({
  page,
}, info) => {
  await entrar(page, t.personas.berta)
  await irALeads(page, '?ultimo_seguimiento=mas_de_30d&modo=ordenar&por=50')
  await expect(page.getByText('Ninguno cumple los filtros')).toBeVisible()
  await expect.poll(async () => (await leerLista(page))[0]).toBe(SEPARADOR)
  expect(await leerLista(page)).toHaveLength(CUANTOS + 2)
  await capturar(page, info, 'ninguno-cumple')
  await irALeads(page, `?ultimo_seguimiento=30d&modo=ordenar&por=50&q=Orden`)
  await esperarLista(
    page,
    Array.from({ length: CUANTOS }, (_, i) => nombreDe(i)),
  )
  await expect(page.getByText('Ninguno cumple los filtros')).toHaveCount(0)
})

test('una vista guardada recuerda el modo', async ({ page }, info) => {
  const vista = `Contactados E2E ${info.project.name}`
  await entrar(page, t.personas.berta)
  await irALeads(page, ORDENANDO)
  await abrirVistaYOpciones(page)
  await page.getByLabel('Guardar los filtros de ahora').fill(vista)
  await page.getByRole('button', { name: 'Guardar vista' }).click()
  await expect(page.getByText(`Vista «${vista}» guardada`)).toBeVisible()
  await irALeads(page, '?por=10')
  await expect(page.getByText(/^Ordenando por/)).toHaveCount(0)
  await abrirVistaYOpciones(page)
  await page.getByRole('button', { name: vista, exact: true }).click()
  await expect(page).toHaveURL(/modo=ordenar/)
  await expect(page.getByText('Ordenando por 1 filtro')).toBeVisible()
  // Una vista no guarda el tamaño de la página: entran los 25.
  await esperarLista(page, EN_ORDEN)
})
