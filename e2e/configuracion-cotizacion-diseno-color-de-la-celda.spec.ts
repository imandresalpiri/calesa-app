// @sin-celular-archivo: editor de Configuración que se usa en una pantalla de al menos 1.024 px; el celular ve la hoja en sólo lectura con su aviso.
import { expect, test, type Locator, type Page } from './soporte/prueba'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { barraDeLaFormula } from './soporte/barra-de-la-formula'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import {
  borrarTonoDePrueba,
  cerrarElInspector,
  crearTonoDePrueba,
  guardarDesdeLaBarraDeAbajo,
  leerElBorradorDelDiseno,
  publicarFormulaConGrupo,
} from './soporte/diseno-editor'
import { literal, sql } from './soporte/sql'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// El color de una celda (docs/GLOSARIO.md › «Color (del catálogo)»; docs/UX.md › «Cotización: hoja (estados propios)» › «Aspecto»): en el inspector de una
// celda, «Color» elige uno del catálogo que pisa al de su grupo sólo en ella; «Como su grupo (…)» quita el dato. Sobre la fórmula de tres sumandos con «Precio» y
// «Flete» en el grupo «Compra»: el lienzo lo pinta sin guardar, publicado lo pinta la hoja de cotizar sólo en «Precio» y «Como su grupo» lo quita del borrador.

let duena = ''
let origen = { id: '', nombre: '' }
// Los dos colores de prueba: el del grupo y el propio de «Precio».
let colores = { grupo: '', celda: '' }

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  colores = { grupo: `e2e_celda_grupo_${proyecto}`, celda: `e2e_celda_propio_${proyecto}` }
  for (const clave of Object.values(colores)) {
    borrarTonoDePrueba(clave)
    crearTonoDePrueba(clave)
  }
  duena = correoDePrueba(`duena-color-celda-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Celia Color' })
  origen = await crearOrigenDeCotizar(proyecto, 'dcolorcelda', false)
  publicarFormulaConGrupo(origen.id, colores.grupo)
})

test.afterAll(async () => {
  // Primero los orígenes: sus fórmulas nombran los colores de prueba (un color en uso no se elimina).
  borrarOrigenesDeCotizar()
  for (const clave of Object.values(colores)) borrarTonoDePrueba(clave)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const lienzo = (page: Page) => page.locator('[data-lienzo-de-la-hoja]')
const inspector = (page: Page) => page.locator('aside[data-inspector-de-la-hoja]')
// La XCell de un nodo dentro de un lugar (el lienzo o la hoja de cotizar): lleva el tono con que se pinta.
const xcellDe = (lugar: Locator, nodo: string) =>
  lugar.locator(`[data-nodo="${nodo}"] [data-xcell]`).first()
const estado = (page: Page) => page.locator('[data-guardado] [role="status"]')

async function elegirPrecio(page: Page) {
  await abrirLaFormula(page, origen.id, 'hoja')
  await enLaPestana(page, 'Hoja')
  await page.locator('[data-elegir="precio"]').click()
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'precio')
}

async function guardarElBorrador(page: Page) {
  await guardarDesdeLaBarraDeAbajo(page)
  await expect(estado(page)).toHaveText('Se guardó el borrador.', { timeout: 20_000 })
}

// «Precio» del borrador tal como quedó en la base.
const precioDelBorrador = () =>
  leerElBorradorDelDiseno(origen.id)
    ?.diseno.secciones.flatMap((s) => s.items)
    .find((i) => i.nodo === 'precio')

test('elige el color de una celda, lo publica, cotizar lo pinta sólo en esa celda y «Como su grupo» lo quita', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await elegirPrecio(page)
  // Sin color propio, la opción vacía nombra el del grupo por su nombre en el catálogo.
  const color = inspector(page).getByLabel('Color', { exact: true })
  const comoSuGrupo = `Como su grupo (E2E ${colores.grupo})`
  await expect(color.locator('option:checked')).toHaveText(comoSuGrupo)
  await expect(xcellDe(lienzo(page), 'precio')).toHaveAttribute('data-tono', colores.grupo)
  await color.selectOption({ label: `E2E ${colores.celda}` })
  // El lienzo lo pinta sin guardar: «Precio» con el suyo y su vecina del mismo grupo con el del grupo.
  await expect(xcellDe(lienzo(page), 'precio')).toHaveAttribute('data-tono', colores.celda)
  await expect(xcellDe(lienzo(page), 'flete')).toHaveAttribute('data-tono', colores.grupo)
  await guardarElBorrador(page)
  expect(precioDelBorrador()?.tono).toBe(colores.celda)

  // Publicado desde la barra (el inspector, un drawer, tapa «Publicar…»), la hoja de cotizar lo pinta sólo en «Precio».
  await cerrarElInspector(page)
  await barraDeLaFormula(page).getByRole('button', { name: 'Publicar…', exact: true }).click()
  const modal = page.getByRole('dialog', { name: 'Publicar el borrador' })
  await modal.getByLabel('Nota').fill('El color de «Precio»')
  await modal.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(modal).toBeHidden()
  await expect
    .poll(() =>
      sql(
        `select version from public.formulas where origen_id = ${literal(origen.id)}::uuid and estado = 'publicada'`,
      ),
    )
    .toBe('2')
  await page.goto(`/cotizaciones/nuevo?origen=${origen.id}`)
  const hoja = page.locator('[data-secciones]')
  await expect(xcellDe(hoja, 'precio')).toHaveAttribute('data-tono', colores.celda)
  await expect(xcellDe(hoja, 'flete')).toHaveAttribute('data-tono', colores.grupo)

  // «Como su grupo» quita el dato: el borrador guardado vuelve a no tenerlo y el lienzo sigue al grupo.
  await elegirPrecio(page)
  await color.selectOption({ label: comoSuGrupo })
  await expect(xcellDe(lienzo(page), 'precio')).toHaveAttribute('data-tono', colores.grupo)
  await guardarElBorrador(page)
  expect(precioDelBorrador()).toBeDefined()
  expect(precioDelBorrador()).not.toHaveProperty('tono')
})
