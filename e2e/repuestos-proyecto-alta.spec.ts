import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { crearVehiculoDePrueba } from './soporte/cotizar-guardada'
import { telefonoAlAzar } from './soporte/leads-alta'
import { borrarOrigenes, crearOrigenDePrueba } from './soporte/origenes'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { borrarVehiculosDe } from './soporte/vehiculos'

// «Nuevo proyecto» de `/repuestos`: «Crear proyecto» está apagado con su motivo hasta tener lo obligatorio, y el vehículo y el lead se eligen de su lista a la vista. De un vehículo: se escribe, se
// elige con el teclado y su lead viene solo; el que ya tiene proyecto lo dice y no se elige. Externo: el lead se elige de la lista. El spec limpia lo que siembra.
test.describe.configure({ mode: 'serial' })

const ELEGIBLE = 'E2E Elegible'
const ETIQUETA = `${ELEGIBLE} externo`
let duena = ''
let clave = ''

// Antes que las personas: los proyectos sostienen al origen y a los leads, y los leads a quien los creó.
async function limpiar() {
  const sembrados = literal(`${ELEGIBLE}%`)
  sql(`delete from repuestos_proyectos
    where vehiculo_etiqueta like ${sembrados}
       or vehiculo_id in (select id from vehiculos where titulo like ${sembrados})
       or lead_id in (select id from leads where nombre like ${sembrados})`)
  await borrarVehiculosDe([`e2e_${clave}`])
  await borrarOrigenes([`e2e_${clave}`])
  sql(`delete from leads where nombre like ${sembrados}`)
}

// Un lead en la cartera de `correo` (su dueña), sembrado por SQL.
function sembrarLead(nombre: string, correo: string): string {
  return sql(`
    with p as (select id from perfiles where email = ${literal(correo)}),
         l as (insert into leads (nombre, telefono_principal, creado_por)
               select ${literal(nombre)}, ${literal(telefonoAlAzar())}, p.id from p returning id, creado_por),
         a as (insert into leads_asesores (lead_id, usuario_id, tipo_acceso)
               select id, creado_por, 'dueno' from l returning lead_id)
    select lead_id from a`)
}

