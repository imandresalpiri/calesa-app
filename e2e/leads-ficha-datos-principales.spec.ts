import { expect, test, type Page, type TestInfo } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { admin } from './soporte/base'
import { exigir } from './soporte/leads'
import {
  abrirInformacion,
  botonDeInformacion,
  cabeceraDeLaFicha,
  esperarFichaHidratada,
  filaDeInformacion,
  irAFicha,
  nuevoLead,
  type LeadDePrueba,
} from './soporte/leads-ficha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import {
  capturar,
  limpiarRecorrido,
  prepararRecorrido,
  type TerrenoDelRecorrido,
} from './soporte/recorrido'
import { formatearNumero } from '../src/shared/lib/formato'

// El bloque «Datos» de la ficha con las notas primero y los datos principales que elige la empresa (Configuración › Leads,
// `?panel=datos-principales`), y el ⓘ «Información del lead» (`?panel=informacion-del-lead`) con el dueño, el número global y el alta.
// Los datos principales son de toda la empresa: cada prueba fija los suyos y `afterAll` deja los de fábrica, también si algo falla.
// Los globales se fijan con 7 dígitos para buscarlos en el HTML sin chocar con otro número.

const DE_FABRICA = ['tipo', 'origen', 'pais', 'telefono']
const GLOBAL_DE_LA_DUENA = 7_654_398
const GLOBAL_DE_ANA = 7_654_399
const escrito = (n: number) => formatearNumero(n, { decimales: 0 })

let r: TerrenoDelRecorrido
let deLaDuena: LeadDePrueba
let deAna: LeadDePrueba

async function fijarPrincipales(claves: string[]) {
  const { error } = await admin()
    .from('ajustes_leads')
    .update({ datos_principales: claves })
    .eq('id', 1)
  exigir(error, 'fijar los datos principales')
}

async function fijarGlobal(leadId: string, numero: number) {
  const { error } = await admin()
    .from('leads_numeros_globales')
    .update({ numero })
    .eq('lead_id', leadId)
  exigir(error, 'fijar el número global')
}

const datosDeLaFicha = (page: Page) => page.getByRole('region', { name: 'Datos', exact: true })
const propioDeLaFicha = (page: Page) => cabeceraDeLaFicha(page).locator('[data-numero="propio"]')

test.beforeAll(async ({}, info) => {
  r = await prepararRecorrido(info.project.name, 'Principales')
  deLaDuena = await nuevoLead({
    corto: `Principales Duena ${info.project.name}`,
    telefono: completoCon(r.t, nacional()),
    deQuien: r.t.personas.duena,
    atributos: { notas: 'Quiere un sedán rojo', pais: 'Perú' },
  })
  deAna = await nuevoLead({
    corto: `Principales Ana ${info.project.name}`,
    telefono: completoCon(r.t, nacional()),
    deQuien: r.ana.email,
    atributos: { notas: 'Llamar el lunes' },
  })
  await fijarGlobal(deLaDuena.id, GLOBAL_DE_LA_DUENA)
  await fijarGlobal(deAna.id, GLOBAL_DE_ANA)
})

test.afterAll(async () => {
  await fijarPrincipales(DE_FABRICA)
  await limpiarRecorrido(r)
})

// En Configuración › Leads, «Editar Datos principales de la ficha»: suma Teléfono principal, País, Tipo y Origen del lead (el quinto «Agregar»
// queda apagado con «Hasta 4»), sube País y guarda. Devuelve la tarjeta.
async function elegirEnConfiguracion(page: Page, info: TestInfo) {
  await page.goto('/configuracion/leads')
  const tarjeta = page.getByRole('region', { name: 'Datos principales de la ficha', exact: true })
  await expect(tarjeta).toContainText('Sólo las notas')
  await tarjeta
    .getByRole('button', { name: 'Editar Datos principales de la ficha', exact: true })
    .click()
  await expect(page).toHaveURL(/[?&]panel=datos-principales$/)
  const modal = page.getByRole('dialog', { name: 'Datos principales de la ficha', exact: true })
  await expect(modal).toBeVisible()
  await expect(modal.getByText('El tipo y el origen van en la cabecera de la ficha.')).toBeVisible()

  for (const dato of ['Teléfono principal', 'País', 'Tipo', 'Origen del lead']) {
    await modal.getByRole('button', { name: `Agregar ${dato}`, exact: true }).click()
  }
  await expect(modal.getByRole('button', { name: 'Agregar Edad', exact: true })).toBeDisabled()
  await expect(modal.getByText(/^Hasta 4/)).toBeVisible()
  await expect(modal.getByRole('heading', { name: 'En la ficha (4 de 4)' })).toBeVisible()
  await modal.getByRole('button', { name: 'Subir País', exact: true }).click()
  await expect(modal.getByRole('listitem').first()).toContainText('País')
  await capturar(page, info, 'configuracion-datos-principales')
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Datos principales guardados.')).toBeVisible()
  await expect(modal).toBeHidden()
  return tarjeta
}

