import { expect, test, type Locator, type Page } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { cajaDe, clavesDe, ordenDelTab, pegadoAbajo } from './soporte/arriba-y-abajo'
import { limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import { quieto } from './soporte/esperas'
import { esMovil } from './soporte/inventario'
import { literal, sql } from './soporte/sql'

// El alta de vehículo configurable por origen (docs/GLOSARIO.md › «Acomodo del alta», «Campo que abre activo», «Vehículo creado»): la dueña lleva
// «Precio» a «Datos principales» en la pestaña «Alta» del origen y el modal del alta se dibuja así; «Crear vehículo» abre «Vehículo creado» con sus
// salidas; el campo que abre activo es el de la persona, si no el del origen, si no el de fábrica. El origen es manual y cotiza (lo de fábrica abre
// en el título). Mientras lee el acomodo, el esqueleto mide lo que el formulario.
test.describe.configure({ mode: 'serial' })

let origen = { id: '', nombre: '' }
let duena = ''

test.beforeAll(async ({}, info) => {
  ;({ origen, duena } = await prepararGuardado(info.project.name, 'altaconf'))
})

test.afterAll(async () => {
  await limpiarGuardado()
})

const LECTURA_DEL_ALTA = '**/rest/v1/vehiculos_alta_por_origen*'

const alta = (page: Page) => page.getByRole('dialog', { name: 'Nuevo vehículo' })
const creadoDe = (page: Page, titulo: string) =>
  page.getByRole('dialog', { name: `Vehículo creado · ${titulo}` })
const tarjeta = (dialogo: Locator, id: string) => dialogo.locator(`[data-tarjeta-del-alta="${id}"]`)
const controlesDe = (lugar: Locator): Promise<string[]> =>
  lugar
    .locator('[data-control-del-alta]')
    .evaluateAll((nodos) => nodos.map((n) => n.getAttribute('data-control-del-alta') ?? ''))
const salidasDelPie = (dialogo: Locator): Promise<string[]> =>
  dialogo
    .locator('[data-slot="dialog-footer"]')
    .locator('a, button')
    .evaluateAll((nodos) => nodos.map((n) => n.textContent.trim()))

const idDe = (titulo: string) =>
  sql(
    `select id from public.vehiculos where origen_id = ${literal(origen.id)}::uuid and titulo = ${literal(titulo)}`,
  )

async function abrirElAlta(page: Page): Promise<Locator> {
  await page.goto(`/vehiculos?origen=${origen.id}&panel=nuevo`)
  await expect(alta(page)).toBeVisible()
  return alta(page)
}

// Abre el alta y espera el foco en el campo que abre activo; la cierra (sin nada escrito, no pregunta).
async function abreEn(page: Page, etiqueta: string): Promise<void> {
  const dialogo = await abrirElAlta(page)
  await expect(dialogo.getByLabel(etiqueta, { exact: true })).toBeFocused({ timeout: 10_000 })
  await page.keyboard.press('Escape')
  await expect(dialogo).toBeHidden()
}

test('E2E mientras lee el acomodo, el esqueleto mide lo mismo que el formulario', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  // La lectura del alta espera hasta que se mide el esqueleto.
  let soltar = () => {}
  const medido = new Promise<void>((listo) => {
    soltar = listo
  })
  await page.route(LECTURA_DEL_ALTA, async (ruta) => {
    await medido
    await ruta.continue()
  })
  const dialogo = await abrirElAlta(page)
  const esqueleto = dialogo.locator('[data-esqueleto-del-alta]')
  await expect(esqueleto).toBeVisible()
  await expect(dialogo.getByRole('button', { name: 'Crear vehículo' })).toBeDisabled()
  await quieto(dialogo)
  const antes = await esqueleto.boundingBox()
  soltar()
  const formulario = dialogo
    .locator('form[id]')
    .filter({ has: page.locator('[data-tarjeta-del-alta]') })
  await expect(formulario.getByLabel('Título (obligatorio)')).toBeFocused({ timeout: 10_000 })
  await expect(esqueleto).toHaveCount(0)
  const despues = await formulario.boundingBox()
  expect(antes).not.toBeNull()
  expect(despues).not.toBeNull()
  expect(
    Math.abs((despues?.height ?? 0) - (antes?.height ?? 0)),
    'el alto no salta',
  ).toBeLessThanOrEqual(1)
  expect(
    Math.abs((despues?.width ?? 0) - (antes?.width ?? 0)),
    'el ancho no salta',
  ).toBeLessThanOrEqual(1)
  await page.unroute(LECTURA_DEL_ALTA)
})

