import { cabeceraDeLaGuardada } from './soporte/menu-de-la-guardada'
import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { ocultoDeUnaFormulaSembrada } from './soporte/cotizar-formula'
import { guardarLaHojaAbierta } from './soporte/cotizar-pdf'
import {
  abrirLaHoja,
  borrarVehiculosYSusCotizaciones,
  cargarUnVehiculoEnLaPlanilla,
  cotizarEnLaSubasta,
  urlDeLaSubasta,
} from './soporte/cotizar-vista-previa'
import { borrarFotosDe } from './soporte/fotos'
import { encenderElLive, apartarLaVentanaDelLive } from './soporte/live'
import { borrarLeadsDePrueba, crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { capturar, crearAsesoraDeLaSemilla } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { cargarVehiculos, vehiculoPorTitulo } from './soporte/vehiculos'
import { sembrarFotos } from './soporte/vehiculos-lista'
import { formatearDiaLargo, formatearHora } from '../src/shared/lib/fechas'

// «Compartir la cotización» (`docs/GLOSARIO.md` › «Compartir la cotización»): desde el detalle y desde el «⋯» de la lista se abre el panel en la imagen
// (sin plantilla de arte por defecto, la tarjeta de la cotización); «Fotos del vehículo» marca dos; «Ver el texto» muestra el texto base del origen con el
// lote, la hora del patio y el total; «Copiar texto» copia y «Ver el PDF» › «Descargar PDF» baja el PDF; el área no cambia de tamaño entre vistas; con el
// Modo Live se ve sin moneda y se copia completo; lo que un nivel esconde no viaja. La subasta de la semilla, con su plantilla.
test.describe.configure({ mode: 'serial' })

const LOTE = '44551234'
const ENLACE = 'https://www.copart.com/lot/44551234'
const OTRA = '0b7a2f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b'

let asesora = { email: '', nombre: '' }
let duena = ''
let lead = ''
let subasta = ''
let vehiculo = ''
let planilla = { origen: '', vehiculo: '' }
let titulo = ''
let guardada = ''
let cierre = ''

const numeroDe = (id: string) =>
  sql(`select numero from public.cotizaciones where id = ${literal(id)}::uuid`)
const panel = (page: Page) => page.getByRole('dialog', { name: 'Compartir cotización' })
const texto = (page: Page) => panel(page).locator('#compartir-cotizacion-texto')
const vista = (page: Page, nombre: string) =>
  panel(page).getByRole('group', { name: 'Vista' }).getByRole('button', { name: nombre })

// «Fotos del vehículo»: marcar dos; cada una se baja entera al marcarla y lleva su número de orden.
async function marcarDosFotos(page: Page) {
  await panel(page).getByRole('button', { name: 'Imagen: Tarjeta de la cotización' }).click()
  await page.getByRole('menuitemradio', { name: 'Fotos del vehículo' }).click()
  for (const foto of ['Foto 1', 'Foto 2']) {
    await panel(page).getByRole('checkbox', { name: foto }).click()
    await expect(panel(page).getByRole('checkbox', { name: foto })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  }
  await expect(panel(page).getByText('Preparando las fotos…')).toHaveCount(0)
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(180_000)
  const proyecto = info.project.name
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  // La dueña primero: una persona invitada pide que la empresa ya tenga dueña.
  duena = correoDePrueba(`duena-compartir-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Clara Compartir' })
  asesora = await crearAsesoraDeLaSemilla(`compartir-${proyecto}`)
  lead = await crearLead({
    nombre: `compartir ${proyecto}`,
    telefono: telefonoAlAzar(),
    deQuien: asesora.email,
  })
  subasta = sql("select id from public.origenes where clave = 'subasta_usa'")
  titulo = `Compartir Hilux ${proyecto}`
  await cargarVehiculos(subasta, [
    { titulo, anio: 2020, atributos: { tipo_vehiculo: 'autos', ubicacion_estado: 'TX' } },
  ])
  vehiculo = (await vehiculoPorTitulo(titulo))?.id ?? ''
  expect(vehiculo, 'el vehículo de la subasta').not.toBe('')
  // La subasta cierra en tres días: el texto la dice.
  cierre = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().replace(/\.\d+Z$/, '.000Z')
  sql(`update public.vehiculos set lote = ${literal(LOTE)}, url_origen = ${literal(ENLACE)}, kilometraje = 45000,
    subasta_en = ${literal(cierre)}::timestamptz - interval '1 hour', subasta_fin_en = ${literal(cierre)}::timestamptz
    where id = ${literal(vehiculo)}::uuid`)
  await sembrarFotos(vehiculo, 2)
  planilla = await cargarUnVehiculoEnLaPlanilla(`Compartir Corolla ${proyecto}`)
})

test.afterAll(async () => {
  if (vehiculo !== '') {
    await borrarFotosDe([vehiculo])
    sql(`delete from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid`)
    sql(`delete from public.vehiculos where id = ${literal(vehiculo)}::uuid`)
  }
  borrarVehiculosYSusCotizaciones([planilla.vehiculo])
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('E2E desde el detalle: abre en la imagen de la tarjeta, marca dos fotos, el texto base con la hora del patio; copiar el texto y bajar el PDF', async ({
  page,
  context,
  isMobile,
}, info) => {
  info.setTimeout(120_000)
  // En el celular, el menú del sistema: se espía lo que recibe.
  await page.addInitScript(() => {
    const llamadas: { texto?: string; archivos: number }[] = []
    Object.assign(window, { __compartidos: llamadas })
    navigator.canShare = (datos) => (datos?.files?.length ?? 0) > 0
    navigator.share = (datos) => {
      llamadas.push({ texto: datos?.text, archivos: datos?.files?.length ?? 0 })
      return Promise.resolve()
    }
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await cotizarEnLaSubasta(page, asesora.email, urlDeLaSubasta(subasta, lead, vehiculo))
  guardada = await guardarLaHojaAbierta(page)
  const numero = numeroDe(guardada)
  await page.goto(`/cotizaciones/${guardada}`)
  await cabeceraDeLaGuardada(page).getByRole('button', { name: 'Compartir', exact: true }).click()
  await expect(page).toHaveURL(/[?&]panel=compartir/)
  await expect(panel(page).getByText(`Creado por ${asesora.nombre}`)).toBeVisible()

  // Sin plantilla de arte por defecto, la tarjeta de la cotización, armada en el navegador desde su ruta.
  await expect(vista(page, 'Ver la imagen')).toHaveAttribute('aria-pressed', 'true')
  await expect(
    panel(page).getByRole('button', { name: 'Imagen: Tarjeta de la cotización' }),
  ).toBeVisible()
  await expect(panel(page).locator('img[data-compartir-imagen]')).toHaveAttribute('src', /^blob:/, {
    timeout: 30_000,
  })
  const area = panel(page).locator('[data-area-de-compartir]')
  const caja = await area.boundingBox()
  await capturar(page, info, 'imagen-cotizacion')

  await marcarDosFotos(page)
  await capturar(page, info, 'imagen-fotos')

  // «Ver el texto»: el texto base del origen de subasta con los datos de esta cotización y la hora del patio.
  await vista(page, 'Ver el texto').click()
  await expect(vista(page, 'Ver el texto')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).not.toHaveURL(/[?&]compartir=/)
  const valor = texto(page)
  await expect(valor).toHaveValue(new RegExp(`^${titulo}\\n`))
  await expect(valor).toHaveValue(new RegExp(`\\nLote: ${LOTE}\\n`))
  const zona = { zona: 'America/Chicago' }
  await expect(valor).toHaveValue(
    new RegExp(
      `\\nHora del patio: ${formatearDiaLargo(cierre, zona)} a las ${formatearHora(cierre, zona)} \\(hora del patio\\)\\n`,
    ),
  )
  await expect(valor).toHaveValue(/\nTotal: [^\n]*\d[^\n]*\n/)
  // El área no cambia de tamaño al cambiar de vista.
  expect(await area.boundingBox()).toEqual(caja)
  await capturar(page, info, 'texto-base')
  const elTexto = await valor.inputValue()

  if (isMobile) {
    // Con las dos fotos marcadas, «Compartir con…» manda los dos archivos y el texto.
    await vista(page, 'Ver la imagen').click()
    await panel(page).getByRole('button', { name: 'Compartir', exact: true }).click()
    await page.getByRole('menuitem', { name: /^Compartir con…/ }).click()
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __compartidos: { texto?: string; archivos: number }[] })
              .__compartidos,
        ),
      )
      .toEqual([{ texto: elTexto, archivos: 2 }])
  } else {
    await panel(page).getByRole('button', { name: 'Copiar texto' }).click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(elTexto)
  }

  // «Ver el PDF»: sin plantilla de PDF, el PDF de la cotización.
  await vista(page, 'Ver el PDF').click()
  await expect(panel(page).getByRole('button', { name: 'PDF: PDF de la cotización' })).toBeVisible()
  expect(await area.boundingBox()).toEqual(caja)
  const descarga = page.waitForEvent('download')
  await panel(page).getByRole('button', { name: 'Descargar PDF' }).click()
  expect((await descarga).suggestedFilename()).toBe(`cotizacion-${numero}.pdf`)
})

test('E2E sin hueco arriba: nada vacío antes de la barra y, con un aviso, el área de la imagen no se mueve', async ({
  page,
}, info) => {
  info.setTimeout(120_000)
  expect(guardada, 'la cotización del caso anterior').not.toBe('')
  sql(`update public.vehiculos set estado_subasta = 'abierta', subasta_en = ${literal(cierre)}::timestamptz - interval '1 hour',
    subasta_fin_en = ${literal(cierre)}::timestamptz where id = ${literal(vehiculo)}::uuid`)
  await entrar(page, asesora.email, { fresco: true })
  await page.goto(`/cotizaciones/${guardada}`)
  await cabeceraDeLaGuardada(page).getByRole('button', { name: 'Compartir', exact: true }).click()
  await expect(panel(page).getByText(`Creado por ${asesora.nombre}`)).toBeVisible()
  const area = panel(page).locator('[data-area-de-compartir]')
  await expect(area).toBeVisible()
  // Nada vacío con alto antes de la barra (el primer contenido): ni un hueco reservado para un aviso que no hay.
  const vacios = await panel(page)
    .getByRole('group', { name: 'Vista' })
    .evaluate((interruptor) => {
      // El grupo «Vista» está dentro de la barra, y la barra es hija del contenedor del panel.
      let barra: Element = interruptor
      while (barra.parentElement !== null && barra.parentElement.children.length < 3)
        barra = barra.parentElement
      const hermanos = Array.from(barra.parentElement?.children ?? [])
      return hermanos
        .slice(0, hermanos.indexOf(barra))
        .filter((el) => el.getBoundingClientRect().height > 0 && el.textContent.trim() === '')
        .length
    })
  expect(vacios).toBe(0)
  const barraCaja = await panel(page).getByRole('group', { name: 'Vista' }).boundingBox()
  const titulo = await panel(page)
    .getByRole('heading', { name: 'Compartir cotización' })
    .boundingBox()
  expect((barraCaja?.y ?? 0) - ((titulo?.y ?? 0) + (titulo?.height ?? 0))).toBeLessThan(48)
  const antes = await area.boundingBox()
  // La subasta cierra: el aviso aparece al abrir de nuevo y el área queda donde estaba.
  sql(`update public.vehiculos set estado_subasta = 'terminada', subasta_en = now() - interval '2 days 1 hour', subasta_fin_en = now() - interval '2 days'
    where id = ${literal(vehiculo)}::uuid`)
  await page.reload()
  await expect(panel(page).getByText(`Creado por ${asesora.nombre}`)).toBeVisible()
  await expect(panel(page).locator('[data-aviso-de-compartir]')).toContainText(
    'La subasta de este vehículo cerró el',
  )
  expect(await panel(page).locator('[data-area-de-compartir]').boundingBox()).toEqual(antes)
})

test('E2E desde la tarjeta de la lista se abre con su id; un id ajeno dice que no hay acceso', async ({
  page,
}) => {
  const numero = numeroDe(guardada)
  await entrar(page, asesora.email, { fresco: true })
  // La lista nace en tarjetas: tocar la imagen comparte (el «⋯» lo trae primero: `cotizaciones-tarjetas-y-grupos.spec.ts`).
  await page.goto(`/cotizaciones?q=${numero}`)
  await page
    .getByRole('button', { name: `Compartir cotización #${numero}`, exact: true })
    .filter({ visible: true })
    .click()
  await expect(page).toHaveURL(
    new RegExp(`[?&]panel=compartir&para=${guardada}|[?&]para=${guardada}.*panel=compartir`),
  )
  await expect(panel(page).getByText(`Creado por ${asesora.nombre}`)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()

  // Un enlace de antes con `?compartir=texto` no elige nada: abre en la imagen.
  await page.goto(`/cotizaciones/${guardada}?panel=compartir&compartir=texto`)
  await expect(panel(page).getByText(`Creado por ${asesora.nombre}`)).toBeVisible()
  await expect(vista(page, 'Ver la imagen')).toHaveAttribute('aria-pressed', 'true')

  await page.goto(`/cotizaciones?panel=compartir&para=${OTRA}`)
  await expect(panel(page).getByText('No tienes acceso a esta cotización.')).toBeVisible()
})

test('E2E con el Modo Live se comparte: se ve sin moneda y lo copiado va completo', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await abrirLaHoja(page, asesora.email, `/cotizaciones/${guardada}`)
  await encenderElLive(page)
  await apartarLaVentanaDelLive(page)
  await cabeceraDeLaGuardada(page).getByRole('button', { name: 'Compartir', exact: true }).click()
  await expect(panel(page).getByText(`Creado por ${asesora.nombre}`)).toBeVisible()
  await expect(panel(page).getByText('Con el Modo Live no se comparte.')).toHaveCount(0)
  // Sin el «+» de cotizar encima.
  await expect(
    panel(page).getByRole('button', { name: 'Crear nueva cotización encima de esta', exact: true }),
  ).toHaveCount(0)

  // La imagen a la vista es la variante sin moneda.
  const imagen = panel(page).locator('img[data-compartir-imagen]')
  await expect(imagen).toHaveAttribute('data-imagen-moneda', 'sin', { timeout: 30_000 })
  await expect(imagen).toHaveAttribute('src', /^blob:/, { timeout: 30_000 })
  await expect(imagen).toBeVisible()
  await capturar(page, info, 'imagen-en-modo-live')

  // El texto a la vista, con los números y sin moneda; el que se copia, con su moneda.
  await vista(page, 'Ver el texto').click()
  const valor = texto(page)
  await expect(valor).toHaveValue(/\nTotal: [\d.,]+\n/)
  await expect(valor).not.toHaveValue(/\$|US\$|USD|Bs/)
  await expect(valor).toHaveAttribute('readonly', '')
  await panel(page).getByRole('button', { name: 'Copiar texto' }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toMatch(/\nTotal: (US\$|USD|\$|Bs)\s?[\d.,]+\n/)
})

test('E2E lo que un nivel esconde no viaja: ni Ana ni la dueña (que ve «costos») reciben una etiqueta de un nivel', async ({
  page,
}) => {
  // Una cotización de la planilla: su hoja sembrada tiene secciones de «costos».
  const oculto = ocultoDeUnaFormulaSembrada('planilla_usa', 'costos')
  expect(oculto.etiquetas.length, 'la planilla tiene celdas de costos').toBeGreaterThan(0)
  await cotizarEnLaSubasta(
    page,
    asesora.email,
    urlDeLaSubasta(planilla.origen, lead, planilla.vehiculo),
  )
  const deLaPlanilla = await guardarLaHojaAbierta(page)
  for (const quien of [asesora.email, duena]) {
    await page.context().clearCookies()
    await entrar(page, quien, { fresco: true })
    const respuesta = await page.request.get(`/cotizaciones/${deLaPlanilla}/compartir`)
    expect(respuesta.status()).toBe(200)
    const cuerpo = await respuesta.text()
    for (const etiqueta of oculto.etiquetas) {
      expect(cuerpo.includes(etiqueta), `${quien}: ${etiqueta}`).toBe(false)
    }
  }
})
