// @sin-celular-archivo: pantalla de Configuración: el editor del acomodo sólo existe desde 1024 px de ancho
import { expect, test, type Page } from './soporte/prueba'
import { CONTRASENA, abrirConN, dialogo, entrar } from './soporte/alta'
import { arrastrarHastaElLugar } from './soporte/arrastre-del-lienzo'
import {
  admin,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarCamposDeLeadDePrueba, exigir, grupoDeCamposDeLead } from './soporte/leads'
import { crearCampoDePrueba } from './soporte/leads-alta'
import { capturar } from './soporte/recorrido'
import { sql } from './soporte/sql'

// El acomodo del alta (docs/GLOSARIO.md › «Acomodo del alta»; docs/UX.md › «Leads: formulario de alta (estados propios)»): la dueña lleva «Notas» a la
// columna 7 de una fila libre arrastrándola, pone «Contacto» en otra fila desde el inspector y la ensancha a 12 con Alt+Shift+→, guarda, y «Nuevo lead» se
// dibuja así; un campo nuevo de un grupo cae en la tarjeta de su grupo; «Nombre» abajo y los campos de «Notas» abajo se leen en ese orden; «Restablecer» vuelve al de fábrica. `ajustes_leads.alta_acomodo` es global: al
// empezar y al terminar vuelve a nulo (un solo worker: los demás specs ven el alta de fábrica).
test.describe.configure({ mode: 'serial' })

const UNO = 'e2e_acomodo_uno'
const DOS = 'e2e_acomodo_dos'

let duena = ''
let grupo = ''

function deFabrica() {
  sql(`
    update public.ajustes_leads set alta_acomodo = null where id = 1;
    update public.leads_campos set activo = true where clave = 'notas';
  `)
}

async function campoEnElGrupo(clave: string, etiqueta: string) {
  await crearCampoDePrueba({ clave, etiqueta })
  const { error } = await admin()
    .from('leads_campos')
    .update({ grupo_id: grupo })
    .eq('clave', clave)
  exigir(error, `poner el campo ${clave} en su grupo`)
}

test.beforeAll(async ({}, info) => {
  deFabrica()
  await borrarCamposDeLeadDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-acomodo-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Alba Acomodo' })
  grupo = await grupoDeCamposDeLead('E2E Acomodo')
  await campoEnElGrupo(UNO, 'E2E Patente')
})

