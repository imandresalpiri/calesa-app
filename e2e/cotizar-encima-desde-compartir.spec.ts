import { cabeceraDeLaGuardada, esperarLaGuardadaHidratada } from './soporte/menu-de-la-guardada'
import { expect, test, type Page } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarRolesDePrueba,
  correoDePrueba,
  crearPersona,
  darRolDePrueba,
  PREFIJO_ROL_E2E,
} from './soporte/base'
import { encimaDe, hijasDe } from './soporte/cotizar-encima'
import { guardarPorLaHoja, numeroDeLaCotizacion } from './soporte/cotizar-guardada'
import { limpiarGuardado, prepararGuardado, tipearEnLaHoja } from './soporte/cotizar-guardar'
import { literal, sql } from './soporte/sql'

// El «+» de «Compartir la cotización» (`docs/UX.md` › «Cotización: compartir»): a la derecha del botón único, cotiza encima de una vigente de la misma versión (sin
// el aviso de versión) y abre la nueva; desde la anterior, abre la que ya había. Apagado con su motivo con cambios sin guardar y para quien sólo ve. Lo que la base
// decide (una viva por anterior, el intento, los permisos) está en `supabase/tests/cotizacion-encima.sql`; el Modo Live, en `cotizaciones-compartir.spec.ts`.
test.describe.configure({ mode: 'serial' })

let origen = { id: '', nombre: '' }
let duena = ''
let lead = ''
let vera = ''

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  await borrarRolesDePrueba()
  ;({ origen, duena, lead } = await prepararGuardado(proyecto, 'masencima'))
  vera = correoDePrueba(`vera-encima-compartir-${proyecto}`)
  await crearPersona({
    email: vera,
    contrasena: CONTRASENA,
    nombre: 'Vera Solover',
    invitada: true,
  })
  await darRolDePrueba({
    email: vera,
    rol: { nombre: `${PREFIJO_ROL_E2E}Sólo ver compartir`, clave: 'e2e_solo_ver_compartir' },
    permisos: ['cotizaciones.ver'],
  })
})

test.afterAll(async () => {
  await limpiarGuardado()
  await borrarRolesDePrueba()
})

const MAS = 'Crear nueva cotización encima de esta'
const CON_CAMBIOS =
  'Guarda o descarta tus cambios antes de cotizar encima: la versión nueva lleva lo guardado.'
const panel = (page: Page) => page.getByRole('dialog', { name: 'Compartir cotización' })
const mas = (page: Page) => panel(page).getByRole('button', { name: MAS, exact: true })

// Una vigente guardada por la hoja con la publicada de hoy (la dueña, con la sesión abierta).
const guardarUna = (page: Page): Promise<string> =>
  guardarPorLaHoja(page, { origenId: origen.id, lead, pub: '100' })

// Abre «Compartir la cotización» desde la cabecera de la guardada abierta. Quien sólo ve no tiene «Guardar» que diga que hidrató: un toque antes se pierde y se repite.
async function abrirCompartir(page: Page): Promise<void> {
  const boton = cabeceraDeLaGuardada(page).getByRole('button', { name: 'Compartir', exact: true })
  await expect(async () => {
    if (!/[?&]panel=compartir/.test(page.url())) {
      await boton.click({ timeout: 1000 })
    }
    await expect(page).toHaveURL(/[?&]panel=compartir/, { timeout: 1000 })
  }).toPass()
  await expect(mas(page)).toBeVisible()
}

// La guardada, ya hidratada para quien la puede guardar, con «Compartir» abierto.
async function abrirLaGuardadaYCompartir(page: Page, id: string): Promise<void> {
  await page.goto(`/cotizaciones/${id}`)
  await esperarLaGuardadaHidratada(page)
  await abrirCompartir(page)
}

