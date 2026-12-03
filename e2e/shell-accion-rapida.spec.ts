import { CONTRASENA, dialogo, entrar } from './soporte/alta'
import {
  PREFIJO_ROL_E2E,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
  type PermisoDePrueba,
} from './soporte/base'
import { borrarLeadsDePrueba, crearLead } from './soporte/leads'
import { nacional } from './soporte/leads-ficha-telefonos'
import { sql } from './soporte/sql'
import { expect, test, type Locator, type Page } from './soporte/prueba'

// La acción rápida (`docs/UX.md` › «Menú lateral», T683): el botón de arriba del menú hace una de las acciones de «Nuevo» —por defecto, la primera que la
// persona puede— y cada quien elige la suya (`menu.accion_rapida`) sólo desde la tarjeta «Acción rápida» de `/perfil`: el menú lateral ya no tiene su «⋯».
let personas: Record<'asesora' | 'cotizador', string>

const ROLES: Record<keyof typeof personas, PermisoDePrueba[]> = {
  asesora: [
    'leads.crear',
    { clave: 'leads.ver', alcance: 'propios' },
    { clave: 'leads.editar', alcance: 'propios' },
    'cotizaciones.ver',
    'cotizaciones.crear',
  ],
  // Sin `leads.crear`: su acción por defecto es «Cotizar».
  cotizador: ['cotizaciones.ver', 'cotizaciones.crear'],
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({}, info) => {
  const p = info.project.name
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  personas = {
    asesora: correoDePrueba(`asesora-rapida-${p}`),
    cotizador: correoDePrueba(`cotizador-rapida-${p}`),
  }
  await crearDuenaDePrueba({
    email: correoDePrueba(`duena-rapida-${p}`),
    contrasena: CONTRASENA,
    nombre: 'Dalia Rápida',
  })
  for (const rol of Object.keys(ROLES) as (keyof typeof ROLES)[]) {
    await crearPersona({
      email: personas[rol],
      contrasena: CONTRASENA,
      nombre: `Persona ${rol} Rápida`,
      invitada: true,
    })
    await darRolDePrueba({
      email: personas[rol],
      rol: {
        nombre: `${PREFIJO_ROL_E2E}Rápida ${rol} ${p}`,
        clave: `e2e_rapida_${rol}_${p.replaceAll(/[^a-z0-9]/g, '_')}`,
      },
      permisos: ROLES[rol],
    })
  }
  await crearLead({ nombre: 'Rapida Alfa', telefono: nacional(), deQuien: personas.asesora })
})

