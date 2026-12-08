import type { Locator, Page } from '@playwright/test'
import { CONTRASENA } from './soporte/alta'
import { admin, borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { BLOQUES, DE_LA_DUENA, ir, titulos } from './soporte/inicio-por-rol'
import { exigir } from './soporte/leads'
import { idDePersona } from './soporte/leads-alta'
import { expect, test } from './soporte/prueba'
import { capturar, sinScrollHorizontal } from './soporte/recorrido'

// «Personalizar» de Inicio (fila de Inicio en `docs/UX.md`): la dueña, que ve los diez bloques, apaga uno (no se dibuja ni se lee), mueve
// otro con el teclado y arrastrando, elige «Doble», recarga y sigue igual; sin red lo elegido queda y se guarda al volver; con todos
// apagados puede volver, y «Restablecer» deja Inicio como viene.
test.describe.configure({ mode: 'serial' })

let correo = ''
let recordatorio = ''
let titulo = ''

test.beforeAll(async ({}, info) => {
  await borrarPersonasDePrueba()
  correo = correoDePrueba(`inicio-personalizar-${info.project.name}`)
  await crearDuenaDePrueba({ email: correo, contrasena: CONTRASENA, nombre: 'Pía Personaliza' })
  titulo = `E2E recordar sin leer ${info.project.name}`
  const nuevo = await admin()
    .from('recordatorios')
    .insert({
      usuario_id: await idDePersona(correo),
      titulo,
      recordar_en: new Date(Date.now() - 60_000).toISOString(),
    })
    .select('id')
    .single<{ id: string }>()
  exigir(nuevo.error, 'sembrar el recordatorio')
  recordatorio = nuevo.data?.id ?? ''
})

test.afterAll(async () => {
  await admin().from('recordatorios').delete().eq('id', recordatorio)
  await borrarPersonasDePrueba()
})

const modal = (page: Page) => page.getByRole('dialog', { name: 'Personalizar Inicio' })
const fila = (page: Page, bloque: string) => modal(page).getByRole('group', { name: bloque })
const interruptor = (page: Page, bloque: string) =>
  modal(page).getByRole('switch', { name: `Mostrar ${bloque}` })
const guardado = (page: Page) => expect(modal(page).getByText(/Guardado$/)).toBeAttached()

async function abrir(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Personalizar' }).click()
  await expect(modal(page)).toBeVisible()
}

async function cerrar(page: Page): Promise<void> {
  await modal(page).getByRole('button', { name: 'Cerrar' }).click()
  await expect(modal(page)).toBeHidden()
}

async function ancho(lugar: Locator): Promise<number> {
  return (await lugar.boundingBox())?.width ?? 0
}

const SIN_RECORDATORIOS = DE_LA_DUENA.filter((bloque) => bloque !== BLOQUES.recordatorios)

// «Mis tareas» un lugar arriba.
const CON_TAREAS_ARRIBA = SIN_RECORDATORIOS.map((bloque) => {
  if (bloque === BLOQUES.esperas) return BLOQUES.tareas
  return bloque === BLOQUES.tareas ? BLOQUES.esperas : bloque
})

test('T1 apagar, mover con el teclado y «Doble» quedan al recargar, y lo apagado no se lee', async ({
  page,
}, info) => {
  await ir(page, correo)
  await expect(titulos(page)).toHaveText(DE_LA_DUENA)
  expect(await (await page.request.get('/')).text()).toContain(titulo)

  await abrir(page)
  await expect(page).toHaveURL(/\?panel=personalizar/)
  await interruptor(page, BLOQUES.recordatorios).click()
  await expect(titulos(page)).toHaveText(SIN_RECORDATORIOS)
  await guardado(page)
  // El servidor ya no lo manda: ni dibujado ni leído.
  expect(await (await page.request.get('/')).text()).not.toContain(titulo)

  const subir = modal(page).getByRole('button', { name: `Subir ${BLOQUES.tareas}` })
  await subir.focus()
  await page.keyboard.press('Enter')
  await expect(modal(page).getByText(`${BLOQUES.tareas}: lugar 8 de 10. Guardado`)).toBeAttached()
  await expect(subir).toBeFocused()

  const doble = fila(page, BLOQUES.sinSeguimiento)
  await doble.getByText('Doble').click()
  await expect(doble.getByRole('radio', { name: 'Doble' })).toBeChecked()
  await guardado(page)
  await capturar(page, info, 'inicio-personalizar-modal')
  await cerrar(page)
  await expect(page.getByRole('button', { name: 'Personalizar' })).toBeFocused()

  await page.reload()
  await expect(titulos(page)).toHaveText(CON_TAREAS_ARRIBA)
  const ancha = page.getByRole('region', { name: BLOQUES.sinSeguimiento })
  const angosta = page.getByRole('region', { name: BLOQUES.turnos })
  await expect(ancha).toBeVisible()
  await expect(angosta).toBeVisible()
  const columna = await ancho(angosta)
  if (info.project.name === 'movil') {
    expect(await ancho(ancha)).toBeCloseTo(columna, 0)
  } else {
    expect(await ancho(ancha)).toBeGreaterThan(columna * 1.9)
  }
  await capturar(page, info, 'inicio-personalizado')

  // Con el texto al 200 % hay una sola columna: «Doble» mide como los demás.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  await expect.poll(async () => (await ancho(ancha)) - (await ancho(angosta))).toBeCloseTo(0, 0)
  await sinScrollHorizontal(page)
})

test('T2 se ordena arrastrando; sin red lo elegido queda y se guarda al volver', async ({
  page,
}) => {
  await ir(page, correo)
  await expect(titulos(page)).toHaveText(CON_TAREAS_ARRIBA)
  await abrir(page)

  // El segundo de la lista (el primero prendido) arrastrado al lugar del tercero.
  const asa = fila(page, BLOQUES.sinSeguimiento).locator('[data-asa]')
  const desde = await asa.boundingBox()
  const hasta = await fila(page, BLOQUES.turnos).locator('[data-asa]').boundingBox()
  if (!desde || !hasta) throw new Error('sin las asas a la vista')
  await page.mouse.move(desde.x + desde.width / 2, desde.y + desde.height / 2)
  await page.mouse.down()
  await page.mouse.move(hasta.x + hasta.width / 2, hasta.y + hasta.height / 2, { steps: 10 })
  await page.mouse.up()
  const arrastrado = [BLOQUES.turnos, BLOQUES.sinSeguimiento, ...CON_TAREAS_ARRIBA.slice(2)]
  await expect(titulos(page)).toHaveText(arrastrado)
  await guardado(page)

  await page.context().setOffline(true)
  await interruptor(page, BLOQUES.turnos).click()
  await expect(titulos(page)).toHaveText(arrastrado.slice(1))
  await expect(modal(page).getByText('Sin conexión: se guardará al volver.')).toBeVisible()
  await expect(modal(page).getByRole('button', { name: 'Reintentar' })).toBeVisible()
  await page.context().setOffline(false)
  await expect(modal(page).getByRole('button', { name: 'Reintentar' })).toHaveCount(0)
  await guardado(page)

  await page.reload()
  await expect(titulos(page)).toHaveText(arrastrado.slice(1))
})

test('T3 con todos apagados se puede volver, y «Restablecer» deja Inicio como viene', async ({
  page,
}) => {
  await ir(page, correo)
  await abrir(page)
  for (const bloque of DE_LA_DUENA) {
    const este = interruptor(page, bloque)
    if (await este.isChecked()) await este.click()
  }
  await guardado(page)
  await cerrar(page)
  await page.reload()
  await expect(page.getByText('Apagaste todos los bloques')).toBeVisible()
  await expect(titulos(page)).toHaveCount(0)

  // Prender uno lo trae leído, sin recargar. Detrás del modal: por selector, no por rol.
  await abrir(page)
  await interruptor(page, BLOQUES.recordatorios).click()
  await expect(page.locator('main section', { hasText: titulo })).toBeAttached()

  await modal(page).getByRole('button', { name: 'Restablecer' }).click()
  await expect(titulos(page)).toHaveText(DE_LA_DUENA)
  await expect(modal(page).getByRole('button', { name: 'Restablecer' })).toBeDisabled()
  await guardado(page)
  await page.reload()
  await expect(titulos(page)).toHaveText(DE_LA_DUENA)
})
