import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { admin } from './soporte/base'
import { exigir, idDe } from './soporte/leads'
import { esperarFichaHidratada, irAFicha, nuevoLead } from './soporte/leads-ficha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import { limpiarListado, prepararListado, type TerrenoDelListado } from './soporte/leads-listado'
import { tipoDeSeguimiento } from './soporte/leads-seguimientos'

// La pastilla del bloque «Seguimiento» de la ficha del lead: dice cuántos ve quien mira (hasta «99+»), no cuántas filas hay cargadas.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado

test.beforeAll(async ({}, info) => {
  t = await prepararListado(info.project.name)
})

test.afterAll(async () => {
  await limpiarListado(t)
})

// @sin-celular: la pastilla y el «⋯» de la fila son los mismos elementos y pasos en escritorio y en celular
test('E2E la pastilla cuenta lo que hay, no lo cargado, también tras eliminar y «Deshacer»', async ({
  page,
}, info) => {
  const lead = await nuevoLead({
    corto: `Pastilla ${info.project.name}`,
    telefono: completoCon(t, nacional()),
    deQuien: t.personas.duena,
  })
  const nota = await tipoDeSeguimiento('nota')
  const autor = await idDe(t.personas.duena)
  const ahora = Date.now()
  const { error } = await admin()
    .from('seguimientos')
    .insert(
      Array.from({ length: 60 }, (_, i) => ({
        lead_id: lead.id,
        usuario_id: autor,
        tipo_id: nota.id,
        titulo: `Anotado ${String(i + 1)}`,
        visibilidad: 'publico',
        ocurrido_en: new Date(ahora - (i + 1) * 60_000).toISOString(),
      })),
    )
  exigir(error, 'anotar los seguimientos')
  await entrar(page, t.personas.duena)
  await irAFicha(page, lead.id)
  await esperarFichaHidratada(page)
  const bloque = page.getByRole('region', { name: 'Seguimiento', exact: true })
  const pastilla = bloque.locator('[data-contador-de-bloque]')
  await expect(pastilla).toHaveText('60')
  await bloque.getByRole('button', { name: 'Más acciones de «Anotado 3»' }).click()
  await page.getByRole('menuitem', { name: 'Eliminar' }).click()
  await expect(pastilla).toHaveText('59')
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Seguimiento restituido.')).toBeVisible()
  await expect(pastilla).toHaveText('60')
})