test.afterAll(async () => {
  deFabrica()
  await borrarCamposDeLeadDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const inspector = (page: Page) => page.locator('aside[data-inspector-del-acomodo]')
const boton = (page: Page, pieza: string) => page.locator(`[data-elegir="${pieza}"]`)
const anuncio = (page: Page) => page.locator('[data-anuncio-del-acomodo]')
const barra = (page: Page) => page.getByRole('toolbar', { name: 'Barra del acomodo' })
const campo = (page: Page, etiqueta: string) =>
  inspector(page).getByLabel(etiqueta, { exact: true })
const enElLienzo = (page: Page, tarjeta: string) =>
  page.locator(`[data-lienzo-del-acomodo] [data-tarjeta-del-alta="${tarjeta}"]`)

const tarjetaDelAlta = (page: Page, tarjeta: string) =>
  dialogo(page).locator(`[data-tarjeta-del-alta="${tarjeta}"]`)

const acomodoGuardado = () =>
  sql("select coalesce(alta_acomodo::text, '') from public.ajustes_leads where id = 1")
const columnaGuardada = (tarjeta: string) =>
  sql(
    `select t->>'columna' from public.ajustes_leads, jsonb_array_elements(alta_acomodo->'tarjetas') t where id = 1 and t->>'id' = '${tarjeta}'`,
  )

// «tarjeta:campo:lado» de cada campo que dice el suyo y «tarjeta:lado» de cada tarjeta que dice el de sus campos.
const ladosGuardados = () =>
  sql(`
    select t->>'id' || ':' || (c->>'clave') || ':' || (c->>'alineacion') from public.ajustes_leads,
      jsonb_array_elements(alta_acomodo->'tarjetas') t, jsonb_array_elements(t->'campos') c where id = 1 and c ? 'alineacion'
    union all
    select t->>'id' || ':' || (t->>'alineacion_campos') from public.ajustes_leads,
      jsonb_array_elements(alta_acomodo->'tarjetas') t where id = 1 and t ? 'alineacion_campos'
    order by 1`).split('\n')

async function abrirElEditor(page: Page) {
  await page.goto('/configuracion/leads/alta?vista=escritorio')
  await expect(page.locator('[data-editor-del-acomodo]')).toBeVisible()
}

// Una tarjeta se elige por su título: en el centro están sus controles, que se eligen solos.
async function elegir(page: Page, pieza: string) {
  await boton(page, pieza).click({ position: { x: 12, y: 6 } })
  await expect(inspector(page)).toHaveAttribute('data-pieza', pieza)
}

// La última fila que ofrece «Fila» es la libre, debajo de todo (`opcionesDelLugar()`).
async function aLaFilaLibre(page: Page): Promise<number> {
  const fila = campo(page, 'Fila')
  const libre = Number(await fila.locator('option:not([disabled])').last().getAttribute('value'))
  await fila.selectOption(String(libre))
  return libre
}

async function abrirElAlta(page: Page) {
  await page.goto('/leads')
  await abrirConN(page)
}

// Va primero: mira el acomodo de fábrica y no guarda nada. La rejilla del alta deja de apilar en 64 rem; el lienzo crece con la letra del navegador.
test('con la letra del navegador a 20 px, «Escritorio» dibuja cada tarjeta en su lugar y no las apila', async ({
  page,
}, info) => {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 20 } })
  await entrar(page, duena, { fresco: true })
  await abrirElEditor(page)
  await expect(page.locator('html')).toHaveCSS('font-size', '20px')
  await expect(enElLienzo(page, 'notas')).toBeVisible()
  await expect(enElLienzo(page, 'notas')).not.toHaveCSS('grid-row-start', 'auto')
  await capturar(page, info, 'letra-de-20')
})

test('la dueña acomoda «Notas» y «Contacto», guarda, y «Nuevo lead» se dibuja con ese acomodo', async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  await abrirElEditor(page)
  await capturar(page, info, 'de-fabrica')

  // «Notas», de alto 1, a la fila libre y de ahí, arrastrándola, a la columna 7: nada se corre.
  await elegir(page, 'tarjeta-notas')
  await campo(page, 'Alto').selectOption('1')
  const fila = await aLaFilaLibre(page)
  await expect(anuncio(page)).toHaveText(`Moviste «Notas» a la columna 1, fila ${String(fila)}.`)
  await arrastrarHastaElLugar(page, 'tarjeta-notas', `Columna 7, fila ${String(fila)}`, () =>
    capturar(page, info, 'marca-libre'),
  )
  await expect(anuncio(page)).toHaveText(`Moviste «Notas» a la columna 7, fila ${String(fila)}.`)
  await expect(campo(page, 'Columna')).toHaveValue('7')
  await expect(enElLienzo(page, 'notas')).toHaveAttribute('style', /--columna: ?7(;|$)/)

  // «Contacto» a otra fila libre y, con el teclado, a lo ancho de las 12 columnas.
  await elegir(page, 'tarjeta-contacto')
  await aLaFilaLibre(page)
  await boton(page, 'tarjeta-contacto').focus()
  for (let paso = 0; paso < 6; paso += 1) await page.keyboard.press('Alt+Shift+ArrowRight')
  await expect(campo(page, 'Ancho')).toHaveValue('12')
  await expect(anuncio(page)).toHaveText('«Contacto» mide 12 columnas y 1 fila.')
  await capturar(page, info, 'acomodado')

  await barra(page).getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(barra(page).getByRole('status')).toHaveText('Se guardó el acomodo.')
  expect(columnaGuardada('notas')).toBe('7')

  // La tarjeta «Alta de lead» dice que el acomodo es propio y su «⋯» vuelve al editor.
  await page.goto('/configuracion/leads')
  const tarjeta = page.getByRole('region', { name: 'Alta de lead', exact: true })
  await expect(tarjeta).toContainText('Propio')
  await tarjeta.getByRole('button', { name: 'Más acciones de Alta de lead' }).click()
  await page.getByRole('menuitem', { name: 'Acomodar el formulario' }).click()
  await expect(page).toHaveURL(/\/configuracion\/leads\/alta$/)
  await expect(page.locator('[data-editor-del-acomodo]')).toBeVisible()

  // «Nuevo lead», en su rejilla de 12: «Notas» desde la columna 7 y «Contacto» a lo ancho. No mide cajas: lee el lugar que resolvió la rejilla.
  await abrirElAlta(page)
  await expect(tarjetaDelAlta(page, 'notas')).toHaveCSS('grid-column-start', '7')
  await expect(tarjetaDelAlta(page, 'contacto')).toHaveCSS('grid-column-end', 'span 12')
  await capturar(page, info, 'nuevo-lead')
})

