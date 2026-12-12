import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  borrarCabeceraDelProyecto,
  LLEGADA_DICHA,
  ponerVencimientoAp,
  sembrarCabeceraDelProyecto,
  VIN_DE_LA_CABECERA,
  type TerrenoDeLaCabecera,
} from './soporte/cabecera-del-proyecto'
import { cerrarElProyecto } from './soporte/cliente-por-trabajo'
import { expect, test, type Page } from './soporte/prueba'
import { capturar } from './soporte/recorrido'
import { accionDelProyecto } from './soporte/repuestos-tarjetas'

// La cabecera de `/repuestos/<id>` (docs/UX.md › «Repuestos: proyecto (estados propios)» › «Cabecera»): de quién es el proyecto (el cliente, con su teléfono, y todo el bloque
// lleva a su ficha), de qué vehículo (su VIN, cuándo llega y hasta cuándo vale el AP), «Vencimiento AP…» en el «⋯» y un esqueleto del mismo tamaño. Lo que cada quien ve del
// teléfono lo prueba la base (`ficha-por-trabajo.sql`); aquí, que la cabecera lo dice como esa ficha y no más.
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let duena = ''
let t: TerrenoDeLaCabecera

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  await borrarCabeceraDelProyecto(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-cabecera-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dalia Cabecera' })
  t = await sembrarCabeceraDelProyecto(proyecto, duena)
})

