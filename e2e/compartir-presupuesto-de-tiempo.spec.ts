import { readFile } from 'node:fs/promises'
import type { BrowserContext, Page, TestInfo } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA } from './soporte/alta'
import {
  BASE_DE_CAPA,
  borrarPlantillasDeArte,
  sembrarPlantillaDeArte,
} from './soporte/artes-editor'
import { paginaConDatos } from './soporte/artes-pdf'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { logosDePrueba } from './soporte/cotizacion-tarjeta-logo'
import { guardarLaHojaAbierta } from './soporte/cotizar-pdf'
import { ponerElLogo } from './soporte/cotizar-pdf-logo'
import { cotizarEnLaSubasta, urlDeLaSubasta } from './soporte/cotizar-vista-previa'
import { restaurarEmpresa, tomarInstantaneaDeEmpresa } from './soporte/empresa'
import { borrarFotosDe } from './soporte/fotos'
import { borrarLeadsDePrueba, crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { cabeceraDeLaGuardada, esperarLaGuardadaHidratada } from './soporte/menu-de-la-guardada'
import { crearAsesoraDeLaSemilla } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import {
  anotarLaMedida,
  bytesDeLaImagen,
  enFrio,
  medirApertura,
  pixelesDistintos,
  type Medida,
} from './soporte/tiempo-de-la-vista-previa'
import { cargarVehiculos, vehiculoPorTitulo } from './soporte/vehiculos'
import { sembrarFotos } from './soporte/vehiculos-lista'

// El presupuesto de tiempo de «Compartir la cotización» (`docs/RENDIMIENTO.md` › «Imagen de la tarjeta»): desde el clic en «Compartir» hasta la imagen
// dibujada en el panel, con la tarjeta y con una plantilla de arte por defecto, la mediana de cinco aperturas en frío (cada una en un contexto nuevo) tras una
// de calentamiento; y la imagen que se ve y se comparte, la misma que da la ruta de la imagen (la tarjeta) o la misma en frío y con todo ya pedido (la
// plantilla), y la misma al volver a abrir. Una cotización de la subasta con el logo de la empresa y dos fotos; la plantilla con textos, la tarjeta y una foto.
test.describe.configure({ mode: 'serial' })

const PREFIJO = 'E2E Tiempo de compartir'
const MUESTRAS = 5
// El presupuesto (`docs/RENDIMIENTO.md` › «Imagen de la tarjeta»): la mediana en frío, con la tarjeta y con la plantilla.
const TOPE_MS = 1500
// El tope es el de escritorio; en el celular sólo se compara la imagen.
const SOLO_ESCRITORIO = 'Sólo escritorio: el presupuesto de tiempo es el de escritorio.'
const IMAGEN = 'img[data-compartir-imagen]'

type Sesion = Awaited<ReturnType<BrowserContext['storageState']>>

let instantanea: Awaited<ReturnType<typeof tomarInstantaneaDeEmpresa>> | undefined
let sesion: Sesion | undefined
let asesoraId = ''
let subasta = ''
let vehiculo = ''
let guardada = ''
let plantilla = ''
let nombreDeLaPlantilla = ''

const panel = (page: Page) => page.getByRole('dialog', { name: 'Compartir cotización' })
const botonCompartir = (page: Page) =>
  cabeceraDeLaGuardada(page).getByRole('button', { name: 'Compartir', exact: true })

// La capa de la tarjeta de la cotización en el arte, bajo los datos y al lado de la foto.
const capaDeLaTarjeta = {
  ...BASE_DE_CAPA,
  id: 'tarjeta',
  tipo: 'tarjeta',
  x: 40,
  y: 560,
  ancho: 1000,
  alto: 480,
  radio: 0,
  borde: null,
  grosor: 0,
}

function laSesion(): Sesion {
  if (sesion === undefined) throw new Error('Falta la sesión de la asesora.')
  return sesion
}

// La guardada abierta y ya hidratada (un clic antes se pierde), con la red quieta: lo que se mide empieza en el clic.
async function abrirLaGuardada(page: Page) {
  await page.goto(`/cotizaciones/${guardada}`)
  await esperarLaGuardadaHidratada(page)
  await page.waitForLoadState('networkidle')
}

const abrirCompartir = (page: Page) => () => botonCompartir(page).click()

async function cerrarCompartir(page: Page) {
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
}

// Una apertura en frío y, en la misma página, la segunda (lo que se repite).
async function unaMuestra(page: Page): Promise<{ fria: Medida; otra: Medida }> {
  await abrirLaGuardada(page)
  const fria = await medirApertura(page, { abrir: abrirCompartir(page), objetivo: IMAGEN })
  await cerrarCompartir(page)
  const otra = await medirApertura(page, { abrir: abrirCompartir(page), objetivo: IMAGEN })
  return { fria, otra }
}

// La de calentamiento (se descarta: el servidor carga sus módulos la primera vez) y cinco en frío.
async function medirElModal(page: Page, info: TestInfo, lugar: string) {
  const browser = page.context().browser()
  if (browser === null) throw new Error('Sin navegador.')
  await enFrio(browser, info, laSesion(), unaMuestra)
  const muestras: { fria: Medida; otra: Medida }[] = []
  for (let i = 0; i < MUESTRAS; i += 1) {
    muestras.push(await enFrio(browser, info, laSesion(), unaMuestra))
  }
  const fria = anotarLaMedida(
    info,
    `${lugar} en frío`,
    muestras.map((m) => m.fria),
  )
  const otra = anotarLaMedida(
    info,
    `${lugar} al volver a abrir`,
    muestras.map((m) => m.otra),
  )
  return { fria, otra }
}

// Con la plantilla por defecto de la asesora en la subasta (lo que escribe `artes_por_defecto_poner`) y sin ella al terminar.
async function conLaPlantillaPorDefecto<T>(hacer: () => Promise<T>): Promise<T> {
  sql(`insert into public.artes_por_defecto (usuario_id, origen_id, tipo, plantilla_id)
    values (${literal(asesoraId)}::uuid, ${literal(subasta)}::uuid, 'imagen', ${literal(plantilla)}::uuid)
    on conflict do nothing`)
  try {
    return await hacer()
  } finally {
    sql(`delete from public.artes_por_defecto where usuario_id = ${literal(asesoraId)}::uuid`)
  }
}

test.beforeAll(async ({ browser }, info) => {
  info.setTimeout(240_000)
  const proyecto = info.project.name
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  borrarPlantillasDeArte(PREFIJO)
  instantanea = await tomarInstantaneaDeEmpresa()
  await crearDuenaDePrueba({
    email: correoDePrueba(`duena-tiempo-${proyecto}`),
    contrasena: CONTRASENA,
    nombre: 'Tania Tiempo',
  })
  const asesora = await crearAsesoraDeLaSemilla(`tiempo-${proyecto}`)
  asesoraId = sql(`select id from public.perfiles where email = ${literal(asesora.email)}`)
  const lead = await crearLead({
    nombre: `tiempo ${proyecto}`,
    telefono: telefonoAlAzar(),
    deQuien: asesora.email,
  })
  subasta = sql("select id from public.origenes where clave = 'subasta_usa'")
  const titulo = `Tiempo Corolla ${proyecto}`
  await cargarVehiculos(subasta, [
    { titulo, anio: 2021, atributos: { tipo_vehiculo: 'autos', ubicacion_estado: 'TX' } },
  ])
  vehiculo = (await vehiculoPorTitulo(titulo))?.id ?? ''
  expect(vehiculo, 'el vehículo de la subasta').not.toBe('')
  await sembrarFotos(vehiculo, 2)
  // El logo de la empresa (la tarjeta de la subasta lo dibuja): un WebP, que el servidor convierte para dibujar.
  const { webp } = await logosDePrueba()
  await ponerElLogo(webp.datos, webp.extension, webp.tipo)
  nombreDeLaPlantilla = `${PREFIJO} ${proyecto}`
  plantilla = sembrarPlantillaDeArte({
    nombre: nombreDeLaPlantilla,
    autorId: asesoraId,
    formato: 'cuadrado',
    capas: [...paginaConDatos(), capaDeLaTarjeta],
  })

  const contexto = await browser.newContext({
    baseURL: info.project.use.baseURL,
    locale: info.project.use.locale,
    timezoneId: info.project.use.timezoneId,
  })
  try {
    const page = await contexto.newPage()
    await cotizarEnLaSubasta(page, asesora.email, urlDeLaSubasta(subasta, lead, vehiculo))
    guardada = await guardarLaHojaAbierta(page)
    sesion = await contexto.storageState()
  } finally {
    await contexto.close()
  }
})

test.afterAll(async ({}, info) => {
  info.setTimeout(120_000)
  borrarPlantillasDeArte(PREFIJO)
  if (vehiculo !== '') {
    await borrarFotosDe([vehiculo])
    sql(`delete from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid`)
    sql(`delete from public.vehiculos where id = ${literal(vehiculo)}::uuid`)
  }
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  await restaurarEmpresa(instantanea)
})

test('E2E la tarjeta en el modal de compartir, dibujada en ≤ 1,5 s en frío', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'escritorio', SOLO_ESCRITORIO)
  info.setTimeout(240_000)
  const { fria } = await medirElModal(page, info, 'la tarjeta en compartir')
  expect(fria.ms, 'la mediana en frío, del clic a la imagen').toBeLessThanOrEqual(TOPE_MS)
})

