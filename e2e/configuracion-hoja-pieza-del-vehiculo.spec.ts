// @sin-celular-archivo: el editor de la hoja es de Configuración y pide al menos 1.024 px; lo que la hoja dibuja con la pieza va en cotizar-pieza-del-vehiculo.
import { expect, test, type Page } from './soporte/prueba'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import {
  guardarDesdeLaBarraDeAbajo,
  leerElBorradorDelDiseno,
  publicarElBorradorDelDiseno,
  publicarFormulaDeTresSumandos,
} from './soporte/diseno-editor'
import { literal, sql } from './soporte/sql'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// La tarjeta del vehículo como pieza de la hoja en el editor (docs/GLOSARIO.md › «Lugar del vehículo»): un diseño sin ella la dibuja suelta arriba y la lista
// primera en «Sin lugar en la hoja (1)», sin frenar publicar; «Agregar» la pone al final de la primera sección principal sin nivel y la elige; «Quitar» la
// devuelve a «Sin lugar»; elegida suelta, «Ubicar en la hoja» la vuelve a poner; publicada, la versión nueva la trae.
let duena = ''
let origen = { id: '', nombre: '' }

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-vehiculo-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Vera Vehículo' })
  origen = await crearOrigenDeCotizar(proyecto, 'dvehiculo', false)
  publicarFormulaDeTresSumandos(origen.id)
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const lienzo = (page: Page) => page.locator('[data-lienzo-de-la-hoja]')
const inspector = (page: Page) => page.locator('aside[data-inspector-de-la-hoja]')
const LA_PIEZA = '[data-elegir="tarjeta-del-vehiculo"]'
const piezasDeLaBase = (page: Page) =>
  lienzo(page)
    .locator('section[data-seccion="base"] [data-rejilla-de-celdas] > [data-pieza]')
    .evaluateAll((nodos) => nodos.map((n) => n.getAttribute('data-pieza')))

test('V1: la tarjeta del vehículo se agrega desde «Sin lugar», se quita, se vuelve a ubicar desde el inspector y se publica', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja')
  await enLaPestana(page, 'Hoja')
  // Sin la pieza, suelta arriba de las secciones y primera en «Sin lugar».
  await expect(lienzo(page).locator('[data-secciones]').locator(LA_PIEZA)).toHaveCount(0)
  await expect(lienzo(page).locator(LA_PIEZA)).toBeVisible()
  await page.getByRole('button', { name: 'Sin lugar en la hoja (1)', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Sin lugar en la hoja (1)' })
  const fila = drawer.locator('[data-vehiculo-sin-lugar]')
  await expect(fila).toContainText('Va suelta arriba de las secciones.')
  await fila.getByRole('button', { name: 'Agregar «Tarjeta del vehículo»', exact: true }).click()
  await expect(drawer).toBeHidden()
  await expect.poll(() => piezasDeLaBase(page)).toEqual(['precio', 'flete', 'tarjeta-del-vehiculo'])
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'tarjeta-del-vehiculo')
  await expect(page.getByRole('button', { name: /^Sin lugar en la hoja/ })).toHaveCount(0)

  // «Quitar» desde su «⋯» la devuelve a «Sin lugar» y suelta arriba.
  await page
    .getByRole('button', { name: 'Más acciones de la tarjeta del vehículo', exact: true })
    .click()
  await page.getByRole('menuitem', { name: 'Quitar', exact: true }).click()
  await expect(page.getByText('Quitaste la tarjeta del vehículo.')).toBeVisible()
  await expect.poll(() => piezasDeLaBase(page)).toEqual(['precio', 'flete'])
  await expect(
    page.getByRole('button', { name: 'Sin lugar en la hoja (1)', exact: true }),
  ).toBeVisible()

  // Elegida suelta, el inspector ofrece «Ubicar en la hoja».
  await lienzo(page).locator(LA_PIEZA).click()
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'tarjeta-del-vehiculo')
  await inspector(page).getByRole('button', { name: 'Ubicar en la hoja', exact: true }).click()
  await expect.poll(() => piezasDeLaBase(page)).toEqual(['precio', 'flete', 'tarjeta-del-vehiculo'])
  await expect(inspector(page).getByLabel('Ancho', { exact: true })).toHaveValue('12')

  await guardarDesdeLaBarraDeAbajo(page)
  await expect(page.locator('[data-guardado] [role="status"]')).toHaveText(
    'Se guardó el borrador.',
    {
      timeout: 20_000,
    },
  )
  const base = leerElBorradorDelDiseno(origen.id)?.diseno.secciones.find((s) => s.id === 'base')
  expect(base?.items.map((i) => i.tipo)).toEqual(['celda', 'celda', 'vehiculo'])
  publicarElBorradorDelDiseno(origen.id)
  expect(
    sql(
      `select (select jsonb_agg(i ->> 'tipo') from jsonb_array_elements(diseno -> 'secciones') s, jsonb_array_elements(s -> 'items') i where s ->> 'id' = 'base')::text
         from public.formulas where origen_id = ${literal(origen.id)}::uuid and estado = 'publicada' and version = 2`,
    ),
  ).toBe('["celda", "celda", "vehiculo"]')
})
