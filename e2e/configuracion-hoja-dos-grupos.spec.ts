// @sin-celular-archivo: el editor de la hoja es de Configuración y pide al menos 1.024 px; lo que dibuja la hoja en el celular va en cotizar-hoja-rejilla-libre.
import { expect, test, type Page } from './soporte/prueba'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { CONTRASENA, entrar } from './soporte/alta'
import { arrastrarHastaElLugar } from './soporte/arrastre-del-lienzo'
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
import { disenoDeDosGrupos } from './soporte/hoja-en-rejilla'
import { capturar } from './soporte/recorrido'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// La alineación de la pieza (docs/GLOSARIO.md › «Alineación (de la sección)»): en «Extras», «Flete» (fila 1) puesta en «Abajo» desde su inspector lleva su
// marca, va después de «Aduana» (fila 2, que sigue a la sección) y se dibuja en otra fila; lo que se arrastra, se anuncia y se guarda sigue en la fila del
// diseño. Lo que se ve, a 1.920 y a 412 px, lo mide R9 de cotizar-hoja-rejilla-libre.
let duena = ''

test.beforeAll(async ({}, info) => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-grupos-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Gala Grupos' })
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const lienzo = (page: Page) => page.locator('[data-lienzo-de-la-hoja]')
const inspector = (page: Page) => page.locator('aside[data-inspector-de-la-hoja]')
const boton = (page: Page, pieza: string) => page.locator(`[data-elegir="${pieza}"]`)
const lugar = (page: Page, pieza: string) => lienzo(page).locator(`[data-pieza="${pieza}"]`)

test('«Va: Abajo» en «Flete» la marca y la dibuja después de «Aduana»; se arrastra en su fila del diseño, se guarda y sale así en la hoja', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'dgrupos', false)
  publicarFormulaDeTresSumandos(origen.id, disenoDeDosGrupos())
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja', 'vista=1920&pieza=flete')
  await enLaPestana(page, 'Hoja')
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'flete')
  const extras = lienzo(page).locator('[data-seccion="extras"]')
  const enOrden = () =>
    extras
      .locator('[data-pieza]')
      .evaluateAll((piezas) => piezas.map((p) => p.getAttribute('data-pieza')))
  expect(await enOrden()).toEqual(['flete', 'aduana'])
  const va = inspector(page).getByRole('group', { name: 'Va', exact: true })
  await expect(va.getByRole('radio', { name: 'Como la sección' })).toBeChecked()
  // «Arriba» en una sección que va arriba no la mueve, pero ya no la sigue: lleva su marca.
  await va.getByText('Arriba', { exact: true }).click()
  await expect(boton(page, 'flete')).toHaveAccessibleDescription('Va arriba')
  expect(await enOrden()).toEqual(['flete', 'aduana'])
  await va.getByText('Abajo', { exact: true }).click()
  await expect(va.getByRole('radio', { name: 'Abajo', exact: true })).toBeChecked()

  await expect(boton(page, 'flete').locator('[data-va="abajo"]')).toHaveAttribute(
    'title',
    'Va abajo',
  )
  await expect(boton(page, 'flete')).toHaveAccessibleDescription('Va abajo')
  await expect(boton(page, 'aduana').locator('[data-va]')).toHaveCount(0)
  await expect.poll(enOrden).toEqual(['aduana', 'flete'])
  await expect(lugar(page, 'aduana')).toHaveCSS('grid-row-start', '1')
  // Después de la de «Aduana» y de la pista que se queda con lo que sobra.
  await expect(lugar(page, 'flete')).toHaveCSS('grid-row-start', '3')
  await expect(inspector(page).getByLabel('Fila', { exact: true })).toHaveValue('1')
  await capturar(page, info, 'lienzo-dos-grupos')

  await arrastrarHastaElLugar(page, 'flete', 'Columna 7, fila 1', () =>
    capturar(page, info, 'marca-dos-grupos'),
  )
  await expect(page.locator('[data-anuncio-de-la-hoja]')).toHaveText(
    'Moviste «Flete» a la columna 7, fila 1.',
  )
  await guardarDesdeLaBarraDeAbajo(page)
  await expect(page.locator('[data-guardado] [role="status"]')).toHaveText('Se guardó el borrador.')
  const guardada = leerElBorradorDelDiseno(origen.id)?.diseno.secciones.find(
    (s) => s.id === 'extras',
  )
  expect(guardada?.alineacion).toBeUndefined()
  expect(guardada?.items.map((i) => [i.nodo, i.posicion, i.alineacion])).toEqual([
    ['flete', { columna: 7, fila: 1 }, 'abajo'],
    ['aduana', { columna: 1, fila: 2 }, undefined],
  ])
  publicarElBorradorDelDiseno(origen.id)

  await page.goto(`/cotizaciones/nuevo?origen=${origen.id}`)
  const deLaHoja = page.locator('[data-secciones] [data-seccion="extras"] > div > [data-nodo]')
  await expect(deLaHoja).toHaveCount(2)
  expect(await deLaHoja.evaluateAll((es) => es.map((e) => e.getAttribute('data-nodo')))).toEqual([
    'aduana',
    'flete',
  ])
  await capturar(page, info, 'hoja-dos-grupos')
})
