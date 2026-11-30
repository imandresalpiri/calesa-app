import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  COPART,
  ENLACE_DE_COPART,
  ficha,
  fijarApibara,
  leerApibara,
  restaurarApibara,
  simularApibara,
  type EstadoDeApibara,
} from './soporte/apibara'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { guardarLaHojaAbierta } from './soporte/cotizar-pdf'
import { cotizarEnLaSubasta, urlDeLaSubasta } from './soporte/cotizar-vista-previa'
import { descartarAviso } from './soporte/inventario'
import { borrarLeadsDePrueba, crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { cargarVehiculos, vehiculoPorTitulo } from './soporte/vehiculos'

// «Compartir la cotización» abre en la vista por defecto (`docs/GLOSARIO.md` › «Vista por defecto de compartir»): la de la persona o, sin elegir, la de
// la empresa; la tuerca la guarda. «Actualizar datos del vehículo» es un ícono junto al botón único: con su última actualización en el nombre, pide el
// toque en un popover, se apaga mientras consulta y avisa. La subasta de la semilla con apibara encendida (la función se intercepta).
test.describe.configure({ mode: 'serial' })

let duena = ''
let lead = ''
let subasta = ''
let vehiculo = ''
let guardada = ''
let vistaAntes = ''
let apibaraAntes: EstadoDeApibara | null = null

const panel = (page: Page) => page.getByRole('dialog', { name: 'Compartir cotización' })
const vista = (page: Page, nombre: string) =>
  panel(page).getByRole('group', { name: 'Vista' }).getByRole('button', { name: nombre })
const preferencia = () =>
  sql(
    `select coalesce((select pu.valor::text from public.preferencias_usuario pu join public.perfiles p on p.id = pu.usuario_id
      where p.email = ${literal(duena)} and pu.clave = 'compartir.vista'), 'ninguna')`,
  )

async function abrirCompartir(page: Page) {
  await page.goto(`/cotizaciones/${guardada}?panel=compartir`)
  await expect(panel(page).getByText('Creado por Clara Vista')).toBeVisible()
}

async function elegirEnLaTuerca(page: Page, opcion: string) {
  await panel(page).getByRole('button', { name: 'Vista al abrir' }).click()
  await page.getByRole('menuitemradio', { name: opcion }).click()
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(120_000)
  const proyecto = info.project.name
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-compartir-vista-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Clara Vista' })
  lead = await crearLead({
    nombre: `compartir vista ${proyecto}`,
    telefono: telefonoAlAzar(),
    deQuien: duena,
  })
  subasta = sql("select id from public.origenes where clave = 'subasta_usa'")
  const titulo = `Compartir vista Ranger ${proyecto}`
  await cargarVehiculos(subasta, [
    { titulo, anio: 2021, atributos: { tipo_vehiculo: 'autos', ubicacion_estado: 'TX' } },
  ])
  vehiculo = (await vehiculoPorTitulo(titulo))?.id ?? ''
  expect(vehiculo, 'el vehículo de la subasta').not.toBe('')
  sql(`update public.vehiculos set lote = '58540656', url_origen = ${literal(ENLACE_DE_COPART)},
    apibara_sync_en = now() - interval '2 hours' where id = ${literal(vehiculo)}::uuid`)
  vistaAntes = sql('select compartir_vista from public.ajustes_empresa')
  apibaraAntes = await leerApibara()
  await fijarApibara(true)
})