test('E2E el «+» cotiza encima de una vigente y abre la nueva; desde la anterior, abre la que ya había', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  const anterior = await guardarUna(page)
  await abrirLaGuardadaYCompartir(page, anterior)
  await expect(page.locator('[data-aviso-de-version]')).toHaveCount(0)

  // A la derecha del botón único y a su altura, con su nombre de `title`.
  await expect(mas(page)).toHaveAttribute('title', MAS)
  await expect(mas(page)).not.toHaveAttribute('aria-disabled', 'true')
  const principal = await panel(page).locator('#compartir-cotizacion-boton').boundingBox()
  const suCaja = await mas(page).boundingBox()
  expect(principal, 'el botón único').not.toBeNull()
  expect(suCaja, 'el «+»').not.toBeNull()
  if (principal !== null && suCaja !== null) {
    expect(suCaja.x).toBeGreaterThanOrEqual(principal.x + principal.width - 1)
    expect(Math.abs(suCaja.y - principal.y)).toBeLessThanOrEqual(2)
  }

  // Mientras trabaja (la action, retenida): ocupado, y el pie no cambia de alto.
  const pie = panel(page).locator('[data-slot="dialog-footer"]')
  const altoAntes = (await pie.boundingBox())?.height
  let soltar = () => {}
  const retenida = new Promise<void>((listo) => {
    soltar = listo
  })
  const esLaAction = (url: URL) => url.pathname === `/cotizaciones/${anterior}`
  await page.route(esLaAction, async (ruta) => {
    if (ruta.request().method() === 'POST' && ruta.request().headers()['next-action']) {
      await retenida
    }
    await ruta.fallback()
  })
  await mas(page).click()
  await expect(mas(page)).toHaveAttribute('aria-busy', 'true')
  expect((await pie.boundingBox())?.height).toBe(altoAntes)
  soltar()
  await page.unroute(esLaAction)

  // La nueva, con el lead y el vehículo de la anterior; la URL no lleva el panel.
  await expect.poll(() => encimaDe(anterior)).not.toBe('')
  const nueva = encimaDe(anterior)
  await expect(page).toHaveURL(new RegExp(`/cotizaciones/${nueva}$`))
  await expect(
    page.getByRole('link', { name: `Versión 2 de la n.º ${numeroDeLaCotizacion(anterior)}` }),
  ).toHaveAttribute('href', `/cotizaciones/${anterior}`)
  expect(
    sql(`select count(*) from public.cotizaciones n join public.cotizaciones a on a.id = n.cotizacion_padre_id
          where n.id = ${literal(nueva)}::uuid and n.version = 2 and n.lead_id is not distinct from a.lead_id
            and n.vehiculo_id is not distinct from a.vehiculo_id`),
  ).toBe('1')

  // Desde la anterior, el «+» abre la que ya había y lo dice; no crea otra.
  await abrirLaGuardadaYCompartir(page, anterior)
  await expect(mas(page)).not.toHaveAttribute('aria-disabled', 'true')
  await mas(page).click()
  await expect(page).toHaveURL(new RegExp(`/cotizaciones/${nueva}$`))
  await expect(page.getByText('Ya había una cotización encima de esta')).toBeVisible()
  expect(hijasDe(anterior)).toBe(1)
})

test('E2E con lo tipeado y sin guardar, el «+» espera con su motivo', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  const anterior = await guardarUna(page)
  await page.goto(`/cotizaciones/${anterior}`)
  await esperarLaGuardadaHidratada(page)
  await tipearEnLaHoja(page, 'pub', '50')
  await abrirCompartir(page)
  await expect(mas(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(mas(page)).toHaveAttribute('title', `${MAS}. ${CON_CAMBIOS}`)
  await expect(panel(page).getByText(CON_CAMBIOS)).toBeVisible()
  // Playwright espera a que un botón `aria-disabled` se encienda: el toque va forzado para probar que no manda nada.
  await mas(page).click({ force: true })
  await expect(page).toHaveURL(/[?&]panel=compartir/)
  expect(hijasDe(anterior)).toBe(0)
})

test('E2E quien sólo ve tiene el «+» apagado con su motivo', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  const anterior = await guardarUna(page)
  await page.context().clearCookies()
  await entrar(page, vera, { fresco: true })
  await page.goto(`/cotizaciones/${anterior}`)
  await abrirCompartir(page)
  const motivo = 'No puedes cotizar encima de esta cotización.'
  await expect(mas(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(mas(page)).toHaveAttribute('title', `${MAS}. ${motivo}`)
  await expect(panel(page).getByText(motivo)).toBeVisible()
})
