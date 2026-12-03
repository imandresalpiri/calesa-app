// @sin-celular-archivo: el editor de la hoja es de Configuración y pide al menos 1.024 px; lo que dibuja la hoja en el celular va en cotizar-hoja-rejilla-libre.
import { expect, test, type Page } from './soporte/prueba'
import { enLaPestana } from './soporte/pestanas-del-origen'
import { CONTRASENA, entrar } from './soporte/alta'
import { arrastrarEnElLienzo, arrastrarHastaElLugar } from './soporte/arrastre-del-lienzo'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import {
  leerElBorradorDelDiseno,
  publicarElBorradorDelDiseno,
  publicarFormulaDeTresSumandos,
  guardarDesdeLaBarraDeAbajo,
} from './soporte/diseno-editor'
import {
  disenoDeTresEnFila,
  disenoEnLaRejilla,
  PRECIO_A_LA_IZQUIERDA,
  PRECIO_CON_EL_HUECO,
  publicarLaHojaEnLaRejilla,
} from './soporte/hoja-en-rejilla'
import { publicarLaHojaConTiposDeCambio } from './soporte/hoja-con-tipos-de-cambio'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// La rejilla libre en el editor de la hoja (docs/UX.md › «Cotización: hoja (estados propios)»; docs/GLOSARIO.md › «Posición (en la rejilla)» y «Lugar libre (de la
// rejilla)»), en la vista «Grande»: «Precio» llevado a la columna 7 de su fila deja libre la mitad izquierda (el hueco se guarda y la base lo publica); soltar
// «Flete» sobre «Precio» no empuja a nadie; el alto crece en filas con Alt+Shift+↓ y con el borde inferior; el «Ancho» del inspector no mueve a las vecinas y
// apaga con su motivo la columna en la que se pisaría con otra. Ninguna prueba mide cajas: el lugar de cada pieza se lee de su estilo en línea y de sus clases.
// Lo que la hoja dibuja con ese diseño, en escritorio y en el celular, va en `cotizar-hoja-rejilla-libre.spec.ts`.
test.describe.configure({ mode: 'serial' })

let duena = ''
let editor = { id: '', nombre: '' }

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-rejilla-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Rejilla' })
  editor = await crearOrigenDeCotizar(proyecto, 'drejilla', false)
  publicarLaHojaEnLaRejilla(editor.id, PRECIO_A_LA_IZQUIERDA)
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
const anuncio = (page: Page) => page.locator('[data-anuncio-de-la-hoja]')
const campo = (page: Page, etiqueta: string) =>
  inspector(page).getByLabel(etiqueta, { exact: true })

async function abrirElEditor(page: Page) {
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, editor.id, 'hoja', 'vista=1920')
  await enLaPestana(page, 'Hoja')
  await expect(lienzo(page)).toHaveAttribute('data-vista', '1920')
}

async function elegir(page: Page, pieza: string) {
  await boton(page, pieza).click()
  await expect(inspector(page)).toHaveAttribute('data-pieza', pieza)
}

async function guardarElBorrador(page: Page) {
  await guardarDesdeLaBarraDeAbajo(page)
  await expect(page.locator('[data-guardado] [role="status"]')).toHaveText('Se guardó el borrador.')
}

// El lugar de cada pieza del lienzo como lo escribe el editor: su columna, fila y alto (las variables del estilo en línea) y su ancho (las clases `col-span`).
// No mide: dos lecturas iguales son el mismo lugar en la rejilla. Las de `row-span` no cuentan: su prefijo es el corte de la sección, que se corre con el ancho
// de la más angosta (docs/GLOSARIO.md › «Rejilla de la hoja»).
const lugaresEnElLienzo = (page: Page) =>
  lienzo(page)
    .locator('[data-pieza]')
    .evaluateAll((piezas) =>
      Object.fromEntries(
        piezas.map((p) => [
          p.getAttribute('data-pieza') ?? '',
          `${(p.getAttribute('style') ?? '').replaceAll(/\s+/g, '')} ${(
            p.getAttribute('class') ?? ''
          )
            .split(/\s+/)
            .filter((c) => c.includes('col-span-'))
            .join(' ')}`,
        ]),
      ),
    )
const sinLa = (lugares: Record<string, string>, pieza: string) =>
  Object.fromEntries(Object.entries(lugares).filter(([p]) => p !== pieza))

const itemsDeLaBase = (origenId: string) =>
  leerElBorradorDelDiseno(origenId)?.diseno.secciones.find((s) => s.id === 'base')?.items ?? []

