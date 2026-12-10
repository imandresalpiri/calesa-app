import { expect, test, type Locator, type Page } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  borrarTerrenoDeLaIzquierda,
  sembrarLaIzquierda,
  type TerrenoDeLaIzquierda,
} from './soporte/ficha-izquierda'
import { aLaVista, esMovil } from './soporte/inventario'
import { capturar, quieto } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { alInventario, filaDe } from './soporte/vehiculos-lista'

// La ficha completa del vehículo (`docs/UX.md` › «Vehículo», `?ver=ficha`): se abre desde la ficha, desde la lista y desde la unidad de logística;
// arriba las fotos y los datos clave, debajo los grupos del origen y, fuera de la ficha, «Abrir en Vehículos» a lo ancho.
// Terreno: el de la izquierda de la ficha, con su propia clave y con el VIN entre los datos clave.
test.describe.configure({ mode: 'serial' })

let clave = ''
let duena = ''
let vin = ''
let t: TerrenoDeLaIzquierda

// Un texto que no cabe en seis líneas: la ficha completa lo corta y lo da entero con «Ver todo».
const NOTAS = Array.from({ length: 9 }, (_, i) => `Renglón ${String(i + 1)} de las notas`).join(
  '\n',
)

test.beforeAll(async ({}, info) => {
  clave = `cf_${info.project.name}`
  await borrarTerrenoDeLaIzquierda(clave)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-ficha-completa-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Fabi Completa' })
  t = await sembrarLaIzquierda(clave, duena)
  vin = info.project.name === 'movil' ? '1HGCM82633A004002' : '1HGCM82633A004001'
  sql(`
    insert into public.origenes_campos (origen_id, clave, etiqueta, tipo, grupo_id, orden)
    select ${literal(t.origen)}::uuid, campo.clave, campo.etiqueta, campo.tipo::public.tipo_campo,
           public._origen_campo_grupo_asegurar(${literal(t.origen)}::uuid, 'Aspecto E2E'), campo.orden
      from (values ('enciende_e2e', 'Enciende E2E', 'booleano', 3), ('notas_e2e', 'Notas E2E', 'texto_largo', 4))
        as campo(clave, etiqueta, tipo, orden);
    update public.vehiculos
       set vin = ${literal(vin)}, precio = 24500,
           atributos = atributos || jsonb_build_object('enciende_e2e', true, 'notas_e2e', ${literal(NOTAS)}::text)
     where id = ${literal(t.principal.id)}::uuid;
    update public.origenes set datos_clave = '[{"comun":"vin"},{"campo":"tono_de_pintura"},{"comun":"anio"},{"comun":"lote"}]'::jsonb
      where id = ${literal(t.origen)}::uuid;`)
})