// @sin-celular: el editor del acomodo de la pestaña «Alta» sólo existe desde 1024 px de ancho
test('E2E la dueña lleva «Precio» a «Datos principales», el alta se dibuja así y «Vehículo creado» ofrece cotizarlo', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/configuracion/origenes/${origen.id}/alta?vista=escritorio`)
  await expect(page.locator('[data-editor-del-acomodo]')).toBeVisible()
  await page.locator('[data-elegir="campo-precio"]').click()
  const inspector = page.locator('aside[data-inspector-del-acomodo]')
  await expect(inspector).toHaveAttribute('data-pieza', 'campo-precio')
  await inspector
    .getByLabel('Tarjeta', { exact: true })
    .selectOption({ label: 'Datos principales' })
  const barra = page.getByRole('toolbar', { name: 'Barra del acomodo' })
  await barra.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(barra.getByRole('status')).toHaveText('Se guardó el acomodo.')
  expect(
    sql(
      `select t->>'id' from public.vehiculos_alta_por_origen, jsonb_array_elements(acomodo->'tarjetas') t where origen_id = ${literal(origen.id)}::uuid and t->'campos' @> '[{"clave": "precio"}]'`,
    ),
  ).toBe('principales')

  // El alta, con «Precio» al final de «Datos principales» y su tarjeta de fábrica sin él.
  const dialogo = await abrirElAlta(page)
  await expect(dialogo.getByLabel('Título (obligatorio)')).toBeFocused({ timeout: 10_000 })
  expect((await controlesDe(tarjeta(dialogo, 'principales'))).at(-1)).toBe('precio')
  expect(await controlesDe(tarjeta(dialogo, 'precio'))).not.toContain('precio')

  // «Crear vehículo» abre «Vehículo creado»: «Crear otro vehículo», «Cotizar este vehículo» y «Ver la ficha», la principal, con el foco.
  await dialogo.getByLabel('Título (obligatorio)').fill('Alta configurable uno')
  await dialogo.getByRole('button', { name: 'Crear vehículo', exact: true }).click()
  const uno = creadoDe(page, 'Alta configurable uno')
  await expect(uno).toBeVisible()
  await expect(dialogo).toBeHidden()
  expect(await salidasDelPie(uno)).toEqual([
    'Crear otro vehículo',
    'Cotizar este vehículo',
    'Ver la ficha',
  ])
  await expect(uno.getByRole('link', { name: 'Ver la ficha' })).toBeFocused()
  await expect(page).toHaveURL(/[?&]panel=vehiculo-creado(&|$)/)
  await expect(page).toHaveURL(new RegExp(`[?&]para=${idDe('Alta configurable uno')}`))

  // «Crear otro vehículo» vuelve al alta, vacía y en el campo que abre activo.
  await uno.getByRole('button', { name: 'Crear otro vehículo' }).click()
  await expect(uno).toBeHidden()
  await expect(dialogo.getByLabel('Título (obligatorio)')).toBeFocused({ timeout: 10_000 })
  await expect(dialogo.getByLabel('Título (obligatorio)')).toHaveValue('')
  await page.keyboard.type('Alta configurable dos')
  await page.keyboard.press('Enter')
  const dos = creadoDe(page, 'Alta configurable dos')
  await expect(dos).toBeVisible()

  // «Cotizar este vehículo» abre la hoja de ese origen con el vehículo elegido.
  await dos.getByRole('link', { name: 'Cotizar este vehículo' }).click()
  await expect(page).toHaveURL(
    new RegExp(
      `/cotizaciones/nuevo\\?origen=${origen.id}&vehiculo=${idDe('Alta configurable dos')}`,
    ),
  )
  await expect(page.getByRole('button', { name: /^Vehículo:/ })).toContainText(
    'Alta configurable dos',
  )
})

// @sin-celular: el campo que abre activo del origen se elige en Configuración, que no se prueba en el celular
test('E2E el campo que abre activo: el del origen, el que elige la persona en su perfil y, si lo quita, otra vez el del origen', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/configuracion/origenes/${origen.id}/alta?panel=campo-activo`)
  const modal = page.getByRole('dialog', { name: 'Campo que abre activo' })
  const delOrigen = modal.getByRole('combobox', { name: 'Campo que abre activo', exact: true })
  await expect(delOrigen.locator('option:checked')).toHaveText('De fábrica (Título)')
  await delOrigen.selectOption({ label: 'Marca' })
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(modal).toBeHidden()
  await expect(page.getByText('Campo que abre activo guardado.')).toBeVisible()
  expect(
    sql(
      `select campo_activo from public.vehiculos_alta_por_origen where origen_id = ${literal(origen.id)}::uuid`,
    ),
  ).toBe('marca')
  await abreEn(page, 'Marca')

  // En su perfil elige «VIN» para este origen, y el alta abre ahí.
  await page.goto('/perfil?panel=nuevo-vehiculo-abre-en')
  const perfil = page.getByRole('dialog', { name: 'Nuevo vehículo abre en' })
  const propio = perfil.getByRole('combobox', { name: origen.nombre, exact: true })
  await expect(propio).toBeEnabled()
  await expect(propio.locator('option:checked')).toHaveText('Lo que pone el origen (Marca)')
  await propio.selectOption({ label: 'VIN' })
  await perfil.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(perfil).toBeHidden()
  await expect(page.getByRole('region', { name: 'Preferencias', exact: true })).toContainText('VIN')
  await abreEn(page, 'VIN')

  // Si vuelve a «Lo que pone el origen», abre otra vez en «Marca».
  await page.goto('/perfil?panel=nuevo-vehiculo-abre-en')
  await expect(propio).toBeEnabled()
  await expect(propio.locator('option:checked')).toHaveText('VIN')
  await propio.selectOption({ label: 'Lo que pone el origen (Marca)' })
  await perfil.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(perfil).toBeHidden()
  await abreEn(page, 'Marca')
})

