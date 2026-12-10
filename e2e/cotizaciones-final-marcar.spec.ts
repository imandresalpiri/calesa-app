import { entrar } from './soporte/alta'
import {
  comprobantesDe,
  guardarSerie,
  limpiarSeriesDePrueba,
  ponerSerie,
  restaurarSerie,
  type SerieGuardada,
} from './soporte/cotizaciones-comprobantes'
import {
  estadoDeLaFinal,
  limpiarFinal,
  prepararFinal,
  sembrarParaMarcar,
  vincularAOtroLead,
  type TerrenoDeLaFinal,
} from './soporte/cotizaciones-final'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import { crearLead } from './soporte/leads'
import { telefonoAlAzar } from './soporte/leads-alta'
import { crearVehiculoEn } from './soporte/listado-de-cotizaciones'
import {
  abrirElMenu,
  abrirMarcarFinal,
  botonDelMenuDeLaGuardada,
  cerrarElMenu,
  elegirEnElMenu,
  lineaAlAbrir,
  lineaDelMenu,
} from './soporte/menu-de-la-guardada'
import { expect, test, type Page } from './soporte/prueba'
import { literal, sql } from './soporte/sql'

// «Marcar final» y «Quitar final…» en una cotización guardada (`docs/UX.md` › «Cotización guardada»): quien gestiona finales en su origen ve «Marcar final» a la
// vista en la cabecera de una preventa; abre un `<Confirmar>` en `?panel=marcar-final` que dice en frases qué pasará y, si le falta el lead o el vehículo, los
// elige ahí. La final se abre en sólo lectura con su franja; «Quitar final…» pide un motivo, dice lo que se deshace y deja todo como antes (las preventas vuelven
// de la papelera, el lead a prospecto y el comprobante queda anulado). Si la base lo rechaza, el diálogo lo dice y sigue abierto. El paso «Hoja» abre el estado
// de la cotización, con la misma «Marcar final…». El terreno lo arma `soporte/cotizaciones-final.ts`.
test.describe.configure({ mode: 'serial' })

const SERIE = 'E2E-FIN'

let t: TerrenoDeLaFinal
let serieDeAntes: SerieGuardada

test.beforeAll(async ({}, info) => {
  // Lo de una corrida que cayó a la mitad, antes que nada: un comprobante frena el borrado de las cotizaciones y personas de prueba.
  limpiarSeriesDePrueba([SERIE])
  t = await prepararFinal(info.project.name)
  serieDeAntes = guardarSerie()
  ponerSerie(SERIE)
})

test.afterAll(async () => {
  restaurarSerie(serieDeAntes, [SERIE])
  await limpiarFinal()
})

const dialogo = (page: Page) => page.getByRole('dialog')
const cabecera = (page: Page) => page.locator('[data-cabecera-de-la-guardada]')
const botonMarcar = (page: Page) => page.locator('[data-boton-marcar-final]')
const franja = (page: Page) => page.locator('[data-franja-de-la-final]')
const confirmarMarcar = (page: Page) =>
  dialogo(page).getByRole('button', { name: 'Marcar final', exact: true })

// Abre la guardada como esa persona y espera la cabecera (su «⋯» lo ve todo el que la abre).
async function abrir(page: Page, correo: string, id: string): Promise<void> {
  await page.context().clearCookies()
  await entrar(page, correo, { fresco: true })
  await page.goto(`/cotizaciones/${id}`)
  await expect(botonDelMenuDeLaGuardada(page)).toBeVisible()
}

async function marcar(page: Page): Promise<void> {
  await confirmarMarcar(page).click()
  await expect(page.getByText(/Marcaste la n\.º \d+ como final\./)).toBeVisible()
}

