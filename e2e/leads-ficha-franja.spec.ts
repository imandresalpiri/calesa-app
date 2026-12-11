import { expect, test, type Locator } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { esMovil } from './soporte/inventario'
import {
  cabeceraDeLaFicha,
  esperarFichaHidratada,
  irAFicha,
  nuevoLead,
  tituloDeLaFicha,
  type LeadDePrueba,
} from './soporte/leads-ficha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import { limpiarListado, prepararListado, type TerrenoDelListado } from './soporte/leads-listado'
import { marcasEnLaBase, ponerMarcaDe } from './soporte/leads-marcas'

// La franja de la ficha del lead (`docs/UX.md` › «Leads: ficha (estados propios)»): el tipo, el número y el origen arriba del nombre; favorito, tachar y
// el «⋯» a la derecha, en ese orden, y las marcas son las mismas privadas de la lista.
test.describe.configure({ mode: 'serial' })

let t: TerrenoDelListado
let lead: LeadDePrueba

test.beforeAll(async ({}, info) => {
  t = await prepararListado(`${info.project.name}-franja`)
  lead = await nuevoLead({
    corto: `Franja ${info.project.name}`,
    telefono: completoCon(t, nacional()),
    deQuien: t.personas.duena,
  })
})

test.afterAll(async () => {
  await limpiarListado(t)
})

test('la franja: tipo, número y origen arriba del nombre; favorito, tachar y «⋯» a la derecha, y marcan lo mismo que la tarjeta de la lista', async ({
  page,
}) => {
  await entrar(page, t.personas.duena)
  await irAFicha(page, lead.id)
  await esperarFichaHidratada(page)
  const franja = cabeceraDeLaFicha(page)
  const caja = async (localizador: Locator) => {
    const medida = await localizador.boundingBox()
    if (!medida) {
      throw new Error('sin caja')
    }
    return medida
  }
  const nombre = await caja(tituloDeLaFicha(page, lead.nombre))
  for (const dato of [
    franja.getByTitle('Prospecto', { exact: true }),
    franja.locator('[data-numero="propio"]'),
    franja.locator('[data-linea-de-arriba] > :last-child'),
  ]) {
    const { y, height } = await caja(dato)
    expect(y + height).toBeLessThanOrEqual(nombre.y + 1)
  }
  const favorito = franja.getByRole('button', { name: 'Marcar como favorito' })
  const tachar = franja.getByRole('button', { name: 'Tachar este lead' })
  const menu = franja.getByRole('button', { name: `Más acciones de ${lead.nombre}` })
  const [a, b, c] = [await caja(favorito), await caja(tachar), await caja(menu)]
  expect(a.x).toBeGreaterThan(nombre.x)
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1)
  expect(b.x + b.width).toBeLessThanOrEqual(c.x + 1)
  if (esMovil(page)) {
    for (const boton of [a, b, c]) {
      expect(boton.width).toBeGreaterThanOrEqual(44)
      expect(boton.height).toBeGreaterThanOrEqual(44)
    }
  }

  // Sin búsqueda: buscando, la lista no esconde los tachados.
  const enFavoritos = '/leads?favoritos=si'
  const enLaLista = page.locator('tr, article').filter({ hasText: lead.nombre, visible: true })
  await expect(favorito).toHaveAttribute('aria-pressed', 'false')
  await favorito.click()
  await expect(favorito).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.duena)).favorito)
    .toBe(true)
  await page.goto(enFavoritos)
  await expect(enLaLista.first()).toBeVisible()

  await irAFicha(page, lead.id)
  await esperarFichaHidratada(page)
  await tachar.click()
  await expect(tachar).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(async () => (await marcasEnLaBase(lead.id, t.personas.duena)).tachado)
    .toBe(true)
  await page.goto(enFavoritos)
  await expect(page.getByText(/oculto porque lo tachaste/).first()).toBeVisible()
  await expect(enLaLista).toHaveCount(0)
  // Las marcas se quitan: las pruebas que siguen usan el mismo lead.
  await ponerMarcaDe(t.personas.duena, lead.id, 'favorito', false)
  await ponerMarcaDe(t.personas.duena, lead.id, 'tachado', false)
})