test('E2E la tarjeta en el modal de compartir sale idéntica a la de la ruta y al volver a abrir', async ({
  browser,
}, info) => {
  info.setTimeout(120_000)
  await enFrio(browser, info, laSesion(), async (page) => {
    await abrirLaGuardada(page)
    await botonCompartir(page).click()
    const imagen = panel(page).locator(IMAGEN)
    await expect(imagen).toHaveAttribute('src', /^blob:/, { timeout: 30_000 })
    await expect(panel(page).getByRole('button', { name: 'Compartir', exact: true })).toBeEnabled()
    const vista = await bytesDeLaImagen(imagen)
    const deLaRuta = await (await page.request.get(`/cotizaciones/${guardada}/imagen`)).body()
    expect(await pixelesDistintos(vista, deLaRuta, 1)).toMatchObject({ distintos: 0 })

    // Lo que se comparte: el PNG que baja «Descargar imagen», la misma tarjeta.
    const descarga = page.waitForEvent('download')
    await panel(page).getByRole('button', { name: 'Compartir', exact: true }).click()
    await page.getByRole('menuitem', { name: /^Descargar imagen/ }).click()
    const bajada = await descarga
    expect(bajada.suggestedFilename()).toMatch(/\.png$/)
    const compartida = await readFile(await bajada.path())
    expect(await pixelesDistintos(compartida, deLaRuta, 1)).toMatchObject({ distintos: 0 })

    await cerrarCompartir(page)
    await botonCompartir(page).click()
    await expect(panel(page).locator(IMAGEN)).toHaveAttribute('src', /^blob:/, { timeout: 30_000 })
    expect(
      await pixelesDistintos(await bytesDeLaImagen(panel(page).locator(IMAGEN)), vista),
    ).toMatchObject({ distintos: 0 })
  })
})