test('E1 la dueña la marca desde la cabecera: dice qué pasará y la final queda en sólo lectura con su franja', async ({
  page,
}) => {
  const { ids, vehiculoId } = await sembrarParaMarcar(t, 'E1', { cuantas: 2 })
  const [id = '', otra = ''] = ids
  await abrir(page, t.duena, id)
  await abrirMarcarFinal(page)
  await expect(page).toHaveURL(/panel=marcar-final/)
  await expect(dialogo(page)).toContainText('Marcar como final la cotización n.º')
  const pasara = dialogo(page).getByRole('list', { name: 'Lo que pasará' })
  await expect(pasara).toContainText('Queda como la final y la aprobada de')
  await expect(pasara).toContainText('va a la papelera (vuelve si quitas la final)')
  await expect(pasara).toContainText('El vehículo queda vinculado a')
  await expect(pasara).toContainText('pasa a ser cliente')
  await marcar(page)
  await expect(cabecera(page).getByText('Final', { exact: true })).toBeVisible()
  await expect(page).not.toHaveURL(/panel=/)
  await expect(franja(page)).toContainText('Es la final. Para editarla, quítale la final.')
  await expect(botonMarcar(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toHaveCount(0)
  await expect(cabecera(page).getByText('Aprobada', { exact: true })).toBeVisible()
  await expect(cabecera(page).getByRole('button', { name: 'Aprobar' })).toHaveCount(0)
  await expect(cabecera(page).getByText(/Sólo lectura/)).toHaveCount(0)
  await abrirElMenu(page)
  await expect(lineaDelMenu(page, 'Revisiones')).toBeVisible()
  await expect(lineaDelMenu(page, 'Marcar final…')).toHaveCount(0)
  await cerrarElMenu(page)
  const estado = estadoDeLaFinal({ id, otra, vehiculoId: vehiculoId ?? '' })
  expect(estado.clase).toBe('final')
  expect(estado.otraEnPapelera).toBe(true)
  expect(estado.leadClase).toBe('cliente')
  expect(estado.vehiculoLead).not.toBe('')
  expect(estado.aprobadaId).toBe(id)
})

test('E2 Ana, sin gestionar finales, no ve «Marcar final»', async ({ page }) => {
  const { ids } = await sembrarParaMarcar(t, 'E2', { creadoPor: t.ana })
  await abrir(page, t.ana, ids[0] ?? '')
  await expect(await lineaAlAbrir(page, 'Enviar a la papelera')).toBeVisible()
  await expect(lineaDelMenu(page, 'Marcar final…')).toHaveCount(0)
  await expect(botonMarcar(page)).toHaveCount(0)
})

test('E3 el vehículo de otro lead: el diálogo lo dice, sigue abierto y no cambia nada', async ({
  page,
}) => {
  const { ids, vehiculoId } = await sembrarParaMarcar(t, 'E3')
  const id = ids[0] ?? ''
  const otro = await vincularAOtroLead(t, vehiculoId ?? '')
  await abrir(page, t.duena, id)
  await abrirMarcarFinal(page)
  await confirmarMarcar(page).click()
  await expect(dialogo(page)).toContainText(
    'Este vehículo está vinculado a otro lead. Desvincúlalo antes de marcar la final.',
  )
  await expect(dialogo(page)).toBeVisible()
  const estado = estadoDeLaFinal({ id, vehiculoId: vehiculoId ?? '' })
  expect(estado.clase).toBe('preventa')
  expect(estado.vehiculoLead).toBe(otro)
  await dialogo(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(dialogo(page)).toBeHidden()
  await expect(page).not.toHaveURL(/panel=/)
})

test('E4 sin lead ni vehículo: se eligen en el mismo diálogo y se marca', async ({ page }) => {
  const nombre = `E4 elegido ${t.proyecto}`
  const vehiculoId = crearVehiculoEn(t.origen.id, nombre)
  const leadId = await crearLead({ nombre, telefono: telefonoAlAzar(), deQuien: t.duena })
  sembrarCotizaciones({ origenId: t.origen.id, creadoPor: idDePersona(t.duena), cuantas: 1 })
  const id = sql(
    `select id from public.cotizaciones where origen_id = ${literal(t.origen.id)}::uuid and lead_id is null and vehiculo_id is null order by numero desc limit 1`,
  )
  await abrir(page, t.duena, id)
  await abrirMarcarFinal(page)
  await expect(confirmarMarcar(page)).toBeDisabled()
  await dialogo(page).getByRole('searchbox', { name: 'Vehículo para la final' }).fill(nombre)
  await dialogo(page)
    .getByRole('list', { name: 'Vehículos' })
    .getByRole('button', { name: new RegExp(nombre) })
    .click()
  await expect(confirmarMarcar(page)).toBeDisabled()
  await dialogo(page).getByRole('searchbox', { name: 'Cliente para la final' }).fill(nombre)
  await dialogo(page)
    .getByRole('list', { name: 'Leads de tu cartera' })
    .getByRole('button', { name: new RegExp(nombre) })
    .click()
  await expect(dialogo(page)).toContainText(`El vehículo queda vinculado a E2E ${nombre}.`)
  await marcar(page)
  await expect(franja(page)).toBeVisible()
  expect(
    sql(
      `select clase::text, lead_id, vehiculo_id from public.cotizaciones where id = ${literal(id)}::uuid`,
    ),
  ).toBe(`final|${leadId}|${vehiculoId}`)
})

test('E5 recargar con la URL abre el diálogo y «atrás» lo cierra sin marcar', async ({ page }) => {
  const { ids, vehiculoId } = await sembrarParaMarcar(t, 'E5')
  const id = ids[0] ?? ''
  await abrir(page, t.duena, id)
  await abrirMarcarFinal(page)
  await page.reload()
  await expect(dialogo(page)).toContainText('Marcar como final la cotización n.º')
  await page.goBack()
  await expect(dialogo(page)).toBeHidden()
  await expect(page).not.toHaveURL(/panel=/)
  expect(estadoDeLaFinal({ id, vehiculoId: vehiculoId ?? '' }).clase).toBe('preventa')
})

test('E6 «Hoja · Preventa» de la guardada ofrece «Marcar final…»; marcada, «Hoja · Final» dice quién la marcó', async ({
  page,
}) => {
  const { ids } = await sembrarParaMarcar(t, 'E6')
  await abrir(page, t.duena, ids[0] ?? '')
  const estado = page.getByRole('dialog', { name: 'Estado de la cotización' })
  await page.getByRole('button', { name: 'Hoja · Preventa' }).click()
  await expect(estado.locator('[data-cumplido="si"]')).toHaveCount(3)
  await estado.getByRole('button', { name: 'Marcar final…' }).click()
  await expect(page).toHaveURL(/panel=marcar-final/)
  await expect(dialogo(page)).toContainText('Marcar como final la cotización n.º')
  await marcar(page)
  await page.getByRole('button', { name: 'Hoja · Final' }).click()
  await expect(estado.getByText('Es final.')).toBeVisible()
  await expect(estado.getByText(/ la marcó final el /)).toBeVisible()
  await expect(estado.getByText('El vehículo queda con su lead.')).toBeVisible()
})

test('E7 «Quitar final…» pide el motivo, dice lo que se deshace y deja todo como antes', async ({
  page,
}) => {
  const { ids, vehiculoId } = await sembrarParaMarcar(t, 'E7', { cuantas: 2 })
  const [id = '', otra = ''] = ids
  await abrir(page, t.duena, id)
  await abrirMarcarFinal(page)
  await marcar(page)
  await elegirEnElMenu(page, 'Emitir comprobante…')
  await dialogo(page).getByRole('button', { name: 'Emitir comprobante' }).click()
  await expect(page.getByText(`Emitiste el comprobante ${SERIE}-1.`)).toBeVisible()

  await franja(page).getByRole('button', { name: 'Quitar final…' }).click()
  await expect(page).toHaveURL(/panel=quitar-final/)
  await expect(dialogo(page)).toContainText('Quitar la final a la cotización n.º')
  const deshace = dialogo(page).getByRole('list', { name: 'Lo que se deshace' })
  await expect(deshace).toContainText('Vuelve 1 preventa de la papelera.')
  await expect(deshace).toContainText('vuelve a prospecto')
  await expect(deshace).toContainText(`Se anula el comprobante ${SERIE}-1.`)
  const quitar = dialogo(page).getByRole('button', { name: 'Quitar final', exact: true })
  await expect(quitar).toBeDisabled()
  await dialogo(page).getByLabel('Motivo').fill('El cliente cambió de idea')
  await quitar.click()
  await expect(page.getByText(/Le quitaste la final a la n\.º \d+\./)).toBeVisible()
  await expect(franja(page)).toHaveCount(0)
  await expect(botonMarcar(page)).toBeVisible()
  // Sin otra aprobada de antes, sigue siendo la aprobada de su vehículo (la regla de la base): la cabecera lo dice sin recargar.
  await expect(cabecera(page).getByText('Aprobada', { exact: true })).toBeVisible()
  await expect(page).not.toHaveURL(/panel=/)
  const estado = estadoDeLaFinal({ id, otra, vehiculoId: vehiculoId ?? '' })
  expect(estado.clase).toBe('preventa')
  expect(estado.otraEnPapelera).toBe(false)
  expect(estado.leadClase).toBe('prospecto')
  expect(estado.aprobadaId).toBe(id)
  expect(comprobantesDe(id)[0]).toMatch(new RegExp(`^${SERIE}-1\\|true\\|`))
})