test.afterAll(async () => {
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const idDe = (correo: string): string => sql(`select id from auth.users where email = '${correo}'`)

function guardar(correo: string, valor: string | null): void {
  sql(
    `delete from public.preferencias_usuario where usuario_id = '${idDe(correo)}' and clave = 'menu.accion_rapida'`,
  )
  if (valor !== null) {
    sql(
      `insert into public.preferencias_usuario (usuario_id, clave, valor) values ('${idDe(correo)}', 'menu.accion_rapida', '"${valor}"')`,
    )
  }
}

const guardada = (correo: string): string =>
  sql(
    `select valor from public.preferencias_usuario where usuario_id = '${idDe(correo)}' and clave = 'menu.accion_rapida'`,
  )

test.beforeEach(() => {
  for (const correo of Object.values(personas)) {
    guardar(correo, null)
  }
})

// En el celular el menú vive detrás de «Abrir el menú»: se abre antes de buscar el botón.
async function menu(page: Page): Promise<Locator> {
  const abrir = page.getByRole('button', { name: 'Abrir el menú' })
  if (await abrir.isVisible()) {
    await abrir.click()
  }
  return page.getByRole('navigation', { name: 'Principal' })
}

const modalDeLaAccion = (page: Page): Locator => page.getByRole('dialog', { name: 'Acción rápida' })

async function abrirElModalDesdeElPerfil(page: Page): Promise<void> {
  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Editar Acción rápida' }).click()
  await expect(modalDeLaAccion(page)).toBeVisible()
  await expect(page).toHaveURL(/panel=accion-rapida/)
}

test('E2E por defecto el botón es «Nuevo lead» y abre el alta', async ({ page }) => {
  await entrar(page, personas.asesora)
  await page.goto('/leads')
  const nav = await menu(page)
  const boton = nav.getByRole('button', { name: 'Nuevo lead' })
  await expect(boton).toBeVisible()
  // Sin «⋯» al lado: se cambia sólo desde `/perfil`.
  await expect(nav.getByRole('button', { name: 'Opciones de la acción rápida' })).toHaveCount(0)
  await expect(nav.getByRole('button', { name: /^Más acciones/ })).toHaveCount(0)
  // Arriba de «Inicio».
  const cajaDelBoton = await boton.boundingBox()
  const cajaDeInicio = await nav.getByRole('link', { name: 'Inicio' }).boundingBox()
  expect(cajaDelBoton!.y).toBeLessThan(cajaDeInicio!.y)
  await boton.click()
  await expect(dialogo(page)).toBeVisible()
  await expect(page).toHaveURL(/panel=nuevo-lead/)
})

test('E2E se cambia a «Cotizar» desde /perfil y recargar la conserva', async ({ page }) => {
  await entrar(page, personas.asesora)
  await abrirElModalDesdeElPerfil(page)
  const modal = modalDeLaAccion(page)
  // Las opciones de «Nuevo» que puede, en su orden, con «Nuevo lead» marcada.
  await expect(modal.getByRole('radio', { name: /^Nuevo lead/ })).toBeChecked()
  await modal.getByRole('radio', { name: /^Cotizar/ }).check()
  await expect.poll(() => guardada(personas.asesora)).toBe('"cotizacion"')
  await modal.getByRole('button', { name: 'Listo' }).click()
  await expect(modal).toBeHidden()

  await page.goto('/leads')
  const nav = await menu(page)
  await expect(nav.getByRole('button', { name: 'Cotizar' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Nuevo lead' })).toHaveCount(0)
  // Llega dibujado del servidor.
  const html = await (await page.request.get('/leads')).text()
  expect(html).toContain('data-accion-rapida="cotizacion"')

  await nav.getByRole('button', { name: 'Cotizar' }).click()
  await expect(page).toHaveURL(/\/cotizaciones\/nuevo/)
})

test('E2E se cambia desde la tarjeta «Acción rápida» de /perfil', async ({ page }) => {
  await entrar(page, personas.asesora)
  await page.goto('/perfil')
  const tarjeta = page.getByRole('region', { name: 'Acción rápida' })
  await expect(tarjeta).toContainText('Nuevo lead')
  await page.getByRole('button', { name: 'Editar Acción rápida' }).click()
  const modal = modalDeLaAccion(page)
  await expect(modal).toBeVisible()
  await modal.getByRole('radio', { name: /^Nueva tarea/ }).check()
  await expect.poll(() => guardada(personas.asesora)).toBe('"tarea"')
  await modal.getByRole('button', { name: 'Listo' }).click()
  await expect(modal).toBeHidden()
  // La tarjeta sigue lo elegido y el botón del menú también.
  await expect(tarjeta).toContainText('Nueva tarea')
  const nav = await menu(page)
  await expect(nav.getByRole('button', { name: 'Nueva tarea' })).toBeVisible()
})

test('E2E quien no puede crear leads no ve «Nuevo lead» como por defecto', async ({ page }) => {
  await entrar(page, personas.cotizador)
  await page.goto('/cotizaciones')
  const nav = await menu(page)
  await expect(nav.getByRole('button', { name: 'Cotizar' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Nuevo lead' })).toHaveCount(0)
})

test('E2E una guardada que ya no puede se ignora, sin borrarla, y el modal la muestra apagada', async ({
  page,
}) => {
  guardar(personas.cotizador, 'lead')
  await entrar(page, personas.cotizador)
  await page.goto('/cotizaciones')
  const nav = await menu(page)
  await expect(nav.getByRole('button', { name: 'Cotizar' })).toBeVisible()
  await abrirElModalDesdeElPerfil(page)
  const modal = modalDeLaAccion(page)
  const perdida = modal.getByRole('radio', { name: /^Nuevo lead/ })
  await expect(perdida).toBeDisabled()
  await expect(modal).toContainText('ya no puedes hacerla')
  await expect(modal.getByRole('radio', { name: /^Cotizar/ })).toBeChecked()
  expect(guardada(personas.cotizador)).toBe('"lead"')
})

test('E2E «Anotar seguimiento» abre «Nuevo» ya en el paso de elegir el lead', async ({ page }) => {
  guardar(personas.asesora, 'seguimiento')
  await entrar(page, personas.asesora)
  await page.goto('/leads')
  const nav = await menu(page)
  await nav.getByRole('button', { name: 'Anotar seguimiento' }).click()
  await expect(page.getByRole('dialog', { name: 'Anotar seguimiento' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Anotar seguimiento' })).toContainText(
    '¿A cuál de tus leads?',
  )
})

// @sin-celular: el menú lateral se pliega sólo en escritorio; en el celular el menú no cambia y su botón ya se prueba en las demás pruebas
test('E2E plegado, el botón es sólo el ícono con su nombre en el title', async ({ page }) => {
  await entrar(page, personas.asesora)
  await page.goto('/leads')
  await page.getByRole('button', { name: 'Plegar menú' }).click()
  const nav = page.getByRole('navigation', { name: 'Principal' })
  const boton = nav.getByRole('button', { name: 'Nuevo lead' })
  await expect(boton).toHaveAttribute('title', 'Nuevo lead')
  await expect(boton.locator('svg')).toBeVisible()
  // El nombre queda sólo para el lector (1 px).
  await expect(boton.locator('span').first()).toHaveCSS('width', '1px')
  // Plegado, el botón no llena el menú: mide a lo sumo 40 px.
  await expect(boton).toHaveCSS('width', /^(?:[1-3]?\d|40)(?:\.\d+)?px$/)
  await page.getByRole('button', { name: 'Desplegar menú' }).click()
  sql(
    `delete from public.preferencias_usuario where usuario_id = '${idDe(personas.asesora)}' and clave = 'menu.plegado'`,
  )
})
