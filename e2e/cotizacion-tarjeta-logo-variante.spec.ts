// @sin-celular-archivo: el editor de la tarjeta pide al menos 1.024 px, Empresa es Configuración y la imagen y el PDF los arma el servidor
import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import {
  cajaInteriorDe,
  esAzul,
  esRosa,
  logoRosa,
  logosDePrueba,
  plantillaConElLogo,
  ponerUnaVariante,
  puntosDeLaCaja,
  quitarLaVariante,
} from './soporte/cotizacion-tarjeta-logo'
import { ponerElLogo } from './soporte/cotizar-pdf-logo'
import { leerElPdf } from './soporte/cotizar-pdf'
import { abrirLaVistaPrevia, hoja } from './soporte/cotizar-vista-previa'
import { restaurarEmpresa, tomarInstantaneaDeEmpresa } from './soporte/empresa'
import { borrarLeadsDePrueba, crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { crearOrigenDePrueba, PREFIJO_CLAVE_E2E } from './soporte/origenes'
import { abrirElPanel, cerrarElPanel, tarjetaDibujada } from './soporte/plantilla'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import {
  copiarLaFormulaDeLaSubasta,
  crearVehiculo,
  publicarComoLaDuena,
} from './soporte/tarjeta-cuadricula'
import { abrirLaFormula } from './soporte/rutas-de-la-formula'

// Una celda de logo elige en «Cuál logo» una variante del logo (glosario «Variante del logo», `docs/COTIZADOR.md` › «Plantilla de tarjeta (PDF)»): la dibujan la
// vista previa, la imagen y el PDF; quitada en Empresa, el diálogo dice cuántas tarjetas la usan, la tarjeta vuelve al principal y el editor lo avisa con «Ir a
// la celda». Un origen propio con la fórmula de la subasta y la réplica de V1 con su celda logo abajo a la derecha (Principal azul, variante rosa).

const RAIZ = 'tjvar_'

let duena = ''
let origen = ''
let guardada = ''
let logos: Awaited<ReturnType<typeof logosDePrueba>>

const celdaDelLogo = (t: Locator) => t.locator('[data-celda="logo"]')

function borrarLoDeEsteSpec(): void {
  const mios = `select id from public.origenes where clave like '${PREFIJO_CLAVE_E2E}${RAIZ}%'`
  sql(`
    delete from public.cotizaciones where origen_id in (${mios});
    delete from public.vehiculos where origen_id in (${mios});
    delete from public.origenes where id in (${mios})`)
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(180_000)
  const proyecto = info.project.name
  borrarLoDeEsteSpec()
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  logos = await logosDePrueba()
  duena = correoDePrueba(`duena-tjvar-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Vera Variante' })
  const lead = await crearLead({
    nombre: `variante ${proyecto}`,
    telefono: telefonoAlAzar(),
    deQuien: duena,
  })
  origen = (
    await crearOrigenDePrueba(`E2E variante ${proyecto}`, `${RAIZ}${proyecto}`, { tipo: 'subasta' })
  ).id
  copiarLaFormulaDeLaSubasta(origen)
  const vehiculo = await crearVehiculo(origen, `Variante Hilux ${proyecto}`)
  await publicarComoLaDuena(duena, origen, plantillaConElLogo())
  sembrarCotizaciones({
    origenId: origen,
    vehiculoId: vehiculo,
    leadId: lead,
    creadoPor: idDePersona(duena),
    cuantas: 1,
  })
  guardada = sql(`select id from public.cotizaciones where origen_id = ${literal(origen)}::uuid`)
})

test.afterAll(async ({}, info) => {
  info.setTimeout(120_000)
  borrarLoDeEsteSpec()
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
})

async function abrirLaGuardada(page: Page) {
  await page.goto(`/cotizaciones/${guardada}`)
  await expect(hoja(page)).toBeVisible()
  return abrirLaVistaPrevia(page)
}

// El color de la caja del logo en la imagen de la tarjeta de la guardada, abajo a la derecha.
async function colorDelLogoEnLaImagen(page: Page, t: Locator) {
  const caja = await cajaInteriorDe(celdaDelLogo(t))
  const respuesta = await page.request.get(`/cotizaciones/${guardada}/imagen`)
  expect(respuesta.status()).toBe(200)
  return (await puntosDeLaCaja(await respuesta.body(), caja)).abajoDerecha
}

test('E2E elige en «Cuál logo» una variante, publica, y la vista previa, la imagen y el PDF dibujan ésa', async ({
  page,
}, info) => {
  const antes = await tomarInstantaneaDeEmpresa()
  const rosa = await ponerUnaVariante('Rosa E2E', await logoRosa(), 'png')
  try {
    await ponerElLogo(logos.png.datos, logos.png.extension, logos.png.tipo)
    sql('update public.ajustes_empresa set logo_oscuro_ruta = null where id = 1')
    await entrar(page, duena, { fresco: true })
    await abrirLaFormula(page, origen, 'tarjeta', 'lugar=celdas.logo')
    const panel = await abrirElPanel(page, 'Celda')
    const cual = panel.getByRole('radiogroup', { name: 'Cuál logo' })
    await expect(cual).toBeVisible()
    await expect(cual.getByRole('radio', { name: /Para fondo oscuro/ })).toBeDisabled()
    await expect(cual.getByText('Sin logo para fondo oscuro: súbelo en Empresa.')).toBeVisible()
    const principal = cual.getByRole('radio', { name: 'Principal' })
    await expect(principal).toBeChecked()
    // Con las flechas: la oscura apagada se salta.
    await principal.focus()
    await page.keyboard.press('ArrowRight')
    await expect(cual.getByRole('radio', { name: 'Rosa E2E' })).toBeChecked()
    // La dibujan la tarjeta del lienzo y la muestra del panel.
    const elegida = `img[data-logo-de-la-celda][src*="${rosa.ruta}"]`
    await expect(tarjetaDibujada(page).locator(elegida)).toBeVisible()
    await expect(panel.locator(elegida)).toBeVisible()
    await capturar(page, info, 'cual-logo')

    await cerrarElPanel(page)
    await page.getByRole('button', { name: 'Guardar borrador' }).click()
    await page.getByRole('button', { name: 'Publicar…' }).click()
    const modal = page.getByRole('dialog', { name: /^Publicar la tarjeta de / })
    await modal.getByLabel('Nota de la versión').fill('El logo rosa')
    await modal.getByRole('button', { name: 'Publicar', exact: true }).click()
    await expect(page.getByText('Se publicó la tarjeta.')).toBeVisible()

    const t = await abrirLaGuardada(page)
    await expect(celdaDelLogo(t).locator(`img[src*="${rosa.ruta}"]`)).toBeVisible()
    expect(esRosa(await colorDelLogoEnLaImagen(page, t))).toBe(true)
    // Sin Principal, la única imagen del PDF es la variante.
    sql('update public.ajustes_empresa set logo_ruta = null where id = 1')
    expect((await leerElPdf(page, guardada)).leido.imagenes).toBe(1)
  } finally {
    await restaurarEmpresa(antes)
    await publicarComoLaDuena(duena, origen, plantillaConElLogo())
    quitarLaVariante(rosa.id)
  }
})

test('E2E quitar la variante dice cuántas tarjetas la usan, y la tarjeta vuelve al principal con su aviso en el editor', async ({
  page,
}) => {
  const antes = await tomarInstantaneaDeEmpresa()
  const rosa = await ponerUnaVariante('Rosa quitada E2E', await logoRosa(), 'png')
  try {
    await ponerElLogo(logos.png.datos, logos.png.extension, logos.png.tipo)
    await publicarComoLaDuena(duena, origen, plantillaConElLogo({ variante: rosa.id }))
    await entrar(page, duena, { fresco: true })
    expect(esRosa(await colorDelLogoEnLaImagen(page, await abrirLaGuardada(page)))).toBe(true)

    await page.goto('/configuracion/empresa')
    await page
      .getByRole('region', { name: 'Logos', exact: true })
      .getByRole('button', { name: 'Gestionar logos', exact: true })
      .click()
    const lista = page.getByRole('dialog', { name: 'Logos', exact: true })
    await lista
      .locator('li[data-logo]')
      .filter({ hasText: 'Rosa quitada E2E' })
      .getByRole('button', { name: 'Más acciones de Rosa quitada E2E' })
      .click()
    await page.getByRole('menuitem', { name: 'Quitar…', exact: true }).click()
    const quitar = page.getByRole('dialog', { name: /^Quitar el logo «Rosa quitada E2E»/ })
    await expect(
      quitar.getByText('La usa 1 tarjeta de cotización: pasará a usar el logo principal.'),
    ).toBeVisible()
    await quitar.getByRole('button', { name: 'Quitar logo', exact: true }).click()
    await expect(page.getByText('«Rosa quitada E2E» quitado.')).toBeVisible()

    const principal = sql('select logo_ruta from public.ajustes_empresa where id = 1')
    const t = await abrirLaGuardada(page)
    await expect(celdaDelLogo(t).locator(`img[src*="${principal}"]`)).toBeVisible()
    expect(esAzul(await colorDelLogoEnLaImagen(page, t))).toBe(true)

    await abrirLaFormula(page, origen, 'tarjeta')
    await expect(page.getByText('El logo elegido ya no existe: va el principal.')).toBeVisible()
    await page.getByRole('button', { name: 'Ir a la celda' }).click()
    await expect(
      page
        .getByRole('grid', { name: 'Lienzo de la tarjeta' })
        .getByRole('gridcell', { name: 'Logo' }),
    ).toHaveAttribute('aria-selected', 'true')
  } finally {
    await restaurarEmpresa(antes)
    await publicarComoLaDuena(duena, origen, plantillaConElLogo())
    quitarLaVariante(rosa.id)
  }
})
