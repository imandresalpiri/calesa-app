import type { Locator } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { esMovil } from './soporte/inventario'
import {
  irALeads,
  limpiarListado,
  prepararListado,
  type TerrenoDelListado,
} from './soporte/leads-listado'
import { crearEtiquetaDe, borrarEtiquetasDe, ponerEtiquetaDe } from './soporte/leads-marcas'
import { oportunidad } from './soporte/leads-oportunidades'
import { modalDeSeguimiento } from './soporte/leads-seguimientos'
import {
  conElLead,
  leadDe,
  seguimientoHace,
  tarjetas,
  verLaTarjeta,
} from './soporte/leads-tarjetas'
import { capturar, sinScrollHorizontal } from './soporte/recorrido'

// La jerarquía de la tarjeta del lead (`/leads?vista=tarjetas`): a la izquierda lo más grande es el nombre; en toda la tarjeta, cuánto hace del último
// contacto, con el botón de anotar a todo el ancho de su bloque. Con datos o sin ellos todas miden lo mismo, y anotar no la hace saltar.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado

test.beforeAll(async ({}, info) => {
  t = await prepararListado(info.project.name)
})

test.afterAll(async () => {
  await borrarEtiquetasDe(t.personas.berta)
  await limpiarListado(t)
})

// Los tamaños de letra de todo lo que la tarjeta escribe a la vista, de cada parte.
const letras = (tarjeta: Locator) =>
  tarjeta.evaluate((raiz) =>
    [...raiz.querySelectorAll('*')]
      .filter(
        (el) =>
          !el.closest('.sr-only') &&
          [...el.childNodes].some((n) => n.nodeType === 3 && (n as Text).data.trim() !== ''),
      )
      .map((el) => ({
        texto: el.textContent.trim(),
        px: Number.parseFloat(getComputedStyle(el).fontSize),
        derecha: el.closest('[data-urgencia]') !== null,
      })),
  )

async function caja(lugar: Locator) {
  const medida = await lugar.boundingBox()
  if (!medida) throw new Error('No se ve.')
  return medida
}

