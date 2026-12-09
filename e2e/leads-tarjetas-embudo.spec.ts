import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { esMovil } from './soporte/inventario'
import { nuevoLead } from './soporte/leads-ficha'
import { otroEmbudo, oportunidadEn } from './soporte/leads-ficha-derecha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import {
  delLead,
  irALeads,
  limpiarListado,
  prepararListado,
  type TerrenoDelListado,
} from './soporte/leads-listado'
import {
  embudoPorDefecto,
  enLaBase,
  etapa,
  oportunidad,
  type EmbudoDePrueba,
} from './soporte/leads-oportunidades'
import { capturar } from './soporte/recorrido'

// La pista de etapas en la tarjeta del lead (`/leads?vista=tarjetas`): su oportunidad abierta se mueve arrastrando el punto, con el teclado o,
// en el celular, con «Mover a…», sin salir de la lista y con «Deshacer». Una perdida pide el motivo; fuera de la cartera o sin `leads.editar` la
// pista es de sólo lectura y dice por qué. «+N embudos» abre el bloque «Oportunidades» del lead en un modal. Todas las tarjetas miden lo mismo.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado

test.beforeAll(async ({}, info) => {
  t = await prepararListado(info.project.name)
})

test.afterAll(async () => {
  await limpiarListado(t)
})

const leadDe = (deQuien: string, corto: string) =>
  nuevoLead({ corto, telefono: completoCon(t, nacional()), deQuien })

async function verTarjetas(page: Page, quien: string, buscado: string, mas = {}) {
  await entrar(page, quien)
  const consulta = new URLSearchParams({ q: buscado, vista: 'tarjetas', ...mas })
  await irALeads(page, `?${consulta.toString()}`)
}

// Un lead de Berta con una abierta en la etapa inicial de su embudo, y su tarjeta a la vista.
async function conPista(page: Page, corto: string, titulo: string) {
  const lead = await leadDe(t.personas.berta, corto)
  const op = await oportunidad(t.personas.berta, lead.id, { titulo })
  const embudo = await embudoPorDefecto(t.personas.berta)
  await verTarjetas(page, t.personas.berta, lead.nombre)
  const tarjeta = delLead(page, corto)
  await expect(tarjeta).toBeVisible()
  return { lead, op, embudo, tarjeta }
}

const pista = (tarjeta: Locator, titulo: string) =>
  tarjeta.getByRole('listbox', { name: new RegExp(`^Etapa de «${titulo}»`) })
const punto = (tarjeta: Locator, etapaId: string) => tarjeta.locator(`[data-etapa="${etapaId}"]`)
const anunciado = (page: Page, texto: string) => page.getByRole('status').filter({ hasText: texto })
const segunda = (embudo: EmbudoDePrueba) => {
  const e = embudo.etapas[1]
  if (!e) throw new Error('El embudo por defecto tiene una sola etapa.')
  return e
}

// @sin-celular: en el celular la manija no se arrastra (la tarjeta mide menos de 36 rem): mueve con «Mover a…», que cubre la prueba de las alturas
test('E2E arrastrar el punto a otra etapa la mueve sin salir de la lista, y «Deshacer» la devuelve', async ({
  page,
}, info) => {
  const titulo = `Pista mouse ${info.project.name}`
  const { op, embudo, tarjeta } = await conPista(page, `Pista Mouse ${info.project.name}`, titulo)
  const inicial = etapa(embudo, embudo.etapas[0]?.nombre ?? '')
  const destino = segunda(embudo)
  await expect(pista(tarjeta, titulo)).toBeVisible()
  await expect(tarjeta.locator('[data-actual]')).toHaveAttribute('data-etapa', inicial)
  await capturar(page, info, 'pista-antes-de-arrastrar')

  // Tomar el punto actual y pasar por encima del destino (el segundo paso da el movimiento que el arrastre necesita), y soltar. `force`: la
  // manija sigue al puntero y queda encima del destino.
  await tarjeta.locator('[data-actual] > span').hover()
  await page.mouse.down()
  const meta = punto(tarjeta, destino.id)
  await meta.hover({ position: { x: 8, y: 10 }, force: true })
  await meta.hover({ position: { x: 10, y: 10 }, force: true })
  await page.mouse.up()

  await expect(tarjeta.locator('[data-actual]')).toHaveAttribute('data-etapa', destino.id)
  await expect.poll(async () => (await enLaBase(op.id))?.etapa_id).toBe(destino.id)
  await expect(page).toHaveURL(/\/leads\?/)
  await capturar(page, info, 'pista-despues-de-arrastrar')

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect.poll(async () => (await enLaBase(op.id))?.etapa_id).toBe(inicial)
  await expect(tarjeta.locator('[data-actual]')).toHaveAttribute('data-etapa', inicial)
})