test.afterAll(async () => {
  await borrarCabeceraDelProyecto(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const cabecera = (page: Page) => page.locator('[data-cabecera-del-proyecto]')
const bloqueDelCliente = (page: Page) => cabecera(page).locator('a[data-cliente-del-proyecto]')
const telefono = (page: Page) => cabecera(page).locator('[data-telefono-del-cliente]')
const apDelProyecto = (page: Page) => cabecera(page).locator('[data-ap-del-proyecto]')

// El teléfono como lo escribe la ficha del lead: el número entero (con el código de país, con o sin el espacio que lo separa).
const sinSeparar = (texto: string | null) => (texto ?? '').replace(/\D/g, '')

// Quien mira es `correo` (sin sesión previa): las pruebas cambian de persona sin arrastrar la cookie de la anterior.
async function como(page: Page, correo: string, ruta: string): Promise<void> {
  await page.context().clearCookies()
  await entrar(page, correo, { fresco: true })
  await page.goto(ruta)
  await expect(cabecera(page)).toBeVisible()
}

test('E2E el bloque del cliente lleva a su ficha y dice su teléfono completo', async ({
  page,
}, info) => {
  const principal = t.unidad.telefonos[0]?.numero ?? '-'
  await como(page, duena, `/repuestos/${t.proyectoConVehiculo}`)
  const bloque = bloqueDelCliente(page)
  await expect(bloque).toHaveAttribute('href', `/leads/${t.leadId}`)
  await expect(bloque).toContainText(t.unidad.cliente)
  await expect.poll(async () => sinSeparar(await telefono(page).textContent())).toBe(principal)
  await expect(bloque).not.toContainText('Fuera de tu cartera')
  await capturar(page, info, 'cabecera-con-cliente-y-vehiculo')
  await bloque.click()
  await expect(page).toHaveURL(new RegExp(`/leads/${t.leadId}$`))
})

test('E2E fuera de la cartera el teléfono llega enmascarado, por trabajo completo y sin acceso no hay ni enlace ni número', async ({
  page,
}, info) => {
  const principal = t.unidad.telefonos[0]?.numero ?? '-'
  const ruta = `/repuestos/${t.proyectoId}`

  // Sólo `leads.ver`: ve el lead fuera de su cartera, con el teléfono como lo da su ficha.
  await como(page, t.veLeads, ruta)
  await expect(bloqueDelCliente(page)).toHaveAttribute('href', `/leads/${t.leadId}`)
  await expect(bloqueDelCliente(page)).toContainText('Fuera de tu cartera')
  await expect(telefono(page)).toContainText('•')
  await expect(page.locator('body')).not.toContainText(principal)
  await capturar(page, info, 'cabecera-telefono-enmascarado')

  // Con `repuestos.cliente.ver` y el proyecto abierto, el teléfono completo.
  await como(page, t.repuestos, ruta)
  await expect(bloqueDelCliente(page)).toHaveAttribute('href', `/leads/${t.leadId}`)
  await expect.poll(async () => sinSeparar(await telefono(page).textContent())).toBe(principal)

  // Sin la clave: ni nombre, ni enlace, ni teléfono.
  await como(page, t.repuestosSinLaClave, ruta)
  await expect(cabecera(page).getByText('Cliente que no puedes ver')).toBeVisible()
  await expect(cabecera(page).locator('a')).toHaveCount(0)
  await expect(telefono(page)).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(t.unidad.cliente)
  await expect(page.locator('body')).not.toContainText(principal)
  await capturar(page, info, 'cabecera-cliente-que-no-puedes-ver')
})

test('E2E el vehículo dice su VIN, cuándo llegó y el AP; el externo, que no tiene vehículo', async ({
  page,
}, info) => {
  ponerVencimientoAp(t.proyectoConVehiculo, null)
  await como(page, duena, `/repuestos/${t.proyectoConVehiculo}`)
  const vehiculo = cabecera(page).locator('a[data-vehiculo-del-proyecto]')
  await expect(vehiculo).toHaveAttribute('href', `/vehiculos/${t.vehiculoId}`)
  await expect(vehiculo).toContainText(t.tituloDelVehiculo)
  await expect(vehiculo).toContainText(`VIN ${VIN_DE_LA_CABECERA}`)
  await expect(vehiculo.locator('[data-llegada-del-vehiculo]')).toHaveText(LLEGADA_DICHA)
  await expect(apDelProyecto(page)).toHaveText('Sin vencimiento AP')

  await page.goto(`/repuestos/${t.proyectoId}`)
  const externo = cabecera(page).locator('[data-proyecto-externo]')
  await expect(externo).toContainText('Proyecto externo · sin vehículo')
  await expect(externo).toContainText(`VIN ${VIN_DE_LA_CABECERA}`)
  await expect(cabecera(page).locator('a[data-vehiculo-del-proyecto]')).toHaveCount(0)
  await capturar(page, info, 'cabecera-proyecto-externo')
})

test('E2E «Vencimiento AP…» guarda el día, lo avisa en ámbar a 20 días, lo quita y se pone rojo al vencer', async ({
  page,
}, info) => {
  const dentroDeVeinteDias = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10)
  await como(page, duena, `/repuestos/${t.proyectoConVehiculo}`)
  await accionDelProyecto(page, 'Vencimiento AP…')
  const modal = page.getByRole('dialog', { name: 'Vencimiento AP' })
  await expect(modal).toBeVisible()
  await expect(modal.getByRole('button', { name: 'Quitar fecha' })).toHaveCount(0)
  await modal.getByLabel('Vence el').fill(dentroDeVeinteDias)
  await modal.getByRole('button', { name: 'Poner fecha' }).click()
  await expect(modal).toBeHidden()
  await expect(apDelProyecto(page)).toHaveAttribute('data-tono', 'por_vencer')
  await expect(apDelProyecto(page)).toHaveText(/^AP vence en \d+ días$/)
  await capturar(page, info, 'cabecera-ap-por-vencer')

  await accionDelProyecto(page, 'Vencimiento AP…')
  await expect(modal.getByLabel('Vence el')).toHaveValue(dentroDeVeinteDias)
  await modal.getByRole('button', { name: 'Quitar fecha' }).click()
  await expect(modal).toBeHidden()
  await expect(apDelProyecto(page)).toHaveText('Sin vencimiento AP')
  await expect(apDelProyecto(page)).toHaveAttribute('data-tono', 'sin_fecha')

  ponerVencimientoAp(t.proyectoConVehiculo, '2026-01-16')
  await page.reload()
  await expect(apDelProyecto(page)).toHaveAttribute('data-tono', 'vencido')
  await expect(apDelProyecto(page)).toContainText('AP vencido')
  await capturar(page, info, 'cabecera-ap-vencido')
})

test('E2E sin editar o con el proyecto cerrado, «Vencimiento AP…» no se ofrece', async ({
  page,
}) => {
  await como(page, t.repuestos, `/repuestos/${t.proyectoId}`)
  await expect(page.getByRole('button', { name: /^Más acciones de Proyecto #\d+$/ })).toHaveCount(0)

  cerrarElProyecto(t.proyectoConVehiculo)
  await como(page, duena, `/repuestos/${t.proyectoConVehiculo}`)
  await page.getByRole('button', { name: /^Más acciones de Proyecto #\d+$/ }).click()
  await expect(page.getByRole('menuitem', { name: 'Reabrir proyecto' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Vencimiento AP…' })).toHaveCount(0)
  await expect(bloqueDelCliente(page)).toHaveAttribute('href', `/leads/${t.leadId}`)
})

// Se entra desde otra pantalla con la respuesta retenida: queda a la vista el esqueleto, y se mide contra la cabecera con datos que lo reemplaza.
test('E2E el esqueleto de la cabecera mide lo mismo que la cabecera con datos', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/vehiculos/${t.vehiculoId}`)
  const enlace = page.getByRole('link', { name: /^Repuestos · Proyecto #\d+$/ })
  await expect(enlace).toBeVisible()
  await page.waitForLoadState('networkidle')
  let soltar = () => {}
  const retenida = new Promise<void>((resolver) => {
    soltar = resolver
  })
  await page.route(`**/repuestos/${t.proyectoConVehiculo}?**`, async (ruta) => {
    const cabeceras = ruta.request().headers()
    const esPrecarga = cabeceras['next-router-prefetch'] !== undefined
    if (cabeceras['rsc'] === '1' && !esPrecarga) await retenida
    await ruta.continue()
  })
  await enlace.click()
  const esqueleto = cabecera(page).filter({ visible: true })
  await expect(esqueleto).toBeVisible()
  await expect(bloqueDelCliente(page)).toHaveCount(0)
  const hueco = await esqueleto.boundingBox()
  soltar()
  await expect(bloqueDelCliente(page)).toBeVisible()
  const lleno = await cabecera(page).filter({ visible: true }).boundingBox()
  const medida = (caja: { x: number; y: number; width: number; height: number } | null) =>
    caja === null
      ? null
      : {
          x: Math.round(caja.x),
          y: Math.round(caja.y),
          width: Math.round(caja.width),
          height: Math.round(caja.height),
        }
  // Mismo lugar, mismo ancho y mismo alto: nada salta al llegar los datos.
  expect(medida(hueco)).not.toBeNull()
  expect(medida(lleno)).toEqual(medida(hueco))
})