test.afterAll(async () => {
  if (vistaAntes !== '') {
    sql(`update public.ajustes_empresa set compartir_vista = ${literal(vistaAntes)}`)
  }
  if (apibaraAntes !== null) {
    await restaurarApibara(apibaraAntes)
  }
  if (vehiculo !== '') {
    sql(`delete from public.cotizaciones where vehiculo_id = ${literal(vehiculo)}::uuid`)
    sql(`delete from public.vehiculos where id = ${literal(vehiculo)}::uuid`)
  }
  await borrarLeadsDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('E2E la vista por defecto: la empresa en Texto abre en el texto; la tuerca guarda el PDF y «Lo de la empresa» vuelve al texto', async ({
  page,
}, info) => {
  info.setTimeout(120_000)
  await cotizarEnLaSubasta(page, duena, urlDeLaSubasta(subasta, lead, vehiculo))
  guardada = await guardarLaHojaAbierta(page)
  sql("update public.ajustes_empresa set compartir_vista = 'texto'")

  await abrirCompartir(page)
  await expect(vista(page, 'Ver el texto')).toHaveAttribute('aria-pressed', 'true')
  await expect(panel(page).locator('#compartir-cotizacion-texto')).toBeVisible()
  await capturar(page, info, 'compartir-abre-en-el-texto')

  // La tuerca: elegir el PDF cambia la vista activa y lo guarda; al volver a abrir, el PDF.
  await panel(page).getByRole('button', { name: 'Vista al abrir' }).click()
  await capturar(page, info, 'compartir-la-tuerca')
  await page.getByRole('menuitemradio', { name: 'PDF' }).click()
  await expect(vista(page, 'Ver el PDF')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(preferencia).toBe('"pdf"')
  await abrirCompartir(page)
  await expect(vista(page, 'Ver el PDF')).toHaveAttribute('aria-pressed', 'true')

  // «Lo de la empresa» dice cuál es, borra la de la persona y vuelve a la de la empresa.
  await elegirEnLaTuerca(page, 'Lo de la empresa (Texto)')
  await expect(vista(page, 'Ver el texto')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(preferencia).toBe('ninguna')
  await abrirCompartir(page)
  await expect(vista(page, 'Ver el texto')).toHaveAttribute('aria-pressed', 'true')
})

test('E2E actualizar datos del vehículo: el ícono junto a Compartir con su última, confirma en un popover, se apaga mientras consulta y avisa', async ({
  page,
}, info) => {
  info.setTimeout(120_000)
  expect(guardada, 'la cotización del caso anterior').not.toBe('')
  sql("update public.ajustes_empresa set compartir_vista = 'imagen'")
  const pedidos = await simularApibara(page, () =>
    ficha({ ...COPART, title: '2021 FORD RANGER ACTUALIZADA' }, ENLACE_DE_COPART),
  )
  // La consulta espera a que se vea el ícono apagado.
  let soltar = () => {}
  const suelta = new Promise<void>((listo) => {
    soltar = listo
  })
  await page.route('**/functions/v1/apibara', async (ruta) => {
    if (ruta.request().method() !== 'OPTIONS') await suelta
    await ruta.fallback()
  })
  await entrar(page, duena, { fresco: true })
  await abrirCompartir(page)

  const icono = panel(page).getByRole('button', {
    name: 'Actualizar datos del vehículo · Última: hace 2 horas',
  })
  await expect(icono).toBeVisible()
  // Listo: el apagado del mismo nombre es el de mientras llega su código, y se cambia por este al llegar (medirlo en el cambio da una caja nula).
  await expect(icono).toBeEnabled()
  await expect(
    panel(page)
      .locator('[data-aviso-de-compartir]')
      .getByRole('button', { name: /Actualizar/ }),
  ).toHaveCount(0)
  // A la izquierda del botón único y del mismo alto.
  const boton = panel(page).locator('#compartir-cotizacion-boton')
  const [caja, cajaDelBoton] = [await icono.boundingBox(), await boton.boundingBox()]
  expect(caja?.height).toBe(cajaDelBoton?.height)
  expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(cajaDelBoton?.x ?? 0)

  await icono.click()
  await expect(page.getByText('Consultar a apibara gasta cuota. ¿Actualizar ahora?')).toBeVisible()
  await capturar(page, info, 'compartir-actualizar-popover')
  expect(pedidos).toEqual([])
  await page.getByRole('button', { name: 'Sí, actualizar' }).click()
  await expect(icono).toBeDisabled()
  soltar()
  await expect(page.getByText('Datos del vehículo actualizados.')).toBeVisible()
  expect(pedidos.filter((pedido) => pedido.accion === 'ficha')).toEqual([
    { accion: 'ficha', origen: subasta, entrada: ENLACE_DE_COPART },
  ])
  // Lo releído: la última pasa a ahora y el ícono vuelve a estar listo.
  await expect(
    panel(page).getByRole('button', { name: /^Actualizar datos del vehículo · Última: / }),
  ).toBeEnabled()
  await expect(icono).toHaveCount(0)
  await descartarAviso(page, 'Datos del vehículo actualizados.')
})
