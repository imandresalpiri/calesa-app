// @sin-celular-archivo: el menú lateral existe sólo desde 768 px y Configuración › Empresa no lleva e2e de celular (.claude/rules/e2e.md)
import { expect, test, type Locator, type Page } from './soporte/prueba'
import {
  PREFIJO_ROL_E2E,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
} from './soporte/base'
import { CONTRASENA, entrar } from './soporte/alta'
import { logosDePrueba, logoRosa, ponerUnaVariante } from './soporte/cotizacion-tarjeta-logo'
import { ponerElLogo } from './soporte/cotizar-pdf-logo'
import {
  editarTarjeta,
  esperarEdicionApagada,
  restaurarEmpresa,
  tomarInstantaneaDeEmpresa,
  type InstantaneaDeEmpresa,
} from './soporte/empresa'
import { literal, sql } from './soporte/sql'

// El logo del menú lateral (docs/GLOSARIO.md › «Logo del menú lateral») contra la app compilada y el Supabase local: la dueña elige en Configuración ›
// Empresa › «Menú lateral» una variante y qué se ve, y el menú de todo el equipo lo dibuja sin recargar; plegado, sólo el logo o la inicial; quitar la
// variante elegida lo avisa y el menú vuelve al Principal; sin `empresa.ajustes.gestionar`, la tarjeta es de lectura. La empresa es una fila única: se
// guarda cómo estaba y al terminar se deja así.
test.describe.configure({ mode: 'serial' })

let antes: InstantaneaDeEmpresa
let duena = ''
let cambista = ''
let nombre = ''
let principal = ''
let monocromo = { id: '', ruta: '' }

const barra = (page: Page) => page.locator('[data-barra-lateral]').filter({ visible: true })
// El encabezado del menú: el alto no cambia con lo que se elija.
const encabezado = (page: Page) => barra(page).locator(':scope > div').first()
const nombreEnLaBarra = (page: Page) => barra(page).getByText(nombre, { exact: true })
const guardado = () =>
  sql(
    `select coalesce(menu_logo, '-') || '|' || menu_mostrar from public.ajustes_empresa where id = 1`,
  )

async function altoDe(lugar: Locator): Promise<number> {
  const caja = await lugar.boundingBox()
  if (!caja) throw new Error('sin caja')
  return Math.round(caja.height)
}