test('un campo nuevo de un grupo cae en la tarjeta de su grupo', async ({ page }) => {
  await campoEnElGrupo(DOS, 'E2E Chasis')
  await entrar(page, duena)
  await abrirElAlta(page)
  const delGrupo = tarjetaDelAlta(page, `grupo-${grupo}`)
  await expect(delGrupo.locator(`[data-control-del-alta="${UNO}"]`)).toBeVisible()
  await expect(delGrupo.locator(`[data-control-del-alta="${DOS}"]`)).toBeVisible()
})

test('la dueña pone «Nombre» abajo y los campos de «Notas» abajo por defecto, y «Nuevo lead» los lee en ese orden', async ({
  page,
}, info) => {
  await entrar(page, duena)
  await abrirElEditor(page)
  const grupoDe = (nombre: string) =>
    inspector(page).getByRole('group', { name: nombre, exact: true })
  await elegir(page, 'campo-nombre')
  await expect(grupoDe('Va').getByRole('radio', { name: 'Como la tarjeta' })).toBeChecked()
  await grupoDe('Va').getByText('Abajo', { exact: true }).click()
  await expect(anuncio(page)).toHaveText('«Nombre» va abajo en «Contacto».')
  await expect(boton(page, 'campo-nombre')).toHaveAccessibleDescription('Va abajo')

  await elegir(page, 'tarjeta-notas')
  await grupoDe('Campos, por defecto').getByText('Abajo', { exact: true }).click()
  await expect(anuncio(page)).toHaveText('Los campos de «Notas» van abajo, por defecto.')
  // La tarjeta sigue al formulario: el de sus campos no es su «Va».
  await expect(grupoDe('Va').getByRole('radio', { name: 'Como el formulario' })).toBeChecked()
  await capturar(page, info, 'arriba-y-abajo')

  await barra(page).getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(barra(page).getByRole('status')).toHaveText('Se guardó el acomodo.')
  expect(ladosGuardados()).toEqual(['contacto:nombre:abajo', 'notas:abajo'])

  await abrirElAlta(page)
  const claves = await tarjetaDelAlta(page, 'contacto')
    .locator('[data-control-del-alta]')
    .evaluateAll((nodos) => nodos.map((n) => n.getAttribute('data-control-del-alta')))
  expect(claves.at(-1)).toBe('nombre')
  await expect(
    tarjetaDelAlta(page, 'notas').locator('[data-grupo-de-campos="abajo"]'),
  ).toBeVisible()
})

test('«Restablecer» vuelve al acomodo de fábrica: «Notas» otra vez a la izquierda', async ({
  page,
}, info) => {
  await entrar(page, duena)
  await abrirElEditor(page)
  await barra(page).getByRole('button', { name: 'Restablecer', exact: true }).click()
  const confirmar = page.getByRole('dialog', { name: 'Restablecer el acomodo del alta' })
  await capturar(page, info, 'restablecer')
  await confirmar.getByRole('button', { name: 'Restablecer', exact: true }).click()
  await expect(confirmar).toBeHidden()
  await expect.poll(acomodoGuardado).toBe('')
  await expect(enElLienzo(page, 'notas')).toHaveAttribute('style', /--columna: ?1(;|$)/)

  await abrirElAlta(page)
  await expect(tarjetaDelAlta(page, 'notas')).toHaveCSS('grid-column-start', '1')
  await expect(dialogo(page).locator('[data-grupo-de-campos]')).toHaveCount(0)
})
