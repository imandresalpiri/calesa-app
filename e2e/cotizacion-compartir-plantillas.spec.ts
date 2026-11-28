import type { Locator, Page, TestInfo } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA } from './soporte/alta'
import { borrarPlantillasDeArte, sembrarPlantillaDeArte } from './soporte/artes-editor'
import { paginaConDatos } from './soporte/artes-pdf'
import {
  dejarElAsistenteComoEnLaMigracion,
  levantarServidorFalso,
  TEXTO_DEL_SERVIDOR_FALSO,
  type ServidorFalso,
} from './soporte/asistente-ia'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { guardarLaHojaAbierta } from './soporte/cotizar-pdf'
import { cotizarEnLaSubasta, urlDeLaSubasta } from './soporte/cotizar-vista-previa'
import { borrarFotosDe } from './soporte/fotos'
import { borrarLeadsDePrueba, crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { cabeceraDeLaGuardada } from './soporte/menu-de-la-guardada'
import { capturar, crearAsesoraDeLaSemilla, sinScrollHorizontal, tactil } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { cargarVehiculos, vehiculoPorTitulo } from './soporte/vehiculos'
import { sembrarFotos } from './soporte/vehiculos-lista'

// «Compartir la cotización» con plantillas de arte (`docs/GLOSARIO.md` › «Compartir la cotización»): abre con la plantilla de arte de imagen por
// defecto de quien comparte; el aviso de la subasta pasada se descarta con «Compartir igual» sin mover el área; el área mide lo mismo en las tres
// vistas; un atajo del asistente de IA (contra un servidor falso) reescribe el texto y «Volver al texto base» lo repone; el PDF baja la plantilla
// elegida; tres fotos en collage bajan una sola imagen. El asistente es una fila global: corre en serie y la deja como en la migración.
test.describe.configure({ mode: 'serial' })

const PREFIJO = 'E2E Compartir plantillas'
const VIN = '1HGCM82633A004352'

let servidor: ServidorFalso
let asesora = { email: '', nombre: '' }
let vehiculo = ''
let titulo = ''
let lead = ''
let subasta = ''
let guardada = ''
let deImagen = ''
let dePdf = ''
let nombreDeImagen = ''
let nombreDePdf = ''

const panel = (page: Page) => page.getByRole('dialog', { name: 'Compartir cotización' })
const area = (page: Page) => panel(page).locator('[data-area-de-compartir]')
const hueco = (page: Page) => panel(page).locator('[data-aviso-de-compartir]')
const vista = (page: Page, nombre: string) =>
  panel(page).getByRole('group', { name: 'Vista' }).getByRole('button', { name: nombre })

// El asistente encendido contra el servidor falso, con una clave en Vault y sus últimos 4, como lo dejan «Guardar» y la clave en Integraciones.
function encenderElAsistente(urlBase: string) {
  sql(`
    delete from vault.secrets where name = 'integracion:asistente_ia';
    select vault.create_secret('e2e-clave-buena', 'integracion:asistente_ia');
    update public.integraciones
       set activa = true, secreto_guardado_en = now(),
           config = config || jsonb_build_object('url_base', ${literal(urlBase)}::text, 'preajuste', 'otro', 'clave_termina_en', 'uena')
     where clave = 'asistente_ia';`)
}

type Caja = Awaited<ReturnType<Locator['boundingBox']>>

async function elTextoConElAsistente(page: Page, info: TestInfo, caja: Caja) {
  // «Ver el texto»: un atajo del asistente reescribe el texto; «Volver al texto base» lo repone. El área, igual.
  await vista(page, 'Ver el texto').click()
  const texto = panel(page).locator('#compartir-cotizacion-texto')
  await expect(texto).toHaveValue(new RegExp(`^${titulo}\\n`))
  expect(await area(page).boundingBox()).toEqual(caja)
  const atajo = panel(page).getByRole('button', { name: 'Más corto' })
  await tactil(page, atajo)
  await atajo.click()
  await expect(texto).toHaveValue(TEXTO_DEL_SERVIDOR_FALSO)
  expect(servidor.pedidos.length, 'el asistente llamó al proveedor').toBeGreaterThan(0)
  await capturar(page, info, 'texto-del-asistente')
  await panel(page).getByRole('button', { name: 'Volver al texto base' }).click()
  await expect(texto).toHaveValue(new RegExp(`^${titulo}\\n`))
}

async function elPdfDeLaPlantilla(page: Page, info: TestInfo, caja: Caja) {
  // «Ver el PDF»: sin plantilla de PDF por defecto, el de la cotización; elegida la plantilla, «Descargar PDF» la pide.
  await vista(page, 'Ver el PDF').click()
  const selectorDelPdf = panel(page).getByRole('button', { name: 'PDF: PDF de la cotización' })
  await expect(selectorDelPdf).toBeVisible()
  expect(await area(page).boundingBox()).toEqual(caja)
  await selectorDelPdf.click()
  await page.getByRole('menuitemradio', { name: nombreDePdf }).click()
  await expect(panel(page).getByRole('button', { name: `PDF: ${nombreDePdf}` })).toBeVisible()
  await expect(panel(page).locator('img[data-compartir-imagen]').first()).toHaveAttribute(
    'src',
    /^blob:/,
    { timeout: 30_000 },
  )
  expect(await area(page).boundingBox()).toEqual(caja)
  await capturar(page, info, 'pdf-de-la-plantilla')
  const pedido = page.waitForRequest(
    (r) =>
      r.url().includes(`/cotizaciones/${guardada}/pdf`) && r.url().includes(`plantilla=${dePdf}`),
  )
  const descarga = page.waitForEvent('download')
  await panel(page).getByRole('button', { name: 'Descargar PDF' }).click()
  await pedido
  expect((await descarga).suggestedFilename()).toMatch(/\.pdf$/)
}

async function elCollageDeTres(page: Page, info: TestInfo, caja: Caja) {
  // «Fotos del vehículo»: tres marcadas en collage cuadrado bajan una sola imagen.
  await vista(page, 'Ver la imagen').click()
  await panel(page)
    .getByRole('button', { name: `Imagen: ${nombreDeImagen}` })
    .click()
  await page.getByRole('menuitemradio', { name: 'Fotos del vehículo' }).click()
  for (const foto of ['Foto 1', 'Foto 2', 'Foto 3']) {
    await panel(page).getByRole('checkbox', { name: foto }).click()
    await expect(panel(page).getByRole('checkbox', { name: foto })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  }
  await panel(page).locator('[data-interruptor-collage]').click()
  await panel(page).getByText('Cuadrado', { exact: true }).click()
  await expect(
    panel(page).getByRole('img', { name: 'Collage de las fotos del vehículo' }),
  ).toBeVisible({
    timeout: 30_000,
  })
  expect(await area(page).boundingBox()).toEqual(caja)
  await capturar(page, info, 'collage-cuadrado')
  const descargas: string[] = []
  page.on('download', (d) => descargas.push(d.suggestedFilename()))
  const laImagen = page.waitForEvent('download')
  await panel(page).getByRole('button', { name: 'Compartir', exact: true }).click()
  await page.getByRole('menuitem', { name: /^Descargar imagen/ }).click()
  expect((await laImagen).suggestedFilename()).toMatch(/\.png$/)
  expect(descargas).toHaveLength(1)
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(180_000)
  const proyecto = info.project.name
  servidor = await levantarServidorFalso()
  dejarElAsistenteComoEnLaMigracion()
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  borrarPlantillasDeArte(PREFIJO)
  await crearDuenaDePrueba({
    email: correoDePrueba(`duena-plantillas-${proyecto}`),
    contrasena: CONTRASENA,
    nombre: 'Paula Plantillas',
  })
  asesora = await crearAsesoraDeLaSemilla(`plantillas-${proyecto}`)
  const asesoraId = sql(`select id from public.perfiles where email = ${literal(asesora.email)}`)
  lead = await crearLead({
    nombre: `plantillas ${proyecto}`,
    telefono: telefonoAlAzar(),
    deQuien: asesora.email,
  })
  subasta = sql("select id from public.origenes where clave = 'subasta_usa'")
  titulo = `Plantillas Corolla ${proyecto}`
  await cargarVehiculos(subasta, [
    { titulo, anio: 2021, atributos: { tipo_vehiculo: 'autos', ubicacion_estado: 'TX' } },
  ])
  vehiculo = (await vehiculoPorTitulo(titulo))?.id ?? ''
  expect(vehiculo, 'el vehículo de la subasta').not.toBe('')
  sql(`update public.vehiculos set vin = ${literal(VIN)} where id = ${literal(vehiculo)}::uuid`)
  await sembrarFotos(vehiculo, 3)

  nombreDeImagen = `${PREFIJO} imagen ${proyecto}`
  nombreDePdf = `${PREFIJO} PDF ${proyecto}`
  deImagen = sembrarPlantillaDeArte({
    nombre: nombreDeImagen,
    autorId: asesoraId,
    formato: 'cuadrado',
    capas: paginaConDatos(),
  })
  dePdf = sembrarPlantillaDeArte({
    nombre: nombreDePdf,
    autorId: asesoraId,
    formato: 'a4',
    capas: paginaConDatos(),
  })
  // La de imagen, por defecto para la asesora en la subasta (lo que escribe `artes_por_defecto_poner`).
  sql(`insert into public.artes_por_defecto (usuario_id, origen_id, tipo, plantilla_id)
    values (${literal(asesoraId)}::uuid, ${literal(subasta)}::uuid, 'imagen', ${literal(deImagen)}::uuid)`)
  encenderElAsistente(servidor.urlBase)
})

test.afterAll(async () => {
  dejarElAsistenteComoEnLaMigracion()
  borrarPlantillasDeArte(PREFIJO)
  if (vehiculo !== '') {
    await borrarFotosDe([vehiculo])
    sql(`delete from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid`)
    sql(`delete from public.vehiculos where id = ${literal(vehiculo)}::uuid`)
  }
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  await servidor.cerrar()
})

test('E2E abre con la plantilla por defecto; el aviso se descarta sin mover el área; el asistente, el PDF de la plantilla y el collage', async ({
  page,
  isMobile,
}, info) => {
  info.setTimeout(180_000)
  // La cotización se guarda con la subasta abierta; después, la subasta cierra (el aviso de la subasta pasada).
  await cotizarEnLaSubasta(page, asesora.email, urlDeLaSubasta(subasta, lead, vehiculo))
  guardada = await guardarLaHojaAbierta(page)
  sql(`update public.vehiculos set estado_subasta = 'terminada', subasta_en = now() - interval '2 days 1 hour', subasta_fin_en = now() - interval '2 days'
    where id = ${literal(vehiculo)}::uuid`)

  await page.goto(`/cotizaciones/${guardada}`)
  await cabeceraDeLaGuardada(page).getByRole('button', { name: 'Compartir', exact: true }).click()
  await expect(page).toHaveURL(/[?&]panel=compartir/)

  // Abre en la imagen, con la plantilla de arte por defecto dibujada en el navegador.
  await expect(vista(page, 'Ver la imagen')).toHaveAttribute('aria-pressed', 'true')
  await expect(panel(page).getByRole('button', { name: `Imagen: ${nombreDeImagen}` })).toBeVisible()
  await expect(panel(page).locator('img[data-compartir-imagen]')).toHaveAttribute('src', /^blob:/, {
    timeout: 30_000,
  })

  // El aviso de la subasta pasada, en su hueco; «Compartir igual» lo descarta y el área no se mueve.
  await expect(hueco(page)).toContainText('La subasta de este vehículo cerró el')
  const caja = await area(page).boundingBox()
  await capturar(page, info, 'plantilla-por-defecto-con-aviso')
  await hueco(page).getByRole('button', { name: 'Compartir igual' }).click()
  await expect(hueco(page)).not.toContainText('La subasta de este vehículo cerró el')
  expect(await area(page).boundingBox()).toEqual(caja)

  await elTextoConElAsistente(page, info, caja)
  await elPdfDeLaPlantilla(page, info, caja)
  await elCollageDeTres(page, info, caja)

  if (isMobile) {
    await tactil(page, panel(page).getByRole('button', { name: 'Compartir', exact: true }))
    await tactil(page, vista(page, 'Ver el texto'))
    await sinScrollHorizontal(page)
  }
})