test('E2E el nombre manda a la izquierda, «Nunca contactado» en toda la tarjeta y «Primer contacto» ocupa su bloque', async ({
  page,
}, info) => {
  const lead = await leadDe(t, t.personas.berta, `Jerarquia ${info.project.name}`)
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  const bloque = tarjeta.locator('[data-urgencia="alta"]')
  const cuando = bloque.getByText('Nunca contactado', { exact: true })
  const boton = bloque.getByRole('button', { name: 'Primer contacto' })
  await expect(cuando).toBeVisible()
  await expect(bloque.getByText('sin seguimientos', { exact: true })).toBeVisible()
  await expect(bloque.getByText('Sin oportunidad', { exact: true })).toBeVisible()
  await expect(boton).toBeVisible()
  await capturar(page, info, 'jerarquia-sin-seguimientos')

  const todas = await letras(tarjeta)
  const delNombre = todas.find((l) => l.texto === lead.nombre)?.px ?? 0
  const delCuando = todas.find((l) => l.texto === 'Nunca contactado')?.px ?? 0
  for (const letra of todas.filter((l) => !l.derecha && l.texto !== lead.nombre)) {
    expect(letra.px, `«${letra.texto}» compite con el nombre`).toBeLessThan(delNombre)
  }
  for (const letra of todas.filter((l) => l.texto !== 'Nunca contactado')) {
    expect(letra.px, `«${letra.texto}» compite con el último contacto`).toBeLessThan(delCuando)
  }

  const [delBloque, delBoton, delTexto] = [
    await caja(bloque),
    await caja(boton),
    await caja(cuando),
  ]
  const aTodoElAncho = Math.abs(delBloque.width - 24 - delBoton.width) <= 1
  if (esMovil(page)) {
    // Apilada: lado a lado si caben; si no, el botón debajo y a todo el ancho.
    expect(delBoton.x >= delTexto.x + delTexto.width - 1 || aTodoElAncho).toBe(true)
  } else {
    expect(aTodoElAncho, 'el botón no ocupa el ancho del bloque').toBe(true)
    // Abajo del todo, con el relleno del bloque.
    expect(delBloque.y + delBloque.height - (delBoton.y + delBoton.height)).toBeLessThanOrEqual(13)
    // El texto grande, en dos líneas como mucho y sin meterse bajo el «⋯».
    const mas = await caja(tarjeta.getByRole('button', { name: `Más acciones de ${lead.nombre}` }))
    expect(delTexto.height).toBeLessThanOrEqual(delCuando * 1.25 * 2 + 1)
    const pisa = await cuando.evaluate(
      (el, desde) => {
        const rango = document.createRange()
        rango.selectNodeContents(el)
        return [...rango.getClientRects()].some((r) => r.right > desde.x && r.top < desde.y)
      },
      { x: mas.x, y: mas.y + mas.height },
    )
    expect(pisa, 'el texto grande queda bajo el «⋯»').toBe(false)
  }

  await page.emulateMedia({ colorScheme: 'dark' })
  await capturar(page, info, 'jerarquia-sin-seguimientos-oscuro')
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  await sinScrollHorizontal(page)
  // El texto grande se lee entero.
  expect(await cuando.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await tarjeta.evaluate((el) => {
    el.scrollIntoView()
  })
  await capturar(page, info, 'jerarquia-sin-seguimientos-200')
  await boton.scrollIntoViewIfNeeded()
  await capturar(page, info, 'jerarquia-sin-seguimientos-200-abajo')
})

test('E2E con un nombre largo, etiquetas, oportunidad o nada, todas las tarjetas miden lo mismo', async ({
  page,
}, info) => {
  const sufijo = info.project.name
  const vacia = await leadDe(t, t.personas.berta, `Medida A ${sufijo}`)
  const llena = await leadDe(t, t.personas.berta, `Medida B ${sufijo}`)
  const larga = await leadDe(
    t,
    t.personas.berta,
    `Medida C con un nombre bien largo que no entra ni de casualidad en una sola línea ${sufijo}`,
  )
  const reciente = await leadDe(t, t.personas.berta, `Medida D ${sufijo}`)
  await seguimientoHace({
    leadId: llena.id,
    quien: t.personas.berta,
    titulo: `Un título largo de lo que se habló, que tampoco entra en una línea ${sufijo}`,
    dias: 9,
  })
  await seguimientoHace({
    leadId: reciente.id,
    quien: t.personas.berta,
    titulo: `Confirmó ${sufijo}`,
    dias: 1,
  })
  await oportunidad(t.personas.berta, llena.id, { titulo: `Medida ${sufijo}` })
  for (const nombre of ['Contado', 'Urgente de verdad', 'Feria']) {
    const etiqueta = await crearEtiquetaDe(t.personas.berta, `${nombre} ${sufijo}`)
    await ponerEtiquetaDe(t.personas.berta, llena.id, etiqueta)
  }

  await entrar(page, t.personas.berta)
  await irALeads(page, `${conElLead('Medida')}${tarjetas}`)
  const de = (lead: { nombre: string }) =>
    page.locator('article').filter({ hasText: lead.nombre }).filter({ visible: true })
  await expect(de(llena).getByText('+1')).toBeVisible()
  await expect(de(llena).getByText('Hace 9 días', { exact: true })).toBeVisible()
  await expect(de(llena).locator('[data-urgencia="media"]')).toBeVisible()
  await expect(de(reciente).getByText('Ayer', { exact: true })).toBeVisible()
  const todasIguales = async () => {
    const altos = await Promise.all(
      [vacia, llena, larga, reciente].map(async (lead) => (await caja(de(lead))).height),
    )
    for (const alto of altos) expect(alto).toBe(altos[0])
  }
  await todasIguales()
  await capturar(page, info, 'jerarquia-mismo-alto')
  await de(llena).evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
  })
  await capturar(page, info, 'jerarquia-con-etiquetas')
  // En escritorio angosto siguen las dos partes, con las acciones del pie en su línea.
  if (!esMovil(page)) {
    const ancho = page.viewportSize()
    await page.setViewportSize({ width: 1180, height: 720 })
    await todasIguales()
    await sinScrollHorizontal(page)
    await capturar(page, info, 'jerarquia-escritorio-angosto')
    if (ancho) await page.setViewportSize(ancho)
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await capturar(page, info, 'jerarquia-mismo-alto-oscuro')
})

test('E2E anotar el primer contacto relee la tarjeta: cambia de urgencia sin saltar', async ({
  page,
}, info) => {
  const lead = await leadDe(t, t.personas.berta, `Jerarquia Anotar ${info.project.name}`)
  const tarjeta = await verLaTarjeta(page, t.personas.berta, lead)
  const antes = (await caja(tarjeta)).height
  await tarjeta.getByRole('button', { name: 'Primer contacto' }).click()
  const modal = modalDeSeguimiento(page, 'Anotar')
  await modal.getByLabel('Resumen').fill(`Primer llamado ${info.project.name}`)
  await modal.getByRole('button', { name: 'Guardar' }).click()
  await expect(modal).toBeHidden()
  await expect(tarjeta.locator('[data-urgencia="baja"]')).toBeVisible()
  await expect(tarjeta.getByText('Hoy', { exact: true })).toBeVisible()
  await expect(tarjeta.getByRole('button', { name: 'Nuevo seguimiento' })).toBeVisible()
  expect((await caja(tarjeta)).height).toBe(antes)
  await capturar(page, info, 'jerarquia-tras-anotar')
})