test('E2E la plantilla de arte en el modal de compartir, dibujada en ≤ 1,5 s en frío', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'escritorio', SOLO_ESCRITORIO)
  info.setTimeout(300_000)
  const { fria } = await conLaPlantillaPorDefecto(() =>
    medirElModal(page, info, 'la plantilla en compartir'),
  )
  expect(fria.ms, 'la mediana en frío, del clic a la imagen').toBeLessThanOrEqual(TOPE_MS)
})

test('E2E la plantilla de arte en el modal de compartir sale idéntica en frío, con todo ya pedido y al volver a abrir', async ({
  browser,
}, info) => {
  info.setTimeout(180_000)
  const laImagen = async (page: Page) => {
    await expect(
      panel(page).getByRole('button', { name: `Imagen: ${nombreDeLaPlantilla}` }),
    ).toBeVisible()
    const imagen = panel(page).locator(IMAGEN)
    await expect(imagen).toHaveAttribute('src', /^blob:/, { timeout: 30_000 })
    return bytesDeLaImagen(imagen)
  }
  await conLaPlantillaPorDefecto(async () => {
    const fria = await enFrio(browser, info, laSesion(), async (page) => {
      await abrirLaGuardada(page)
      await botonCompartir(page).click()
      return laImagen(page)
    })
    await enFrio(browser, info, laSesion(), async (page) => {
      // Con todo lo que se pueda adelantar ya pedido: el puntero sobre «Compartir» y la red quieta antes del clic.
      await abrirLaGuardada(page)
      await botonCompartir(page).hover()
      await page.waitForLoadState('networkidle')
      await botonCompartir(page).click()
      const precargada = await laImagen(page)
      expect(await pixelesDistintos(precargada, fria)).toMatchObject({ distintos: 0 })
      await cerrarCompartir(page)
      await botonCompartir(page).click()
      expect(await pixelesDistintos(await laImagen(page), fria)).toMatchObject({ distintos: 0 })
    })
  })
})
