import type { Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { admin } from './soporte/base'
import { aLaVista, esMovil } from './soporte/inventario'
import { exigir } from './soporte/leads'
import { idDePersona } from './soporte/leads-alta'
import { leadEnLaBase, nuevoLead } from './soporte/leads-ficha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import {
  delLead,
  irALeads,
  limpiarListado,
  prepararListado,
  type TerrenoDelListado,
} from './soporte/leads-listado'
import { irAlEmbudo } from './soporte/leads-oportunidades'
import { modalDeSeguimiento, tipoDeSeguimiento } from './soporte/leads-seguimientos'
import { capturar } from './soporte/recorrido'
import { tiposEnLaBase } from './soporte/tipos-de-lead'
import { abrirVistaYOpciones, cerrarVistaYOpciones } from './soporte/vista-y-opciones'

// «Tabla | Tarjetas» en `/leads`: en escritorio se elige y se recuerda; en el celular siempre van las tarjetas. La tarjeta es ancha y de dos partes: a la
// izquierda quién es el lead y su último seguimiento; a la derecha los días sin contacto, sus oportunidades y el botón para anotar. Fuera de la cartera no
// hay «Cambiar tipo» ni botón, y un seguimiento privado ajeno sólo da «hace N días».
test.describe.configure({ mode: 'serial' })

const DIA = 24 * 3_600_000

let t: TerrenoDelListado

test.beforeAll(async ({}, info) => {
  t = await prepararListado(info.project.name)
})

test.afterAll(async () => {
  await limpiarListado(t)
})

const conElLead = (nombre: string) => `?${new URLSearchParams({ q: nombre }).toString()}`
const tarjetas = '&vista=tarjetas'

async function leadDe(deQuien: string, corto: string) {
  return nuevoLead({ corto, telefono: completoCon(t, nacional()), deQuien })
}

async function seguimientoHace(datos: {
  leadId: string
  quien: string
  titulo: string
  dias: number
  visibilidad?: 'publico' | 'privado'
}) {
  const tipo = await tipoDeSeguimiento('llamada')
  const { error } = await admin()
    .from('seguimientos')
    .insert({
      lead_id: datos.leadId,
      usuario_id: await idDePersona(datos.quien),
      tipo_id: tipo.id,
      titulo: datos.titulo,
      visibilidad: datos.visibilidad ?? 'publico',
      ocurrido_en: new Date(Date.now() - datos.dias * DIA - 3_600_000).toISOString(),
    })
  exigir(error, 'insertar el seguimiento')
}

async function preferenciaGuardada(quien: string): Promise<unknown> {
  const { data } = await admin()
    .from('preferencias_usuario')
    .select('valor')
    .eq('usuario_id', await idDePersona(quien))
    .eq('clave', 'leads.vista')
    .maybeSingle<{ valor: unknown }>()
  return data?.valor ?? null
}

async function verLaTarjeta(page: Page, quien: string, lead: { nombre: string }, mas = '') {
  await entrar(page, quien)
  await irALeads(page, `${conElLead(lead.nombre)}${tarjetas}${mas}`)
  const tarjeta = delLead(page, lead.nombre.replace(/^E2E /, ''))
  await expect(tarjeta).toBeVisible()
  return tarjeta
}

test('E2E la tarjeta dice los días sin contacto, el último seguimiento y abre «Nuevo seguimiento» sobre el lead', async ({
  page,
}, info) => {
  const lead = await leadDe(t.personas.berta, `Tarjeta Completa ${info.project.name}`)
  await seguimientoHace({
    leadId: lead.id,
    quien: t.personas.berta,
    titulo: `Hablamos del precio ${info.project.name}`,
    dias: 21,
  })
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  await expect(tarjeta.getByText('días sin contacto')).toBeVisible()
  await expect(tarjeta.getByText('21', { exact: true })).toBeVisible()
  await expect(tarjeta.getByText(/Último seguimiento · hace 21 días/i)).toBeVisible()
  await expect(tarjeta.locator('[data-ultimo-seguimiento]')).toContainText(
    `Hablamos del precio ${info.project.name}`,
  )
  await expect(tarjeta.getByText('Sin oportunidades')).toBeVisible()
  await expect(tarjeta.getByText('Yo', { exact: true })).toBeVisible()
  await expect(tarjeta.locator('[data-urgencia="alta"]')).toBeVisible()
  await capturar(page, info, 'tarjeta-de-lead')

  await tarjeta.getByRole('button', { name: 'Nuevo seguimiento' }).click()
  await expect(page).toHaveURL(new RegExp(`panel=anotar-seguimiento&para=${lead.id}`))
  await expect(modalDeSeguimiento(page, 'Anotar')).toBeVisible()
})