test.afterAll(async () => {
  await borrarTerrenoDeLaIzquierda(clave)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

// Los títulos que la ficha completa debe mostrar: los comunes, los grupos del origen con algún campo activo (en su orden) y lo que no tiene grupo.
function titulosEsperados(): string[] {
  const origen = `${literal(t.origen)}::uuid`
  const grupos = sql(`
    select coalesce(string_agg(g.nombre, '|' order by g.orden, g.nombre), '') from public.origenes_campos_grupos g
    where g.origen_id = ${origen} and exists (select 1 from public.origenes_campos c where c.grupo_id = g.id and c.activo)`)
  const sueltos = sql(
    `select count(*) from public.origenes_campos where origen_id = ${origen} and activo and grupo_id is null`,
  )
  const delOrigen = grupos === '' ? [] : grupos.split('|')
  return ['Datos principales', 'Precio', ...delOrigen, ...(sueltos === '0' ? [] : ['Otros datos'])]
}

const laFicha = (page: Page) => page.getByRole('dialog', { name: t.principal.titulo })
const lasFotos = (ficha: Locator) =>
  ficha.getByRole('group', { name: `Fotos de ${t.principal.titulo}` })
const elEnlace = (ficha: Locator) => ficha.getByRole('link', { name: 'Abrir en Vehículos' })

async function alaFicha(page: Page, id: string, busqueda = ''): Promise<void> {
  await page.goto(`/vehiculos/${id}${busqueda}`)
  await expect(page.locator('nav[aria-label="Índice de la ficha"]')).toHaveAttribute(
    'data-hidratado',
    'true',
  )
}

// Desplaza el cuerpo del modal hasta el final y dice cuánto se movió.
const desplazarHastaElFinal = (ficha: Locator): Promise<number> =>
  ficha.locator('[data-ficha-completa]').evaluate((cuerpo) => {
    const caja = cuerpo.parentElement
    if (!caja) return 0
    caja.scrollTop = caja.scrollHeight
    return caja.scrollTop
  })

test('E2E ficha completa · desde la ficha: la foto la abre, el carrusel avanza y los grupos van en su orden', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await entrar(page, duena, { fresco: true })
  await alaFicha(page, t.principal.id)
  await page
    .locator('main')
    .getByRole('button', { name: `Ver la ficha de ${t.principal.titulo}` })
    .first()
    .click()
  await expect(page).toHaveURL(/[?&]ver=ficha/)
  const ficha = laFicha(page)
  await expect(lasFotos(ficha).getByText('1 de 3')).toBeVisible()
  await lasFotos(ficha).getByRole('button', { name: 'Foto siguiente' }).click()
  await expect(lasFotos(ficha).getByText('2 de 3')).toBeVisible()

  await expect(ficha.locator('section h3')).toHaveText(titulosEsperados())
  const aspecto = ficha.getByRole('region', { name: 'Aspecto E2E' })
  await expect(aspecto).toContainText('Rojo')
  await expect(aspecto.getByText('Sí', { exact: true })).toBeVisible()
  await expect(ficha.getByRole('region', { name: 'Precio', exact: true })).toContainText('24.500')
  await expect(ficha.locator('dl[aria-label="Datos clave"]')).toContainText('58540656')
  await expect(elEnlace(ficha)).toHaveCount(0)
  await capturar(page, info, 'desde-la-ficha')
  await ficha.getByRole('button', { name: 'Copiar el VIN' }).click()
  await expect(page.getByText('VIN copiado')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(vin)

  // El título queda quieto al desplazar el cuerpo.
  await quieto(ficha)
  const titulo = ficha.getByRole('heading', { name: t.principal.titulo })
  const antes = await titulo.boundingBox()
  expect(await desplazarHastaElFinal(ficha)).toBeGreaterThan(0)
  await capturar(page, info, 'desde-la-ficha-al-final')
  expect(await titulo.boundingBox()).toEqual(antes)

  // El texto largo se corta y «Ver todo» lo da entero; Esc cierra sólo eso.
  await ficha.getByRole('button', { name: 'Ver todo: Notas E2E' }).click()
  const entero = page.locator('[data-slot="popover-content"]')
  await expect(entero).toContainText('Renglón 9 de las notas')
  await capturar(page, info, 'texto-entero')
  await page.keyboard.press('Escape')
  await expect(entero).toBeHidden()
  await expect(ficha).toBeVisible()

  // Tocar la foto abre el visor en ella; Esc cierra sólo el visor.
  await ficha
    .getByRole('button', { name: `Ver la foto 2 de ${t.principal.titulo} en grande` })
    .click()
  const visor = page.locator('[data-visor-de-imagenes]')
  await expect(visor.getByText('2 de 3')).toBeVisible()
  await capturar(page, info, 'visor-sobre-la-ficha')
  await page.keyboard.press('Escape')
  await expect(visor).toBeHidden()
  await expect(ficha).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(ficha).toBeHidden()
  await expect(page).not.toHaveURL(/[?&]ver=/)

  await page.getByRole('button', { name: `Más acciones de ${t.principal.titulo}` }).click()
  await page.getByRole('menuitem', { name: 'Ver ficha completa' }).click()
  await expect(laFicha(page)).toBeVisible()
})

test('E2E ficha completa · sin fotos lo dice, y si no se lee ofrece «Reintentar» sin cambiar de tamaño', async ({
  page,
}, info) => {
  await entrar(page, duena)
  await alaFicha(page, t.ganada.id, '?ver=ficha')
  const sinFotos = page.getByRole('dialog', { name: t.ganada.titulo })
  await expect(sinFotos.getByText('Sin fotos')).toBeVisible()
  await capturar(page, info, 'sin-fotos')

  await page.route('**/rest/v1/origenes_campos?*', (ruta) => ruta.fulfill({ status: 500 }))
  await alaFicha(page, t.principal.id, '?ver=ficha')
  const ficha = laFicha(page)
  await expect(ficha.getByRole('alert')).toContainText('No se pudo cargar la ficha')
  await quieto(ficha)
  const conError = await ficha.boundingBox()
  await capturar(page, info, 'con-error')
  await page.unroute('**/rest/v1/origenes_campos?*')
  await ficha.getByRole('button', { name: 'Reintentar' }).click()
  await expect(ficha.getByRole('region', { name: 'Aspecto E2E' })).toBeVisible()
  expect(await ficha.boundingBox()).toEqual(conError)
})

// El enlace del pie es el principal y mide lo que el pie menos su relleno.
async function esPrincipalYaLoAncho(ficha: Locator): Promise<void> {
  const enlace = elEnlace(ficha)
  await expect(enlace).toHaveClass(/(^|\s)bg-primary(\s|$)/)
  const pie = ficha.locator('[data-slot="dialog-footer"]')
  await expect(async () => {
    const libre = await pie.evaluate((caja) => {
      const estilo = getComputedStyle(caja)
      return caja.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)
    })
    const ancho = await enlace.evaluate((a) => (a as HTMLElement).offsetWidth)
    expect(Math.abs(ancho - libre)).toBeLessThanOrEqual(1)
  }).toPass()
}

test('E2E ficha completa · desde la lista: la foto la abre y «Abrir en Vehículos» lleva a la ficha', async ({
  page,
}, info) => {
  await entrar(page, duena)
  await alInventario(page, t.origen)
  await aLaVista(
    filaDe(page, t.principal.titulo).getByRole('button', {
      name: `Ver la ficha de ${t.principal.titulo}`,
    }),
  ).click()
  await expect(page).toHaveURL(new RegExp(`[?&]ver=ficha&para=${t.principal.id}`))
  const ficha = laFicha(page)
  await expect(lasFotos(ficha).getByText('1 de 3')).toBeVisible()
  await expect(ficha.getByRole('region', { name: 'Aspecto E2E' })).toBeVisible()
  await esPrincipalYaLoAncho(ficha)
  await capturar(page, info, 'desde-la-lista')

  await quieto(ficha)
  const pie = ficha.locator('[data-slot="dialog-footer"]')
  const antes = await pie.boundingBox()
  expect(await desplazarHastaElFinal(ficha)).toBeGreaterThan(0)
  expect(await pie.boundingBox()).toEqual(antes)

  await elEnlace(ficha).click()
  await expect(page).toHaveURL(new RegExp(`/vehiculos/${t.principal.id}$`))
  await expect(page.getByRole('heading', { name: t.principal.titulo, level: 1 })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('E2E ficha completa · desde la unidad de logística: tocar la portada la abre', async ({
  page,
}, info) => {
  await entrar(page, duena)
  await page.goto(`/logistica/vehiculo/${t.principal.id}`)
  const portada = page.locator('[data-slot="cabecera-de-la-unidad"] img')
  await expect(portada).toBeVisible()
  // La portada no tiene botón propio: el toque cae en el que cubre la cabecera (hasta que la página responde, no pasa nada).
  await expect(async () => {
    if (!page.url().includes('ver=ficha')) {
      const caja = await portada.boundingBox()
      if (caja) await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2)
    }
    await expect(page).toHaveURL(/[?&]ver=ficha/, { timeout: 2000 })
  }).toPass()
  const ficha = laFicha(page)
  await expect(lasFotos(ficha).getByText('1 de 3')).toBeVisible()
  await expect(elEnlace(ficha)).toHaveAttribute('href', `/vehiculos/${t.principal.id}`)
  await esPrincipalYaLoAncho(ficha)
  await capturar(page, info, 'desde-logistica')
  await expect(page.locator('[data-visor-de-imagenes]')).toHaveCount(0)
  // En el celular ocupa toda la pantalla.
  if (esMovil(page)) {
    await expect(async () => {
      expect(await ficha.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() })
    }).toPass()
  }
})
