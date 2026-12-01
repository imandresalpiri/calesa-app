import { expect, test, type Page } from './soporte/prueba'
import { abrirConN, entrar, limpiarAlta, prepararAlta, type PersonasDelAlta } from './soporte/alta'
import { literal, sql } from './soporte/sql'

// El campo que abre activo en «Nuevo lead» (docs/GLOSARIO.md): el de la persona (/perfil › Preferencias), si no el de la empresa
// (Configuración › Leads › «Alta de lead»), si no el teléfono principal; uno que ya no está en el alta se salta.
test.describe.configure({ mode: 'serial' })

let personas: PersonasDelAlta
let restaurar = async () => {}

const CLAVE_DE_LA_PREFERENCIA = 'leads.alta.campo_activo'

const deFabrica = () => {
  sql(`
    update public.ajustes_leads set alta_campo_activo = 'telefono_principal' where id = 1;
    update public.leads_campos set activo = true where clave = 'notas';
  `)
}

test.beforeAll(async ({}, info) => {
  const terreno = await prepararAlta(`${info.project.name}-campo`)
  personas = terreno.personas
  restaurar = terreno.restaurarCatalogos
  deFabrica()
})

test.afterAll(async () => {
  sql(`delete from public.preferencias_usuario where clave = ${literal(CLAVE_DE_LA_PREFERENCIA)};`)
  deFabrica()
  await limpiarAlta(restaurar)
})

// Abre el alta con N y espera el foco en `campo`; la cierra (sin nada escrito, no pregunta).
async function abreEn(page: Page, campo: string): Promise<void> {
  await abrirConN(page, undefined, { campo })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Nuevo lead' })).toBeHidden()
}

const preferenciaDe = (correo: string) =>
  sql(
    `select pu.valor::text from public.preferencias_usuario pu join public.perfiles p on p.id = pu.usuario_id where p.email = ${literal(correo)} and pu.clave = ${literal(CLAVE_DE_LA_PREFERENCIA)}`,
  )

test('de fábrica, «Nuevo lead» abre en el teléfono principal', async ({ page }) => {
  await entrar(page, personas.berta)
  await abreEn(page, 'Teléfono principal')
})

test('la dueña elige «Nombre» en Configuración › Leads y el alta abre ahí, sin recargar', async ({
  page,
}) => {
  await entrar(page, personas.duena)
  await page.goto('/configuracion/leads?panel=alta-de-lead')
  const modal = page.getByRole('dialog', { name: 'Alta de lead' })
  await modal.getByLabel('Campo que abre activo').selectOption({ label: 'Nombre' })
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(modal).toBeHidden()
  await expect(
    page.getByRole('region', { name: 'Alta de lead' }).getByText('Nombre', { exact: true }),
  ).toBeVisible()
  expect(sql('select alta_campo_activo from public.ajustes_leads where id = 1')).toBe('nombre')
  // Guardar olvida lo que el alta tenía leído en esta pestaña.
  await abreEn(page, 'Nombre')
})

test('la asesora elige «Notas» en su perfil y abre ahí; otra persona sigue en lo de la empresa', async ({
  page,
}) => {
  await entrar(page, personas.berta)
  await page.goto('/perfil?panel=preferencias')
  const modal = page.getByRole('dialog', { name: 'Preferencias', exact: true })
  const elegir = modal.getByLabel('Abrir «Nuevo lead» en')
  await expect(elegir.locator('option:checked')).toHaveText('Lo de la empresa (Nombre)')
  await elegir.selectOption({ label: 'Notas' })
  await expect.poll(() => preferenciaDe(personas.berta)).toBe('"notas"')
  await modal.getByRole('button', { name: 'Listo' }).click()
  await expect(modal).toBeHidden()
  await expect(page.getByRole('region', { name: 'Preferencias', exact: true })).toContainText(
    'Notas',
  )
  await abreEn(page, 'Notas')

  await page.context().clearCookies()
  await entrar(page, personas.carlos)
  await abreEn(page, 'Nombre')
})

test('si la empresa apaga «Notas», la asesora abre en lo de la empresa', async ({ page }) => {
  sql(`update public.leads_campos set activo = false where clave = 'notas';`)
  try {
    await entrar(page, personas.berta)
    await abreEn(page, 'Nombre')
  } finally {
    sql(`update public.leads_campos set activo = true where clave = 'notas';`)
  }
})