test.beforeAll(async ({}, info) => {
  clave = `alta_${info.project.name}`
  await limpiar()
  await borrarPersonasDePrueba()
  duena = correoDePrueba(`duena-alta-repuestos-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Hoja' })
})

test.afterAll(async () => {
  await limpiar()
  await borrarPersonasDePrueba()
})

test('de un vehículo: sin elegir no deja crear; se escribe, se elige de la lista con el teclado y el lead vinculado viene solo', async ({
  page,
}, info) => {
  const origen = await crearOrigenDePrueba(`E2E ${clave}`, clave, {
    usaRepuestos: true,
  })
  const alfa = `${ELEGIBLE} Alfa`
  const beta = `${ELEGIBLE} Beta`
  const gama = `${ELEGIBLE} Gama`
  const cliente = `${ELEGIBLE} Vinculada`
  const lead = sembrarLead(cliente, duena)
  const deAlfa = crearVehiculoDePrueba(origen.id, alfa)
  sql(`update vehiculos set lead_id = ${literal(lead)}::uuid where id = ${literal(deAlfa)}::uuid`)
  crearVehiculoDePrueba(origen.id, beta)
  // El más reciente ya tiene proyecto: la fila lo dice, lo enlaza y no se elige.
  const deGama = crearVehiculoDePrueba(origen.id, gama)
  sql(`insert into repuestos_proyectos (vehiculo_id) values (${literal(deGama)}::uuid)`)
  const numero = sql(
    `select numero from repuestos_proyectos where vehiculo_id = ${literal(deGama)}::uuid`,
  )

  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos?origen=${origen.id}&panel=nuevo-proyecto`)
  const dialogo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  const crear = dialogo.getByRole('button', { name: 'Crear proyecto' })
  await expect(dialogo.getByRole('radio', { name: 'De un vehículo' })).toBeChecked()
  await expect(crear).toBeDisabled()
  await expect(crear).toHaveAccessibleDescription('Elige el vehículo para crear el proyecto.')

  // Sin escribir, los más recientes, a la vista.
  const lista = dialogo.getByRole('listbox', { name: 'Vehículos' })
  await expect(lista.getByRole('option')).toHaveText([
    new RegExp(gama),
    new RegExp(beta),
    new RegExp(`${alfa}.*Cliente: ${cliente}`),
  ])
  await expect(lista.getByRole('option', { name: gama })).toBeDisabled()
  await expect(lista.getByRole('option', { name: gama })).toContainText(
    `Ya tiene el proyecto N.º ${numero}`,
  )
  await expect(
    lista.getByRole('link', { name: `Ver el proyecto N.º ${numero}`, exact: true }),
  ).toBeVisible()
  await capturar(page, info, 'alta-lista-de-vehiculos')

  const buscador = dialogo.getByRole('combobox', { name: 'Vehículo' })
  // Lo marcado se olvida al escribir, aunque lo escrito todavía no alcance para buscar: Enter no elige.
  await buscador.press('ArrowDown')
  await buscador.press('ArrowDown')
  await expect(lista.getByRole('option', { name: beta })).toHaveAttribute('aria-selected', 'true')
  await buscador.fill('E2')
  await expect(lista.locator('[aria-selected="true"]')).toHaveCount(0)
  await buscador.fill('E2E Nada que coincida')
  await expect(dialogo.getByText('No hay vehículos con «E2E Nada que coincida».')).toBeVisible()
  await expect(dialogo.getByRole('button', { name: 'Buscar en todos los orígenes' })).toBeVisible()
  await capturar(page, info, 'alta-sin-resultados')

  // El primero que se puede elegir queda activo; ↓ pasa al siguiente y Enter lo elige.
  await buscador.fill(ELEGIBLE)
  await expect(lista.getByRole('option', { name: beta })).toHaveAttribute('aria-selected', 'true')
  await buscador.press('ArrowDown')
  await expect(lista.getByRole('option', { name: alfa })).toHaveAttribute('aria-selected', 'true')
  await buscador.press('Enter')
  await expect(lista).toHaveCount(0)
  await expect(dialogo.getByRole('button', { name: 'Cambiar vehículo' })).toBeFocused()
  await expect(dialogo.locator('[data-elegido]').filter({ hasText: alfa })).toBeVisible()
  await expect(dialogo.locator('[data-elegido]').filter({ hasText: cliente })).toBeVisible()
  await expect(dialogo.getByText('Vinculado al vehículo')).toBeVisible()
  await capturar(page, info, 'alta-vehiculo-elegido')

  await crear.click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  expect(
    sql(`select lead_id from repuestos_proyectos where vehiculo_id = ${literal(deAlfa)}::uuid`),
  ).toBe(lead)

  // Lo que llega puesto y no se puede leer lo dice en su tarjeta, y «Reintentar» lo trae.
  const lecturas = /\/rest\/v1\/repuestos_proyectos\?/
  await page.route(lecturas, (ruta) => ruta.fulfill({ status: 400, json: { message: 'E2E' } }))
  await page.goto(`/repuestos?origen=${origen.id}&panel=nuevo-proyecto&vehiculo=${deGama}`)
  await expect(dialogo.getByText('No se pudo cargar')).toBeVisible()
  await page.unroute(lecturas)
  await dialogo.getByRole('button', { name: 'Reintentar' }).click()
  await expect(
    dialogo.getByRole('link', { name: `Ver el proyecto N.º ${numero}`, exact: true }),
  ).toBeVisible()
  await expect(crear).toBeDisabled()
})

test('externo: sin decir qué vehículo es no deja crear; el lead se elige de la lista y el proyecto nace con él', async ({
  page,
}, info) => {
  const cliente = `${ELEGIBLE} Externa`
  const lead = sembrarLead(cliente, duena)
  const etiqueta = `${ETIQUETA} con lead`

  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  const dialogo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  const crear = dialogo.getByRole('button', { name: 'Crear proyecto' })
  await expect(dialogo.getByRole('radio', { name: 'Externo (sin vehículo)' })).toBeChecked()
  await expect(crear).toBeDisabled()
  await expect(crear).toHaveAccessibleDescription('Escribe qué vehículo es para crear el proyecto.')

  const lista = dialogo.getByRole('listbox', { name: 'Leads' })
  await expect(lista.getByRole('option', { name: cliente })).toBeVisible()
  await capturar(page, info, 'alta-externo-con-la-lista-de-leads')
  await dialogo.getByRole('combobox', { name: 'Cliente (lead)' }).fill(cliente)
  await lista.getByRole('option', { name: cliente }).click()
  await expect(dialogo.locator('[data-elegido]')).toContainText(cliente)

  await dialogo.getByLabel('Vehículo', { exact: true }).fill(etiqueta)
  await expect(crear).toBeEnabled()
  await capturar(page, info, 'alta-externo-listo')
  await crear.click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  expect(
    sql(`select lead_id from repuestos_proyectos where vehiculo_etiqueta = ${literal(etiqueta)}`),
  ).toBe(lead)
})
