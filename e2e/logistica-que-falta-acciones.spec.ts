import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  admin,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import {
  aprobarElBlDeQueFalta,
  borrarQueFalta,
  sembrarQueFalta,
  type TerrenoDeQueFalta,
} from './soporte/que-falta'
import { capturar } from './soporte/recorrido'

// «Qué falta» en la página de la unidad: dónde está, un renglón por destino que dice el paso y, en su modal, una acción por falta. Un documento que falta ofrece «Subir» con su tipo y, subido,
// «Revisar» lleva a aprobarlo mirando el archivo hasta «Cumplido»; un dato lleva a su campo y, con todo listo, aparece «Pasar a <destino>»; quien no puede ve «Pedirlo» y le da
// una tarea a quien puede, que la ve en su agenda; sin poder dar tareas dice a quién pedírselo; y releer no cambia el alto de «Qué falta». La regla por tipo y
// permiso tiene sus pruebas en `entities/`; la lista de quién puede, su prueba SQL.
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let terreno: TerrenoDeQueFalta

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  await borrarQueFalta(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  await crearDuenaDePrueba({
    email: correoDePrueba(`duena-que-falta-${proyecto}`),
    contrasena: CONTRASENA,
    nombre: 'Dalia Que Falta',
  })
  terreno = await sembrarQueFalta(proyecto)
})