test('E2E el «⋯» flota en la esquina de arriba a la derecha de la tarjeta, sin columna propia ni tapar el nombre', async ({
  page,
}, info) => {
  const lead = await leadDe(
    t.personas.berta,
    `Tarjeta Esquina con un nombre bien largo que no entra en una sola línea ${info.project.name}`,
  )
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  const mas = tarjeta.getByRole('button', { name: `Más acciones de ${lead.nombre}` })
  const nombre = tarjeta.getByRole('link', { name: lead.nombre })

  const medir = async () => {
    const [caja, boton, titulo, contenido] = await Promise.all([
      tarjeta.boundingBox(),
      mas.boundingBox(),
      nombre.boundingBox(),
      tarjeta.locator(':scope > div').first().boundingBox(),
    ])
    if (!caja || !boton || !titulo || !contenido) throw new Error('La tarjeta no se ve.')
    return { caja, boton, titulo, contenido }
  }
  const comprobar = async () => {
    const { caja, boton, titulo, contenido } = await medir()
    // Dentro de la tarjeta, pegado a su esquina de arriba a la derecha.
    const arriba = boton.y - caja.y
    const derecha = caja.x + caja.width - (boton.x + boton.width)
    for (const margen of [arriba, derecha]) {
      expect(margen).toBeGreaterThanOrEqual(0)
      expect(margen).toBeLessThanOrEqual(12)
    }
    // Sin lugar propio: el contenido mide todo el ancho y alto de la tarjeta (sin los 2 px del borde).
    expect(contenido.width).toBeGreaterThanOrEqual(caja.width - 3)
    expect(contenido.height).toBeGreaterThanOrEqual(caja.height - 3)
    // El nombre termina antes del botón.
    expect(titulo.x + titulo.width <= boton.x || titulo.y >= boton.y + boton.height).toBe(true)
  }
  await comprobar()
  await capturar(page, info, 'tarjeta-de-lead-con-mas-en-la-esquina')

  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  await comprobar()
  await capturar(page, info, 'tarjeta-de-lead-con-mas-en-la-esquina-200')

  // Se alcanza con el teclado desde el nombre y abre el menú de siempre.
  await nombre.focus()
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab')
    if (await mas.evaluate((el) => el === document.activeElement)) break
  }
  await expect(mas).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Ver oportunidades' })).toBeVisible()
})

test('E2E el bloque de días sin contacto toca el borde de la tarjeta, en dos partes y apilado', async ({
  page,
}, info) => {
  const lead = await leadDe(t.personas.berta, `Tarjeta Al Ras ${info.project.name}`)
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  const bloque = tarjeta.locator('[data-urgencia]')

  // Cuánto separa cada borde del bloque del de la tarjeta (el borde de la tarjeta mide 1 px).
  const separacion = async () => {
    const [caja, derecho] = await Promise.all([tarjeta.boundingBox(), bloque.boundingBox()])
    if (!caja || !derecho) throw new Error('La tarjeta no se ve.')
    return {
      arriba: derecho.y - caja.y,
      abajo: caja.y + caja.height - (derecho.y + derecho.height),
      izquierda: derecho.x - caja.x,
      derecha: caja.x + caja.width - (derecho.x + derecho.width),
      // Apilado mide el ancho de la tarjeta; en dos partes, menos.
      apilado: derecho.width > caja.width / 2,
    }
  }
  const alRas = async () => {
    const s = await separacion()
    const bordes = s.apilado ? [s.izquierda, s.derecha, s.abajo] : [s.arriba, s.derecha, s.abajo]
    for (const margen of bordes) expect(Math.abs(margen)).toBeLessThanOrEqual(1)
    return s.apilado
  }
  expect(await alRas()).toBe(esMovil(page))
  await capturar(page, info, 'tarjeta-de-lead-al-ras')
  await page.emulateMedia({ colorScheme: 'dark' })
  await capturar(page, info, 'tarjeta-de-lead-al-ras-oscuro')
  await tarjeta.getByRole('button', { name: 'Primer contacto' }).focus()
  await capturar(page, info, 'tarjeta-de-lead-al-ras-foco')

  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  expect(await alRas()).toBe(true)
  await capturar(page, info, 'tarjeta-de-lead-al-ras-200')

  // Apilado, el fondo taparía la línea de «último visto» del costado: el bloque la repite.
  await tarjeta.evaluate((el) => {
    el.setAttribute('data-visto', 'ultimo')
  })
  await expect(bloque).toHaveCSS('box-shadow', /3px 0px 0px 0px inset/)
})

test('E2E un lead sin seguimientos dice «Nunca contactado» y ofrece «Primer contacto»', async ({
  page,
}, info) => {
  const lead = await leadDe(t.personas.berta, `Tarjeta Nueva ${info.project.name}`)
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  await expect(tarjeta.getByText('Nunca contactado')).toBeVisible()
  await expect(tarjeta.getByText(/Sin seguimientos registrados/i)).toBeVisible()
  await expect(tarjeta.getByRole('button', { name: 'Primer contacto' })).toBeVisible()
  await expect(tarjeta.getByRole('button', { name: 'Nuevo seguimiento' })).toHaveCount(0)
})