test('E2E con «Título» abajo y «Precio» en una tarjeta «Abajo»: el título va pegado al borde inferior y «Precio» después de todas', async ({
  page,
}) => {
  const lugar = (id: string, columna: number, fila: number, ancho: number) => ({
    id,
    titulo: null,
    nota: null,
    columna,
    fila,
    ancho,
    alto: 1,
  })
  // «Precio», primera en el diseño, va abajo; los datos que faltan caen en «Datos principales», la más alta.
  const acomodo = {
    version: 1,
    tarjetas: [
      {
        ...lugar('precio', 1, 1, 12),
        campos: [{ clave: 'precio', ancho: 'mitad' }],
        alineacion: 'abajo',
      },
      {
        ...lugar('t-1', 1, 2, 6),
        campos: [
          { clave: 'titulo', ancho: 'entera', alineacion: 'abajo' },
          { clave: 'marca', ancho: 'entera' },
        ],
      },
      { ...lugar('principales', 7, 2, 6), campos: [{ clave: 'anio', ancho: 'entera' }] },
    ],
  }
  const poner = (valor: string) =>
    sql(`
      insert into public.vehiculos_alta_por_origen (origen_id, acomodo) values (${literal(origen.id)}::uuid, ${valor})
      on conflict (origen_id) do update set acomodo = excluded.acomodo;`)
  poner(`${literal(JSON.stringify(acomodo))}::jsonb`)
  try {
    await entrar(page, duena, { fresco: true })
    const dialogo = await abrirElAlta(page)
    // El campo que abre activo ya tomó el foco: el Tab parte de «Marca».
    await expect(dialogo.locator('input:focus')).toHaveCount(1, { timeout: 10_000 })
    await dialogo.getByLabel('Marca', { exact: true }).focus()
    expect(await controlesDe(tarjeta(dialogo, 't-1'))).toEqual(['marca', 'titulo'])
    const hueco = await pegadoAbajo(dialogo, { id: 't-1', clave: 'titulo', conElDeArriba: 'marca' })
    if (!esMovil(page)) expect(hueco).toBeGreaterThan(40)

    const tarjetas = await clavesDe(dialogo, 'data-tarjeta-del-alta')
    expect(tarjetas.at(-1)).toBe('precio')
    const anterior = await cajaDe(tarjeta(dialogo, tarjetas.at(-2) ?? ''))
    const precio = await cajaDe(tarjeta(dialogo, 'precio'))
    expect(precio.arriba, '«Precio» va debajo de las de arriba').toBeGreaterThan(anterior.abajo)

    expect(await ordenDelTab(page, 'anio')).toEqual(['marca', 'titulo', 'anio'])
  } finally {
    poner('null')
  }
})

test('E2E en el celular el alta va en una columna y la pestaña «Alta» muestra el acomodo en sólo lectura', async ({
  page,
}) => {
  test.skip(!esMovil(page), 'Lo del ancho del celular: en escritorio lo prueban las de arriba.')
  await entrar(page, duena, { fresco: true })
  const dialogo = await abrirElAlta(page)
  await expect(dialogo.getByLabel('Título (obligatorio)')).toBeFocused({ timeout: 10_000 })
  const izquierdas = await dialogo
    .locator('[data-tarjeta-del-alta]')
    .evaluateAll((nodos) => nodos.map((n) => Math.round(n.getBoundingClientRect().left)))
  expect(izquierdas.length).toBeGreaterThan(1)
  expect(new Set(izquierdas).size, 'todas las tarjetas en la misma columna').toBe(1)
  await page.keyboard.press('Escape')
  await expect(dialogo).toBeHidden()

  await page.goto(`/configuracion/origenes/${origen.id}/alta`)
  await expect(page.locator('[data-acomodo-solo-lectura]')).toBeVisible()
  await expect(
    page.getByText('El acomodo se edita desde una pantalla de 1.024 px o más.'),
  ).toBeVisible()
  await expect(page.getByRole('toolbar', { name: 'Barra del acomodo' })).toHaveCount(0)
})