// @sin-celular: el teclado de la pista es de escritorio; en el celular la pista no recibe el foco y se mueve con «Mover a…» del lado
test('E2E con el teclado: → elige y lo anuncia, Enter mueve; una perdida pide el motivo y Esc vuelve a la pista', async ({
  page,
}, info) => {
  const titulo = `Pista teclado ${info.project.name}`
  const { op, embudo, tarjeta } = await conPista(page, `Pista Teclado ${info.project.name}`, titulo)
  const destino = segunda(embudo)
  const lista = pista(tarjeta, titulo)
  await lista.focus()
  await page.keyboard.press('ArrowRight')
  await expect(anunciado(page, `Elegiste «${destino.nombre}».`)).toBeAttached()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await enLaBase(op.id))?.etapa_id).toBe(destino.id)
  await expect(anunciado(page, `«${titulo}» pasó a «${destino.nombre}».`)).toBeAttached()

  // Hasta «Perdido», con las flechas: pide el motivo con su URL; Esc no la mueve y el foco vuelve a la pista.
  const perdido = etapa(embudo, 'Perdido')
  const pasos = embudo.etapas.findIndex((e) => e.id === perdido) - 1
  const aPerdido = async () => {
    await lista.focus()
    for (let i = 0; i < pasos; i += 1) await page.keyboard.press('ArrowRight')
    await expect(anunciado(page, 'Elegiste «Perdido».')).toBeAttached()
    await page.keyboard.press('Enter')
  }
  await aPerdido()
  const dialogo = page.getByRole('dialog', { name: 'Mover a «Perdido»' })
  await expect(dialogo).toBeVisible()
  await expect(page).toHaveURL(/panel=mover-oportunidad&oportunidad=/)
  await capturar(page, info, 'pista-pide-el-motivo')
  await page.keyboard.press('Escape')
  await expect(dialogo).toBeHidden()
  await expect(lista).toBeFocused()
  expect((await enLaBase(op.id))?.estado).toBe('abierta')

  await aPerdido()
  await dialogo.getByLabel('Motivo (opcional)').fill('Compró en otro lado')
  await dialogo.getByRole('button', { name: 'Mover', exact: true }).click()
  await expect
    .poll(async () => enLaBase(op.id))
    .toMatchObject({ estado: 'perdida', motivo_perdida: 'Compró en otro lado' })
})

test('E2E sin permiso o fuera de la cartera la pista es de sólo lectura y dice por qué', async ({
  page,
}, info) => {
  const sufijo = info.project.name
  const solaLectura = async (fila: Locator, motivo: string) => {
    await expect(fila).toHaveAttribute('title', motivo)
    await expect(fila.getByRole('list')).toBeVisible()
    await expect(fila.getByRole('listbox')).toHaveCount(0)
    await expect(fila.getByRole('button', { name: /^Mover «/ })).toHaveCount(0)
  }
  // Un lead de quien ve «todos» sin `leads.editar`, con una abierta suya.
  const propio = await leadDe(t.personas.veTodos, `Pista Propio ${sufijo}`)
  const suyo = await embudoPorDefecto(t.personas.veTodos)
  oportunidadEn(t.personas.veTodos, propio.id, suyo.id, { titulo: `Sin permiso ${sufijo}` })
  await verTarjetas(page, t.personas.veTodos, propio.nombre)
  await solaLectura(
    delLead(page, `Pista Propio ${sufijo}`).locator('[data-pista-del-lead]'),
    'Necesitas permiso para editar leads.',
  )
  await capturar(page, info, 'pista-sin-permiso')

  // Uno de Berta con una abierta de la dueña (que lo tuvo y lo pasó): la dueña lo ve con «todos», fuera de su cartera.
  const ajeno = await leadDe(t.personas.berta, `Pista Ajeno ${sufijo}`)
  const deLaDuena = await embudoPorDefecto(t.personas.duena)
  oportunidadEn(t.personas.duena, ajeno.id, deLaDuena.id, { titulo: `Ajena ${sufijo}` })
  await page.context().clearCookies()
  await verTarjetas(page, t.personas.duena, ajeno.nombre, { alcance: 'todos' })
  await solaLectura(
    delLead(page, `Pista Ajeno ${sufijo}`).locator('[data-pista-del-lead]'),
    'Para moverla, el lead tiene que estar en tu cartera.',
  )
  await capturar(page, info, 'pista-fuera-de-la-cartera')
})

