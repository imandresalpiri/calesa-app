import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import {
  ANIO_OCULTO,
  AYUDA_SIN_LIVE,
  TEXTO_INTERNO,
  TITULO_EN_EL_LIVE,
  ayudaEnElLive,
} from './soporte/cotizar-ayuda-live'
import {
  NOMBRE_DE_LA_TABLA,
  TITULO_DE_LA_AYUDA,
  publicarConAyudaEnBloques,
} from './soporte/cotizar-ayuda-tabla'
import { urlDeLaHoja } from './soporte/cotizar-guardada'
import { celdaDeLaHoja, limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import {
  guardarDesdeLaBarraDeAbajo,
  leerElBorradorDelDiseno,
  publicarElBorradorDelDiseno,
} from './soporte/diseno-editor'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'
import { apartarLaVentanaDelLive, cerrarElMenuDelPerfil, encenderElLive } from './soporte/live'
import { literal, sql } from './soporte/sql'

// Lo que la ayuda de una celda esconde en el Modo Live (glosario: «Ayuda en el Live»; `docs/UX.md` › «La ayuda»). En el inspector de la pestaña «Hoja» se apaga el texto
// interno, la columna «Tipo de vehículo» y la fila de 2020, y se pone otro título: el diseño publicado queda como lo prepara la hoja. En la hoja, fuera del Live se ve
// todo; con el Live encendido, ni el texto, ni la columna, ni la fila llegan (tampoco en la respuesta de la tabla ni en el documento) y el factor sigue llenando «Pública».
test.describe.configure({ mode: 'serial' })

const BASE = 9191.5
let origen = { id: '', nombre: '' }
let duena = ''
let lead = ''

test.beforeAll(async ({}, info) => {
  ;({ origen, duena, lead } = await prepararGuardado(info.project.name, 'ayulive'))
})

test.afterAll(async () => {
  await limpiarGuardado()
})

const inspector = (page: Page) => page.locator('aside[data-inspector-de-la-hoja]')
const bloque = (page: Page, tipo: string) =>
  inspector(page).locator(`li[data-bloque-de-la-ayuda="${tipo}"]`)
const panel = (page: Page) => page.getByRole('dialog', { name: TITULO_DE_LA_AYUDA })
const tabla = (ayuda: Locator, nombre: string) =>
  ayuda.getByRole('region', { name: `Tabla ${nombre}` })

// @sin-celular: la pestaña Hoja de la configuración se edita en escritorio; el celular no tiene el lienzo del editor.
test('en el inspector se elige qué se ve en el Live: el diseño publicado lleva lo escondido', async ({
  page,
}) => {
  publicarConAyudaEnBloques(origen.id, BASE, AYUDA_SIN_LIVE)
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja')
  await enLaPestana(page, 'Hoja')
  await page.locator('[data-elegir="con_ayuda"]').click()
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'con_ayuda')

  await bloque(page, 'texto').getByRole('checkbox', { name: 'Se ve en el Live' }).click()
  const deTabla = bloque(page, 'tabla')
  await deTabla
    .getByRole('group', { name: 'Columnas que se ven' })
    .getByRole('checkbox', { name: 'Tipo de vehículo' })
    .click()
  const filas = deTabla.getByRole('group', { name: 'Filas que se ven' })
  await expect(filas.getByRole('checkbox')).toHaveCount(3)
  const oculta = filas.getByRole('checkbox', { name: new RegExp(`^${String(ANIO_OCULTO)} · `) })
  await oculta.click()
  await expect(oculta).not.toBeChecked()
  await deTabla.getByLabel('Título en el Live').fill(TITULO_EN_EL_LIVE)

  await guardarDesdeLaBarraDeAbajo(page)
  await expect(page.locator('[data-guardado] [role="status"]')).toHaveText('Se guardó el borrador.')
  const conAyuda = leerElBorradorDelDiseno(origen.id)
    ?.diseno.secciones.flatMap((s) => s.items)
    .find((i) => i.nodo === 'con_ayuda')
  expect(conAyuda?.ayuda).toEqual(ayudaEnElLive(BASE))
  // La publicación pasa por la validación entera de la base y deja, jsonb a jsonb, lo que prepara la hoja.
  publicarElBorradorDelDiseno(origen.id)
  const igual = sql(`
    select (it -> 'ayuda' = $e2e$${JSON.stringify(ayudaEnElLive(BASE))}$e2e$::jsonb)::text
      from public.formulas f, jsonb_array_elements(f.diseno -> 'secciones') s, jsonb_array_elements(s -> 'items') it
     where f.origen_id = ${literal(origen.id)}::uuid and f.estado = 'publicada' and it ->> 'nodo' = 'con_ayuda'`)
  expect(igual).toBe('true')
})

async function abrirLaAyuda(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Ayuda de Con ayuda' }).click()
  return panel(page)
}

test('con el Live encendido, la ayuda llega sin lo escondido y el factor sigue llenando «Pública»', async ({
  page,
}) => {
  publicarConAyudaEnBloques(origen.id, BASE, ayudaEnElLive(BASE))
  await entrar(page, duena, { fresco: true })
  const url = urlDeLaHoja(origen.id, lead)
  await page.goto(url)
  await expect(page.locator('[data-hoja]')).toBeVisible()

  // Fuera del Live, todo: el texto, la columna, las tres filas y el nombre de la tabla. El documento trae el texto.
  let ayuda = await abrirLaAyuda(page)
  await expect(tabla(ayuda, NOMBRE_DE_LA_TABLA).getByRole('row')).toHaveCount(4)
  await expect(ayuda.getByText(TEXTO_INTERNO)).toBeVisible()
  await expect(ayuda.getByRole('columnheader', { name: 'Tipo de vehículo' })).toBeVisible()
  expect(await (await page.request.get(url)).text()).toContain(TEXTO_INTERNO)
  await page.keyboard.press('Escape')
  await expect(ayuda).toBeHidden()

  await encenderElLive(page)
  await cerrarElMenuDelPerfil(page)
  await apartarLaVentanaDelLive(page)
  const respuesta = page.waitForResponse(/rpc\/cotizacion_tabla/)
  ayuda = await abrirLaAyuda(page)
  const leida = (await (await respuesta).json()) as {
    nombre: string
    columnas: { clave: string }[]
    filas: Record<string, unknown>[]
  }
  expect(leida.nombre).toBe(TITULO_EN_EL_LIVE)
  expect(leida.columnas.map((c) => c.clave)).not.toContain('tipo')
  expect(leida.filas.some((f) => 'tipo' in f || f['anio'] === ANIO_OCULTO)).toBe(false)

  const enElLive = tabla(ayuda, TITULO_EN_EL_LIVE)
  await expect(enElLive.getByRole('row')).toHaveCount(3)
  await expect(enElLive.getByRole('columnheader', { name: 'Tipo de vehículo' })).toHaveCount(0)
  await expect(enElLive.getByRole('cell', { name: String(ANIO_OCULTO) })).toHaveCount(0)
  await expect(ayuda.getByText(TEXTO_INTERNO)).toHaveCount(0)
  // Con la cookie del Live, el documento ya no trae el texto escondido.
  expect(await (await page.request.get(url)).text()).not.toContain(TEXTO_INTERNO)

  // El factor de 2018 (una fila que se ve) llena «Pública».
  await ayuda.getByRole('button', { name: /^Usar .*9\.191,50 en «Pública»$/ }).click()
  await expect(ayuda).toBeHidden()
  await expect(celdaDeLaHoja(page, 'pub')).toContainText('9.191,50')
})