test.afterAll(async () => {
  await borrarQueFalta(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const destino = (page: Page) => page.locator('[data-destino]').filter({ hasText: terreno.b.nombre })
const modalDeQueFalta = (page: Page) =>
  page.getByRole('dialog', { name: `Qué falta para «${terreno.b.nombre}»` })
const requisito = (page: Page, texto: string) =>
  modalDeQueFalta(page).locator('[data-requisito]').filter({ hasText: texto })
const botonDeMover = (page: Page) =>
  page.getByRole('button', { name: `Mover a «${terreno.b.nombre}»` })
const botonDePasar = (page: Page) =>
  destino(page).getByRole('button', { name: `Pasar a ${terreno.b.nombre}`, exact: true })

async function verQueFalta(page: Page): Promise<void> {
  await destino(page)
    .getByRole('button', { name: /^Ver qué falta/ })
    .click()
  await expect(modalDeQueFalta(page)).toBeVisible()
}

test('E2E que falta · un documento que falta ofrece «Subir» con su tipo; subido y aprobado pasa a «Cumplido»', async ({
  page,
}, info) => {
  await entrar(page, terreno.recibe.correo, { fresco: true })
  await page.goto(`/logistica/vehiculo/${terreno.uno.id}`)
  // Dónde está, a dónde pasa y qué le falta, sin abrir nada.
  const queFalta = page.locator('section[data-zona="principal"]')
  await expect(queFalta.locator('[data-ahora]')).toContainText(`Ahora: ${terreno.a.nombre} · `)
  await expect(destino(page)).toContainText(`${terreno.a.nombre} → ${terreno.b.nombre}`)
  await expect(destino(page)).toContainText(`Pasa a «${terreno.b.nombre}».`)
  await expect(destino(page)).toContainText(`Faltan 2: `)
  await expect(destino(page)).toContainText(terreno.tipoDeBl.nombre)
  await expect(
    destino(page).getByRole('button', {
      name: `Ver qué falta (2) para «${terreno.b.nombre}»`,
    }),
  ).toBeVisible()
  await capturar(page, info, 'renglones')
  await verQueFalta(page)
  await expect(page).toHaveURL(new RegExp(`panel=que-falta&destino=${terreno.b.id}`))
  const bl = requisito(page, terreno.tipoDeBl.nombre)
  await expect(bl).toHaveAttribute('data-requisito', 'falta')
  await capturar(page, info, 'acciones')
  await bl.getByRole('button', { name: `Subir «${terreno.tipoDeBl.nombre}»` }).click()

  // La subida es un drawer sobre el de Documentos, con el tipo ya elegido.
  const bandeja = page.getByRole('form', { name: 'Subir documentos' })
  await expect(bandeja.getByLabel('Tipo de documento')).toHaveValue(terreno.tipoDeBl.id)
  await capturar(page, info, 'subir-con-el-tipo')
  await bandeja.locator('input[type="file"]:not([capture])').setInputFiles({
    name: 'bl.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 que falta'),
  })
  await bandeja.getByRole('button', { name: 'Subir 1 documento' }).click()

  // Subido, falta aprobarlo. La subida se cierra sola y queda el drawer de Documentos con lo subido; al cerrarlo vuelve el modal, y «Revisar» lleva al grupo del tipo (no se
  // aprueba sin mirar el archivo).
  const documentos = page.locator('[data-hueco="documentos"]')
  await expect(documentos.getByText('Subido', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(documentos).toBeHidden()
  const revisar = bl.getByRole('button', { name: `Revisar «${terreno.tipoDeBl.nombre}»` })
  await expect(revisar).toBeVisible()
  await revisar.click()
  const grupo = page.locator(`[data-tipo-de-documento-id="${terreno.tipoDeBl.id}"]`)
  await expect(grupo).toBeFocused()
  await grupo.getByRole('button', { name: 'Más acciones de bl.pdf' }).click()
  await page.getByRole('menuitem', { name: 'Aprobar' }).click()
  await expect(grupo.getByText('Aprobado', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(documentos).toBeHidden()
  await expect.poll(() => bl.getAttribute('data-requisito')).toBe('cumplido')
  await capturar(page, info, 'una-cumplida')
})

test('E2E que falta · un dato que falta lleva a su campo y, con todo listo, aparece «Pasar a <destino>»', async ({
  page,
}, info) => {
  await entrar(page, terreno.recibe.correo)
  await page.goto(`/logistica/vehiculo/${terreno.uno.id}`)
  await verQueFalta(page)
  await expect(botonDeMover(page)).toHaveCount(0)
  const contenedor = requisito(page, 'Contenedor')
  await contenedor.getByRole('button', { name: 'Completar «Contenedor»' }).click()
  const hueco = page.locator('[data-hueco="transporte"]')
  // El contenedor se elige o se crea: «Completar» lleva a «Elegir o crear».
  const elegir = hueco.getByRole('button', { name: 'Elegir o crear' })
  await expect(elegir).toBeFocused()
  await elegir.click()
  const modal = page.getByRole('dialog', { name: 'Elegir contenedor o embarque' })
  await modal.getByRole('button', { name: 'Nuevo', exact: true }).click()
  await modal.getByLabel('Número').fill('ecmu 765432')
  await modal.getByRole('button', { name: 'Crear contenedor' }).click()
  await expect(modal).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(hueco).toBeHidden()
  await expect.poll(() => contenedor.getAttribute('data-requisito')).toBe('cumplido')
  await expect(modalDeQueFalta(page).getByRole('button', { name: /^Mover a «/ })).toBeEnabled()
  await capturar(page, info, 'todo-listo')
  await page.keyboard.press('Escape')
  await expect(modalDeQueFalta(page)).toBeHidden()
  await expect(destino(page).locator('[data-estado-del-destino]')).toHaveText('Listo')
  await expect(botonDePasar(page)).toBeEnabled()
  await capturar(page, info, 'renglon-listo')
})

test('E2E que falta · quien no puede ve «Pedirlo» y crea una tarea a quien puede, que la ve en su agenda', async ({
  page,
}, info) => {
  await entrar(page, terreno.pide.correo, { fresco: true })
  await page.goto(`/logistica/vehiculo/${terreno.dos.id}`)
  await verQueFalta(page)
  const bl = requisito(page, terreno.tipoDeBl.nombre)
  await expect(bl.getByRole('button', { name: `Subir «${terreno.tipoDeBl.nombre}»` })).toHaveCount(
    0,
  )
  await bl.getByRole('button', { name: `Pedirlo: «${terreno.tipoDeBl.nombre}»` }).click()

  const modal = page.getByRole('dialog', { name: 'Pedírselo a alguien' })
  const titulo = `Falta: ${terreno.tipoDeBl.nombre} aprobado para pasar a «${terreno.b.nombre}»`
  await expect(modal.getByText(titulo)).toBeVisible()
  const quienes = modal.getByRole('radiogroup', { name: 'Quién puede hacerlo' })
  await expect(quienes.getByRole('radio', { name: terreno.recibe.nombre })).toBeVisible()
  await expect(quienes.getByRole('radio', { name: terreno.sinAsignar.nombre })).toHaveCount(0)
  await expect(quienes.getByRole('radio', { name: terreno.pide.nombre })).toHaveCount(0)
  await quienes.getByRole('radio', { name: terreno.recibe.nombre }).check()
  await capturar(page, info, 'pedirlo')
  await modal.getByRole('button', { name: `Pedírselo a ${terreno.recibe.nombre}` }).click()
  await expect(modal).toBeHidden()
  await expect(
    page.getByText(`Se lo pediste a ${terreno.recibe.nombre}: tiene una tarea en su agenda.`),
  ).toBeVisible()
  await expect(modalDeQueFalta(page)).toBeVisible()

  await expect
    .poll(async () => {
      const { data } = await admin()
        .from('tareas')
        .select('titulo, responsable_id')
        .eq('vehiculo_id', terreno.dos.id)
        .limit(2)
      return data
    })
    .toEqual([{ titulo, responsable_id: terreno.recibe.id }])

  await entrar(page, terreno.recibe.correo)
  await page.goto('/agenda?vista=dia')
  // La tarea pedida no tiene fecha: está en el grupo «Sin fecha» de los pendientes.
  const sinFecha = page
    .getByRole('region', { name: 'Pendientes' })
    .getByRole('region', { name: 'Sin fecha' })
  await expect(sinFecha.getByRole('link', { name: titulo })).toBeVisible()
})

test('E2E que falta · sin poder dar tareas dice a quién pedírselo', async ({ page }) => {
  await entrar(page, terreno.sinAsignar.correo, { fresco: true })
  await page.goto(`/logistica/vehiculo/${terreno.dos.id}`)
  await verQueFalta(page)
  const bl = requisito(page, terreno.tipoDeBl.nombre)
  await expect(bl).toHaveAttribute('data-requisito', 'falta')
  await expect(
    modalDeQueFalta(page).getByRole('button', { name: /^(Pedirlo|Mover a)/ }),
  ).toHaveCount(0)
  // Puede ir a Documentos a mirar; lo que no puede hacer se lo pide a quien administra los roles (en el «⋯» del requisito).
  await expect(
    bl.getByRole('button', { name: `Ir a Documentos por «${terreno.tipoDeBl.nombre}»` }),
  ).toBeVisible()
  await bl.getByRole('button', { name: `Más acciones de «${terreno.tipoDeBl.nombre}»` }).click()
  await expect(
    page.getByRole('menu').getByText('Pídeselo a quien administra los roles.'),
  ).toBeVisible()
})

test('E2E que falta · «Qué falta» no cambia de alto al cargar ni al releer', async ({ page }) => {
  await entrar(page, terreno.recibe.correo, { fresco: true })
  // Las lecturas (Server Actions) esperan hasta soltarlas: así se mide el esqueleto.
  let soltar = () => {}
  const suelta = new Promise<void>((resolve) => {
    soltar = resolve
  })
  await page.route('**/logistica/vehiculo/**', async (ruta) => {
    if (ruta.request().method() === 'POST') await suelta
    await ruta.continue()
  })
  await page.goto(`/logistica/vehiculo/${terreno.dos.id}`)
  const queFalta = page.locator('section[data-zona="principal"]')
  await expect(queFalta.getByRole('status', { name: 'Cargando lo que falta' })).toBeVisible()
  const alto = async () => (await queFalta.boundingBox())?.height
  const antes = await alto()
  soltar()
  await expect(destino(page)).toContainText('Faltan 2')
  expect(await alto()).toBe(antes)

  await aprobarElBlDeQueFalta(terreno, terreno.dos.id)
  // Al volver el foco a la ventana (pasados unos segundos de la lectura) «Qué falta» se relee.
  await expect(async () => {
    await page.evaluate(() => {
      window.dispatchEvent(new Event('focus'))
    })
    await expect(destino(page)).toContainText('Falta 1', { timeout: 1500 })
  }).toPass({ timeout: 20_000 })
  expect(await alto()).toBe(antes)
})

test('E2E que falta · el renglón explica la fase con su descripción y un nombre largo no ensancha «Qué falta»', async ({
  page,
}, info) => {
  const largo = `Destino ${proyecto} en la sucursal del centro, listo para entregar al cliente`
  const descripcion = 'Se pagan los tributos y se retira el vehículo.'
  const { error } = await admin()
    .from('fases')
    .update({ nombre: largo, descripcion })
    .eq('id', terreno.b.id)
  expect(error).toBeNull()
  await entrar(page, terreno.recibe.correo, { fresco: true })
  await page.goto(`/logistica/vehiculo/${terreno.dos.id}`)
  const queFalta = page.locator('section[data-zona="principal"]')
  const renglon = queFalta.locator('[data-destino]')
  await expect(renglon).toContainText(descripcion)
  await expect(renglon.getByRole('heading')).toHaveAttribute(
    'title',
    `${terreno.a.nombre} → ${largo}`,
  )
  expect(await queFalta.evaluate((nodo) => nodo.scrollWidth - nodo.clientWidth)).toBe(0)
  await capturar(page, info, 'nombre-largo')
})