test('E2E «+1 embudo» abre las oportunidades del lead en un modal con su URL, y al cerrarlo el foco vuelve', async ({
  page,
}, info) => {
  const lead = await leadDe(t.personas.berta, `Pista Embudos ${info.project.name}`)
  await oportunidad(t.personas.berta, lead.id, { titulo: `En el primero ${info.project.name}` })
  const dos = await otroEmbudo(t.personas.berta, `Embudo Dos ${info.project.name}`)
  oportunidadEn(t.personas.berta, lead.id, dos, { titulo: `En el segundo ${info.project.name}` })
  await verTarjetas(page, t.personas.berta, lead.nombre)
  const tarjeta = delLead(page, `Pista Embudos ${info.project.name}`)

  const boton = tarjeta.getByRole('button', { name: /^\+1 embudo: ver las oportunidades/ })
  await boton.click()
  await expect(page).toHaveURL(new RegExp(`panel=embudos-del-lead&para=${lead.id}`))
  const modal = page.getByRole('dialog', { name: `Oportunidades de «${lead.nombre}»` })
  await expect(modal).toBeVisible()
  // Abre en el otro embudo con una abierta: la de la pista ya se ve en la tarjeta.
  await expect(modal.getByText(`En el segundo ${info.project.name}`)).toBeVisible()
  await expect(modal.getByRole('link', { name: 'Abrir ficha' })).toBeVisible()
  await capturar(page, info, 'modal-de-embudos-del-lead')

  await page.keyboard.press('Escape')
  await expect(modal).toBeHidden()
  await expect(boton).toBeFocused()
})

// En el celular «Mover a…» (la tarjeta mide menos de 36 rem); en escritorio, el teclado.
async function moverEnLaTarjeta(page: Page, tarjeta: Locator, titulo: string, destino: string) {
  if (esMovil(page)) {
    await tarjeta.getByRole('button', { name: `Mover «${titulo}» a otra etapa` }).click()
    await page.getByRole('menuitem', { name: destino, exact: true }).click()
    return
  }
  await pista(tarjeta, titulo).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
}

test('E2E con pista, sin oportunidad o con «+N embudos», todas las tarjetas miden lo mismo, antes y después de mover', async ({
  page,
}, info) => {
  const sufijo = info.project.name
  const conLaPista = await leadDe(t.personas.berta, `Alto A ${sufijo}`)
  const titulo = `Alto ${sufijo}`
  const op = await oportunidad(t.personas.berta, conLaPista.id, { titulo })
  await leadDe(t.personas.berta, `Alto B ${sufijo}`)
  const conOtros = await leadDe(t.personas.berta, `Alto C ${sufijo}`)
  await oportunidad(t.personas.berta, conOtros.id, { titulo: `Alto C uno ${sufijo}` })
  const tres = await otroEmbudo(t.personas.berta, `Embudo Tres ${sufijo}`)
  oportunidadEn(t.personas.berta, conOtros.id, tres, { titulo: `Alto C dos ${sufijo}` })
  const embudo = await embudoPorDefecto(t.personas.berta)

  await verTarjetas(page, t.personas.berta, `Alto`)
  const [tarjeta, sinNinguna, conMas] = ['A', 'B', 'C'].map((letra) =>
    delLead(page, `Alto ${letra} ${sufijo}`),
  )
  if (!tarjeta || !sinNinguna || !conMas) throw new Error('Faltan tarjetas.')
  const tarjetas = [tarjeta, sinNinguna, conMas]
  await expect(sinNinguna.getByText('Sin oportunidad abierta')).toBeVisible()
  await expect(conMas.getByRole('button', { name: /^\+1 embudo/ })).toBeVisible()
  const altos = () =>
    Promise.all(tarjetas.map(async (tarjeta) => (await tarjeta.boundingBox())?.height ?? 0))
  const [alto, ...otros] = await altos()
  for (const otro of otros) expect(otro).toBe(alto)
  await capturar(page, info, 'tarjetas-del-mismo-alto')

  const destino = segunda(embudo)
  await moverEnLaTarjeta(page, tarjeta, titulo, destino.nombre)
  await expect.poll(async () => (await enLaBase(op.id))?.etapa_id).toBe(destino.id)
  await expect(tarjeta.locator('[data-pista-del-lead]')).toContainText(destino.nombre)
  expect(await altos()).toEqual([alto, ...otros])
  await capturar(page, info, 'tarjetas-del-mismo-alto-tras-mover')
})