test('R1: «Precio» a la columna 7 de su fila deja libre la mitad izquierda: el borrador guarda el hueco y la base lo publica', async ({
  page,
}, info) => {
  await abrirElEditor(page)
  await capturar(page, info, 'antes')
  await elegir(page, 'precio')
  const antes = await lugaresEnElLienzo(page)
  await arrastrarHastaElLugar(page, 'precio', 'Columna 7, fila 1', () =>
    capturar(page, info, 'marca-libre'),
  )
  await expect(anuncio(page)).toHaveText('Moviste «Precio» a la columna 7, fila 1.')
  await expect(campo(page, 'Columna')).toHaveValue('7')
  await expect(lugar(page, 'precio')).toHaveAttribute('style', /--pieza-columna: ?7(;|$)/)
  // Tailwind pone `col-span-6` (la forma abreviada) antes que `col-start-(--pieza-columna)`: si no, el ancho borraría la columna.
  await expect(lugar(page, 'precio')).toHaveCSS('grid-column-start', '7')
  // Nada más se corrió: «Flete» sigue debajo, en la columna 1.
  expect(sinLa(await lugaresEnElLienzo(page), 'precio')).toEqual(sinLa(antes, 'precio'))
  await capturar(page, info, 'hueco')

  await guardarElBorrador(page)
  await page.reload()
  await expect(campo(page, 'Columna')).toHaveValue('7')
  expect(itemsDeLaBase(editor.id).map((i) => [i.nodo, i.posicion, i.ancho])).toEqual([
    ['precio', PRECIO_CON_EL_HUECO, 6],
    ['flete', { columna: 1, fila: 2 }, 6],
  ])
  // Es el diseño que dibuja la hoja de cotizar-hoja-rejilla-libre, y la base lo valida entero al publicarlo.
  expect(leerElBorradorDelDiseno(editor.id)?.diseno.secciones).toEqual(
    disenoEnLaRejilla(PRECIO_CON_EL_HUECO).secciones,
  )
  publicarElBorradorDelDiseno(editor.id)
  expect(
    sql(
      `select version from public.formulas where origen_id = ${literal(editor.id)}::uuid and estado = 'publicada'`,
    ),
  ).toBe('2')
})

test('R2: soltar «Flete» sobre «Precio» no empuja: la marca dice que ahí está y ninguna pieza cambia de lugar', async ({
  page,
}, info) => {
  await abrirElEditor(page)
  await elegir(page, 'flete')
  const antes = await lugaresEnElLienzo(page)
  await arrastrarEnElLienzo(page, 'flete', boton(page, 'precio'), {
    marca: 'pisa',
    antesDeSoltar: async () => {
      await expect(page.locator('[data-marca-de-soltar="pisa"]')).toHaveText('Ahí está «Precio».')
      await capturar(page, info, 'marca-pisa')
    },
  })
  await expect(anuncio(page)).toHaveText('No se movió: ahí está «Precio».')
  expect(await lugaresEnElLienzo(page)).toEqual(antes)
})

test('R3: el alto en filas: Alt+Shift+↓ da 2 y el borde inferior llevado a la fila libre, 3; las vecinas no se mueven', async ({
  page,
}) => {
  await abrirElEditor(page)
  await elegir(page, 'precio')
  const vecinas = sinLa(await lugaresEnElLienzo(page), 'precio')
  await expect(campo(page, 'Alto')).toHaveValue('1')
  await boton(page, 'precio').focus()
  await page.keyboard.press('Alt+Shift+ArrowDown')
  await expect(campo(page, 'Alto')).toHaveValue('2')
  // El borde inferior hasta el «+» de «Base», en la fila que sigue: una más.
  const borde = page.locator('[data-borde-del-tamano="inferior"]')
  await expect(borde).toHaveAccessibleName('Alto de «Precio»: 2 filas')
  const hueco = lienzo(page).locator('section[data-seccion="base"] [data-hueco-para-sumar]')
  await borde.dragTo(hueco, { steps: 10, force: true })
  await expect(campo(page, 'Alto')).toHaveValue('3')
  await expect(lugar(page, 'precio')).toHaveAttribute('style', /--pieza-alto: ?3(;|$)/)
  expect(sinLa(await lugaresEnElLienzo(page), 'precio')).toEqual(vecinas)
  await guardarElBorrador(page)
  expect(itemsDeLaBase(editor.id).find((i) => i.nodo === 'precio')?.alto).toBe(3)
})