// Abre «Menú lateral», elige y guarda; espera el aviso y que el diálogo se cierre (con él abierto, el menú sale del árbol accesible).
async function elegir(page: Page, opciones: { logo?: string; mostrar: string }) {
  await page.goto('/configuracion/empresa')
  const modal = await editarTarjeta(page, 'Menú lateral')
  await expect(page).toHaveURL(/panel=menu-lateral/)
  if (opciones.logo) {
    await modal
      .getByRole('group', { name: 'Logo', exact: true })
      .getByText(opciones.logo, { exact: true })
      .click()
    await expect(modal.getByRole('radio', { name: opciones.logo, exact: true })).toBeChecked()
  }
  await modal
    .getByRole('group', { name: 'Mostrar', exact: true })
    .getByText(opciones.mostrar, { exact: true })
    .click()
  await expect(modal.getByRole('radio', { name: opciones.mostrar, exact: true })).toBeChecked()
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Menú lateral guardado.')).toBeVisible()
  await expect(modal).toBeHidden()
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(120_000)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  antes = await tomarInstantaneaDeEmpresa()
  await restaurarEmpresa()
  duena = correoDePrueba(`duena-menu-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Mía Menú' })
  cambista = correoDePrueba(`cambista-menu-${info.project.name}`)
  await crearPersona({
    email: cambista,
    contrasena: CONTRASENA,
    nombre: 'Ciro Cambio',
    invitada: true,
  })
  await darRolDePrueba({
    email: cambista,
    rol: { nombre: `${PREFIJO_ROL_E2E}Cambista menú`, clave: 'e2e_cambista_menu' },
    permisos: ['empresa.tipos_cambio.gestionar'],
  })
  const { png } = await logosDePrueba()
  await ponerElLogo(png.datos, png.extension, png.tipo)
  principal = sql(`select logo_ruta from public.ajustes_empresa where id = 1`)
  monocromo = await ponerUnaVariante('Monocromo', await logoRosa(), 'png')
  nombre = sql(`select nombre from public.ajustes_empresa where id = 1`)
})

test.afterAll(async () => {
  sql(`delete from public.preferencias_usuario where clave = 'menu.plegado'
         and usuario_id in (select id from public.perfiles where email in (${literal(duena)}, ${literal(cambista)}))`)
  await restaurarEmpresa(antes)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('E2E escritorio: la dueña elige «Monocromo» y «Sólo el logo»; el menú la dibuja ancha y sin el nombre, también para otra persona', async ({
  page,
  browser,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/configuracion/empresa')
  // De fábrica: el Principal con el nombre al lado.
  await expect(barra(page).locator('[data-logo="claro"]')).toHaveAttribute(
    'src',
    new RegExp(principal),
  )
  await expect(nombreEnLaBarra(page)).not.toHaveCSS('width', '1px')
  const alto = await altoDe(encabezado(page))

  await elegir(page, { logo: 'Monocromo', mostrar: 'Sólo el logo' })
  expect(guardado()).toBe(`${monocromo.id}|solo_logo`)
  // Sin recargar: la variante, más ancha que el cuadrado, y el nombre sólo para el lector.
  const logo = barra(page).locator('[data-logo="menu"]')
  await expect(logo).toHaveAttribute('src', new RegExp(monocromo.ruta))
  await expect(barra(page).locator('[data-logo="claro"]')).toHaveCount(0)
  await expect(nombreEnLaBarra(page)).toHaveCSS('width', '1px')
  expect((await logo.boundingBox())?.width ?? 0).toBeGreaterThan(28)
  expect(await altoDe(encabezado(page))).toBe(alto)
  // La tarjeta lo dice.
  const tarjeta = page.getByRole('region', { name: 'Menú lateral', exact: true })
  await expect(tarjeta).toContainText('Monocromo')
  await expect(tarjeta).toContainText('Sólo el logo')

  // Otra persona del equipo ve lo mismo.
  const otra = await (await browser.newContext()).newPage()
  await entrar(otra, cambista, { fresco: true })
  await otra.goto('/configuracion/empresa')
  await expect(barra(otra).locator('[data-logo="menu"]')).toHaveAttribute(
    'src',
    new RegExp(monocromo.ruta),
  )
  await expect(nombreEnLaBarra(otra)).toHaveCSS('width', '1px')
  await otra.context().close()
})

test('E2E escritorio: «Sólo el nombre» deja el nombre sin imagen; plegado, la inicial', async ({
  page,
}) => {
  await entrar(page, duena)
  await elegir(page, { mostrar: 'Sólo el nombre' })
  expect(guardado()).toBe(`${monocromo.id}|solo_nombre`)
  await expect(barra(page).locator('img')).toHaveCount(0)
  await expect(nombreEnLaBarra(page)).toBeVisible()
  await expect(nombreEnLaBarra(page)).not.toHaveCSS('width', '1px')

  // Plegado: la inicial en el cuadrado, el nombre para el lector.
  await page.keyboard.press('ControlOrMeta+b')
  await expect(barra(page)).toHaveAttribute('data-plegado', '')
  const inicial = barra(page).locator('[data-inicial]')
  await expect(inicial).toBeVisible()
  await expect(inicial).toHaveText(nombre.trim().charAt(0).toLocaleUpperCase('es'))
  await expect(nombreEnLaBarra(page)).toHaveCSS('width', '1px')
})

test('E2E escritorio: plegado con «Sólo el logo», sólo el logo en el cuadrado', async ({
  page,
}) => {
  sql(`update public.ajustes_empresa set menu_mostrar = 'solo_logo' where id = 1`)
  await entrar(page, duena)
  await page.goto('/configuracion/empresa')
  await expect(barra(page)).toHaveAttribute('data-plegado', '')
  const logo = barra(page).locator('[data-logo="menu"]')
  await expect(logo).toBeVisible()
  await expect(logo).toHaveCSS('width', '28px')
  await expect(barra(page).locator('[data-inicial]')).toHaveCount(0)
  await expect(nombreEnLaBarra(page)).toHaveCSS('width', '1px')
  await page.keyboard.press('ControlOrMeta+b')
  await expect(barra(page)).not.toHaveAttribute('data-plegado', '')
})

test('E2E escritorio: quitar «Monocromo» avisa que la usa el menú lateral y el menú vuelve al Principal', async ({
  page,
}) => {
  await entrar(page, duena)
  await page.goto('/configuracion/empresa')
  await page
    .getByRole('region', { name: 'Logos', exact: true })
    .getByRole('button', { name: 'Gestionar logos', exact: true })
    .click()
  const lista = page.getByRole('dialog', { name: 'Logos', exact: true })
  await expect(lista).toBeVisible()
  await lista
    .locator('li[data-logo]')
    .filter({ hasText: 'Monocromo' })
    .getByRole('button', { name: 'Más acciones de Monocromo' })
    .click()
  await page.getByRole('menuitem', { name: 'Quitar…', exact: true }).click()
  const quitar = page
    .getByRole('alertdialog')
    .or(page.getByRole('dialog', { name: /^Quitar el logo «Monocromo»/ }))
  await expect(
    quitar.getByText('La usa el menú lateral: pasará a usar el logo principal.'),
  ).toBeVisible()
  await quitar.getByRole('button', { name: 'Quitar logo', exact: true }).click()
  await expect(page.getByText('«Monocromo» quitado.')).toBeVisible()
  expect(guardado()).toBe('-|solo_logo')

  // El menú dibuja el Principal, ancho y sin el nombre: lo que se muestra no cambió.
  await page.keyboard.press('Escape')
  await expect(lista).toBeHidden()
  await expect(barra(page).locator('[data-logo="claro"]')).toHaveAttribute(
    'src',
    new RegExp(principal),
  )
  await expect(barra(page).locator('[data-logo="menu"]')).toHaveCount(0)
})

test('E2E escritorio: sin el permiso de ajustes, la tarjeta es de lectura y ?panel=menu-lateral no abre', async ({
  page,
}) => {
  await entrar(page, cambista)
  await page.goto('/configuracion/empresa')
  const tarjeta = page.getByRole('region', { name: 'Menú lateral', exact: true })
  await expect(tarjeta).toContainText('Principal')
  await esperarEdicionApagada(page, 'Menú lateral')
  await page.goto('/configuracion/empresa?panel=menu-lateral')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page).toHaveURL('/configuracion/empresa')
})