test('E2E «Cambiar tipo» guarda al elegir, ofrece «Deshacer» y lo deja en la base', async ({
  page,
}, info) => {
  const lead = await leadDe(t.personas.berta, `Tarjeta Tipo ${info.project.name}`)
  const antes = (await leadEnLaBase(lead.id)).tipo_lead_id
  const tipos = (await tiposEnLaBase()).filter((tipo) => tipo.activo)
  const otro = tipos.find((tipo) => tipo.id !== antes)
  if (!otro) throw new Error('Hace falta un segundo tipo de lead activo.')
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  await tarjeta.getByRole('button', { name: /Cambiar tipo/ }).click()
  await page.getByRole('menuitemradio', { name: otro.nombre, exact: true }).click()
  await expect(page.getByText(`Tipo cambiado a «${otro.nombre}».`)).toBeVisible()
  await expect.poll(async () => (await leadEnLaBase(lead.id)).tipo_lead_id).toBe(otro.id)

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect.poll(async () => (await leadEnLaBase(lead.id)).tipo_lead_id).toBe(antes)
})

test('E2E fuera de la cartera: sin «Cambiar tipo» ni botón, y un seguimiento privado ajeno sólo da «hace N días»', async ({
  page,
}, info) => {
  const lead = await leadDe(t.personas.berta, `Tarjeta Ajena ${info.project.name}`)
  const privado = `Dato privado de Berta ${info.project.name}`
  await seguimientoHace({
    leadId: lead.id,
    quien: t.personas.berta,
    titulo: privado,
    dias: 4,
    visibilidad: 'privado',
  })
  const tarjeta = await verLaTarjeta(page, t.personas.duena, lead, '&alcance=todos')
  await expect(tarjeta.getByText(/Último seguimiento · hace 4 días/i)).toBeVisible()
  await expect(page.getByText(privado)).toHaveCount(0)
  await expect(tarjeta.getByRole('button', { name: /Cambiar tipo/ })).toHaveCount(0)
  await expect(tarjeta.getByRole('button', { name: /seguimiento|Primer contacto/i })).toHaveCount(0)
  // El teléfono llega enmascarado: la tarjeta no lo completa.
  await expect(tarjeta).not.toContainText(lead.telefono)
})

test('E2E en escritorio «Tabla | Tarjetas» cambia la vista, queda en la URL y se recuerda', async ({
  page,
}, info) => {
  test.skip(esMovil(page), 'en el celular siempre van las tarjetas y no hay conmutador')
  const lead = await leadDe(t.personas.berta, `Tarjeta Vista ${info.project.name}`)
  await entrar(page, t.personas.berta)
  await irALeads(page, conElLead(lead.nombre))
  await expect(aLaVista(page.getByRole('table'))).toBeVisible()

  const grupo = (await abrirVistaYOpciones(page)).getByRole('group', { name: 'Cómo ver la lista' })
  await expect(grupo.getByRole('button', { name: 'Tabla' })).toHaveAttribute('aria-pressed', 'true')
  await grupo.getByRole('button', { name: 'Tarjetas' }).click()
  await expect(page).toHaveURL(/[?&]vista=tarjetas/)
  await cerrarVistaYOpciones(page)
  await expect(aLaVista(page.getByRole('table'))).toHaveCount(0)
  await expect(delLead(page, lead.nombre.replace(/^E2E /, ''))).toBeVisible()
  await capturar(page, info, 'tarjetas-en-escritorio')
  await expect
    .poll(() => preferenciaGuardada(t.personas.berta), { message: 'la preferencia guardada' })
    .toBe('tarjetas')

  // Sin `?vista=` manda lo que eligió; con `?vista=tabla`, la URL gana.
  await irALeads(page, conElLead(lead.nombre))
  await expect(aLaVista(page.getByRole('table'))).toHaveCount(0)
  await irALeads(page, `${conElLead(lead.nombre)}&vista=tabla`)
  await expect(aLaVista(page.getByRole('table'))).toBeVisible()

  // «Lista | Embudo» sigue: un enlace guardado con `?vista=embudo` abre el embudo.
  await irAlEmbudo(page)

  // Se deja la tabla como estaba (elegir la que ya se ve no guarda nada: se parte de las tarjetas).
  await irALeads(page, `${conElLead(lead.nombre)}${tarjetas}`)
  await (
    await abrirVistaYOpciones(page)
  )
    .getByRole('group', { name: 'Cómo ver la lista' })
    .getByRole('button', { name: 'Tabla' })
    .click()
  await expect
    .poll(() => preferenciaGuardada(t.personas.berta), { message: 'la preferencia vuelta' })
    .toBe('tabla')
})