test('R4: el «Ancho» del inspector no mueve a las vecinas, y la columna en la que se pisaría con «Precio» va apagada con su motivo', async ({
  page,
}, info) => {
  await abrirElEditor(page)
  await elegir(page, 'flete')
  const vecinas = sinLa(await lugaresEnElLienzo(page), 'flete')
  await expect(campo(page, 'Ancho')).toHaveValue('6')
  await campo(page, 'Ancho').selectOption('4')
  await expect(lugar(page, 'flete')).toHaveCSS('grid-column-end', 'span 4')
  expect(sinLa(await lugaresEnElLienzo(page), 'flete')).toEqual(vecinas)
  // «Flete» (4 columnas, fila 2) desde la 8 ocuparía la 8 a la 11, donde está «Precio» (columnas 7 a 12, filas 1 a 3); desde la 3, no.
  const columna = campo(page, 'Columna')
  await expect(columna.locator('option[value="8"]')).toBeDisabled()
  await expect(columna.locator('option[value="8"]')).toHaveText('8 — se pisa con «Precio»')
  await expect(columna.locator('option[value="3"]')).toBeEnabled()
  await guardarElBorrador(page)
  expect(itemsDeLaBase(editor.id).find((i) => i.nodo === 'flete')?.ancho).toBe(4)
  await capturar(page, info, 'despues')
})

// Las celdas de tipo de cambio cambian de ancho como cualquier otra pieza (docs/LECCIONES.md › «Por módulo» › «cotizaciones»): con lugar libre al lado, por teclado, por el borde y desde el
// inspector; el borrador lo guarda y recargar lo conserva (lo que dibuja la hoja de cotizar con ese ancho, en `cotizar-hoja-rejilla-libre.spec.ts`).
test('R5: «TC oficial» con lugar libre cambia de ancho con Alt+Shift+→, con el borde y desde el inspector', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'dcambio', false)
  publicarLaHojaConTiposDeCambio(origen.id, 'lugar-libre')
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja', 'vista=1920&pieza=tc_oficial')
  await enLaPestana(page, 'Hoja')
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'tc_oficial')
  const ancho = campo(page, 'Ancho')
  await expect(ancho).toHaveValue('4')
  const borde = page.locator('[data-borde-del-tamano="derecho"]')
  await expect(borde).toHaveAccessibleName('Ancho de «TC oficial»: 4 de 12 columnas')
  await boton(page, 'tc_oficial').focus()
  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expect(ancho).toHaveValue('5')
  await expect(anuncio(page)).toHaveText('«TC oficial» mide 5 columnas y 1 fila.')
  // El borde llevado sobre «TC paralelo» crece, y no más allá de la columna 8: ella empieza en la 9.
  await borde.dragTo(boton(page, 'paralelo'), { steps: 10, force: true })
  await expect.poll(async () => Number(await ancho.inputValue())).toBeGreaterThan(5)
  expect(Number(await ancho.inputValue())).toBeLessThanOrEqual(8)
  await ancho.selectOption('6')
  await expect(lugar(page, 'tc_oficial')).toHaveCSS('grid-column-end', 'span 6')
  await guardarElBorrador(page)
  await page.reload()
  await expect(campo(page, 'Ancho')).toHaveValue('6')
  const items = leerElBorradorDelDiseno(origen.id)?.diseno.secciones.find(
    (s) => s.id === 'cambio',
  )?.items
  expect(items?.find((i) => i.nodo === 'tc_oficial')?.ancho).toBe(6)
})

test('R6: con la fila llena el motivo lo dice (teclado, inspector) y la vista que apila no calla el borde', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'dfilla', false)
  publicarLaHojaConTiposDeCambio(origen.id, 'fila-llena')
  await entrar(page, duena, { fresco: true })
  // «Celular», elegida a propósito, apila las piezas: el borde dice por qué no se arrastra. «Laptop» no apila (`configuracion-hoja-celdas-angostas.spec.ts`).
  await abrirLaFormula(page, origen.id, 'hoja', 'vista=412&pieza=paralelo')
  await enLaPestana(page, 'Hoja')
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'paralelo')
  const apilado = page.locator('[data-borde-del-tamano="derecho"]')
  await expect(apilado).toBeVisible()
  await apilado.click({ force: true })
  await expect(anuncio(page)).toHaveText(
    'En esta vista las piezas se apilan: elige una vista más ancha para cambiar su tamaño.',
  )

  await abrirLaFormula(page, origen.id, 'hoja', 'vista=1920&pieza=tc_oficial')
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'tc_oficial')
  const ancho = campo(page, 'Ancho')
  await expect(ancho).toHaveValue('4')
  await boton(page, 'tc_oficial').focus()
  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expect(anuncio(page)).toHaveText('No crece: «TC paralelo» está al lado.')
  await expect(ancho.locator('option[value="5"]')).toBeDisabled()
  await expect(ancho.locator('option[value="5"]')).toHaveText('5 — se pisa con «TC paralelo»')
  // Achicar siempre entra.
  await ancho.selectOption('3')
  await expect(ancho).toHaveValue('3')
  await expect(lugar(page, 'tc_oficial')).toHaveClass(/col-span-3/)
})