test('E2E A · sin datos principales: «Datos» muestra las notas y «Ver más»; la cabecera, el propio sin «Tu» ni el dueño', async ({
  page,
}, info) => {
  await fijarPrincipales([])
  await entrar(page, r.t.personas.duena)
  await irAFicha(page, deLaDuena.id)
  const datos = datosDeLaFicha(page)
  await expect(datos.getByText('Quiere un sedán rojo')).toBeVisible()
  await expect(datos.locator('dt')).toHaveText(['Notas'])
  await expect(datos.getByRole('button', { name: 'Ver más', exact: true })).toBeVisible()
  await expect(propioDeLaFicha(page)).toHaveText(`N.º ${escrito(deLaDuena.numeroPropio)}`)
  await expect(cabeceraDeLaFicha(page)).not.toContainText('Tu n.º')
  await expect(cabeceraDeLaFicha(page)).not.toContainText('Dueño')
  await capturar(page, info, 'ficha-sin-principales')
})

// @sin-celular: las pantallas de Configuración no llevan e2e en el celular; la ficha sí, en A, C, D y E
test('E2E B · elegir cuatro en Configuración, con el tope y Subir, y verlos en la ficha en ese orden', async ({
  page,
}, info) => {
  await fijarPrincipales([])
  await entrar(page, r.t.personas.duena)
  const tarjeta = await elegirEnConfiguracion(page, info)
  const { data, error } = await admin()
    .from('ajustes_leads')
    .select('datos_principales')
    .eq('id', 1)
    .single<{ datos_principales: string[] }>()
  exigir(error, 'leer los datos principales')
  expect(data?.datos_principales).toEqual(['pais', 'telefono', 'tipo', 'origen'])
  await expect(tarjeta).toContainText('País · Teléfono principal · Tipo · Origen del lead')

  await irAFicha(page, deLaDuena.id)
  await expect(datosDeLaFicha(page).locator('dt')).toHaveText([
    'Notas',
    'País',
    'Teléfono principal',
  ])
})

test('E2E E · con el tipo y el origen entre los datos principales, «Datos» no los muestra: van en la franja', async ({
  page,
}) => {
  await fijarPrincipales(DE_FABRICA)
  await entrar(page, r.t.personas.duena)
  await irAFicha(page, deLaDuena.id)
  const datos = datosDeLaFicha(page)
  await expect(datos.locator('dt')).toHaveText(['Notas', 'País', 'Teléfono principal'])
  await expect(datos.getByText('Prospecto')).toHaveCount(0)
  await expect(cabeceraDeLaFicha(page).getByText('Prospecto', { exact: true })).toBeVisible()
})

test('E2E C · el ⓘ abre «Información del lead» por la URL con el dueño, el global y el alta; Esc devuelve el foco', async ({
  page,
}, info) => {
  await entrar(page, r.t.personas.duena)
  await irAFicha(page, deLaDuena.id)
  await esperarFichaHidratada(page)
  const informacion = await abrirInformacion(page)
  await expect(page).toHaveURL(/[?&]panel=informacion-del-lead/)
  await expect(filaDeInformacion(informacion, 'Dueño')).toHaveText(/\(tú\)$/)
  await expect(filaDeInformacion(informacion, 'N.º global')).toHaveText(
    `N.º ${escrito(GLOBAL_DE_LA_DUENA)} en toda la empresa`,
  )
  await expect(filaDeInformacion(informacion, 'Creado')).not.toBeEmpty()
  await expect(filaDeInformacion(informacion, 'Creado por')).toHaveText(/\(tú\)$/)
  await capturar(page, info, 'informacion-del-lead')
  await page.keyboard.press('Escape')
  await expect(informacion).toBeHidden()
  await expect(botonDeInformacion(page)).toBeFocused()
})

test('E2E D · sin el permiso del global: el propio a la vista y «Información del lead» sin la fila ni el número en el HTML', async ({
  page,
}) => {
  await entrar(page, r.ana.email)
  await irAFicha(page, deAna.id)
  await esperarFichaHidratada(page)
  await expect(propioDeLaFicha(page)).toHaveText(`N.º ${escrito(deAna.numeroPropio)}`)
  const informacion = await abrirInformacion(page)
  await expect(filaDeInformacion(informacion, 'Dueño')).toHaveText(/\(tú\)$/)
  await expect(filaDeInformacion(informacion, 'N.º global')).toHaveCount(0)
  const html = await page.content()
  expect(html).not.toContain(String(GLOBAL_DE_ANA))
  expect(html).not.toContain(escrito(GLOBAL_DE_ANA))
})
