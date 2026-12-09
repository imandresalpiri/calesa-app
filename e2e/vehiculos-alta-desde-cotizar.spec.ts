import { expect, test } from './soporte/prueba'
import {
  CLAVE,
  entrar,
  irAlOrigen,
  limpiarInventario,
  prepararInventario,
} from './soporte/inventario'
import { PREFIJO_ROL_E2E, correoDePrueba, crearPersona, darRolDePrueba } from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import { literal, sql } from './soporte/sql'

// Quién da de alta y cómo: con sólo la clave de cotizar, «Nuevo» del inventario se ve apagado con su motivo y ofrece
// «Cotizar un vehículo nuevo», que abre la hoja de cotizar con el modal del alta: al crear, el vehículo queda elegido y no se guarda ninguna
// cotización.
// Un origen con fórmula publicada: sin ella la hoja no se abre.
let origen = { id: '', nombre: '' }
let cotizadora = ''

test.beforeAll(async ({}, info) => {
  // Primero lo de cotizar: sus vehículos retienen el origen y la limpieza del inventario no los conoce.
  borrarOrigenesDeCotizar()
  await prepararInventario(info.project.name)
  origen = await crearOrigenDeCotizar(info.project.name, 'altacot', true)
  cotizadora = correoDePrueba(`cotizadora-${info.project.name}`)
  await crearPersona({
    email: cotizadora,
    contrasena: CLAVE,
    nombre: 'Celia Cotiza',
    invitada: true,
  })
  await darRolDePrueba({
    email: cotizadora,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}Cotizadora ${info.project.name}`,
      clave: `e2e_cotizadora_${info.project.name}`,
    },
    permisos: [
      { clave: 'vehiculos.ver', origenId: origen.id },
      { clave: 'vehiculos.crear.desde_cotizar', origenId: origen.id },
      { clave: 'cotizaciones.ver', origenId: origen.id },
      { clave: 'cotizaciones.crear', origenId: origen.id },
    ],
  })
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await limpiarInventario()
})

test('E2E sin el alta suelta, «Nuevo» se apaga y lleva a cotizar un vehículo nuevo', async ({
  page,
}) => {
  await entrar(page, cotizadora)
  await irAlOrigen(page, origen)
  await expect(page.getByRole('button', { name: /^Nuev[oa] / })).toBeDisabled()
  await expect(
    page.getByText('Tu rol da de alta vehículos sólo desde la hoja de cotizar'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Cotizar un vehículo nuevo' }).click()
  await expect(page).toHaveURL(/\/cotizaciones\/nuevo\?/)
  const url = new URL(page.url())
  expect(url.searchParams.get('origen')).toBe(origen.id)
  expect(url.searchParams.get('panel')).toBe('nuevo-vehiculo')

  const alta = page.getByRole('dialog', { name: /^Nuev[oa] / })
  await expect(alta).toBeVisible()
  const titulo = `Desde cotizar ${test.info().project.name}`
  await alta.getByLabel('Título (obligatorio)').fill(titulo)
  await alta.getByRole('button', { name: /^Crear / }).click()
  await expect(alta).toBeHidden()
  await expect(page).toHaveURL(/vehiculo=/)
  await expect(page.getByRole('button', { name: /^Vehículo:/ })).toContainText(titulo)
  expect(
    sql(`
      select count(*)::text || '|' || (select count(*) from public.cotizaciones c where c.vehiculo_id = any(array_agg(v.id)))::text
        from public.vehiculos v where v.origen_id = ${literal(origen.id)}::uuid and v.titulo = ${literal(titulo)}`),
  ).toBe('1|0')
})