// Tailwind escribe `content-end` como `flex-end` y Chromium lo devuelve como `flow-end`: cualquiera de los finales.
const AL_FINAL = /(^|[\s-])end$/

// La alineación de la sección (docs/GLOSARIO.md › «Alineación (de la sección)»): «Extras», junto a «Base» (más alta) en la misma fila, puesta en «Abajo»
// desde el inspector pega sus filas al borde de abajo en el lienzo y, publicada, en la hoja; «Resumen» sigue arriba. Arrastrar «Aduana» desde donde se ve
// la deja en su fila: el lienzo suma lo que sobra arriba. Sin medir cajas (el archivo no corre en el celular): lo que se ve, a 1.920 y a 412 px, lo mide R8
// de cotizar-hoja-rejilla-libre.
test('R7: «Piezas, por defecto: Abajo» en «Extras» pega «Aduana» abajo en el lienzo, se arrastra en su fila y sale así en la hoja; «Resumen» sigue arriba', async ({
  page,
}, info) => {
  const origen = await crearOrigenDeCotizar(info.project.name, 'dabajo', false)
  publicarFormulaDeTresSumandos(origen.id, disenoDeTresEnFila())
  await entrar(page, duena, { fresco: true })
  await abrirLaFormula(page, origen.id, 'hoja', 'vista=1920&pieza=seccion-extras')
  await enLaPestana(page, 'Hoja')
  await expect(inspector(page)).toHaveAttribute('data-pieza', 'seccion-extras')
  const piezas = inspector(page).getByRole('group', { name: 'Piezas, por defecto' })
  await expect(piezas.getByRole('radio', { name: 'Arriba', exact: true })).toBeChecked()
  await piezas.getByText('Abajo', { exact: true }).click()
  await expect(piezas.getByRole('radio', { name: 'Abajo', exact: true })).toBeChecked()
  const celdasDelLienzo = (id: string) =>
    lienzo(page).locator(`[data-seccion="${id}"] [data-rejilla-de-celdas]`)
  await expect(celdasDelLienzo('extras')).toHaveCSS('align-content', AL_FINAL)
  await expect(celdasDelLienzo('resumen')).not.toHaveCSS('align-content', AL_FINAL)
  await capturar(page, info, 'lienzo-abajo')
  await elegir(page, 'aduana')
  await arrastrarHastaElLugar(page, 'aduana', 'Columna 7, fila 1', () =>
    capturar(page, info, 'marca-abajo'),
  )
  await expect(anuncio(page)).toHaveText('Moviste «Aduana» a la columna 7, fila 1.')
  await guardarElBorrador(page)
  const secciones = leerElBorradorDelDiseno(origen.id)?.diseno.secciones.map((s) => [
    s.id,
    s.alineacion,
    s.items.map((i) => [i.nodo, i.posicion]),
  ])
  expect(secciones).toEqual([
    [
      'base',
      undefined,
      [
        ['precio', { columna: 1, fila: 1 }],
        ['flete', { columna: 1, fila: 3 }],
      ],
    ],
    ['extras', 'abajo', [['aduana', { columna: 7, fila: 1 }]]],
    ['resumen', undefined, [['total', { columna: 1, fila: 1 }]]],
  ])
  publicarElBorradorDelDiseno(origen.id)
  expect(
    sql(
      `select version from public.formulas where origen_id = ${literal(origen.id)}::uuid and estado = 'publicada'`,
    ),
  ).toBe('2')

  await page.goto(`/cotizaciones/nuevo?origen=${origen.id}`)
  // La rejilla de celdas de una sección de la hoja: el `div` que sigue a su título.
  const celdasDeLaHoja = (id: string) =>
    page.locator(`[data-secciones] [data-seccion="${id}"] > div`)
  await expect(celdasDeLaHoja('extras').locator('[data-nodo="aduana"]')).toBeVisible()
  await expect(celdasDeLaHoja('extras')).toHaveCSS('align-content', AL_FINAL)
  await expect(celdasDeLaHoja('resumen')).not.toHaveCSS('align-content', AL_FINAL)
  await capturar(page, info, 'hoja-abajo')
})
