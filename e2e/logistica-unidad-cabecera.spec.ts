import { expect, test, type Page } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarFotosDe } from './soporte/fotos'
import { esMovil } from './soporte/inventario'
import { borrarMover, sembrarMover, type TerrenoDeMover } from './soporte/mover'
import { capturar } from './soporte/recorrido'
import { sinDesplazarLaPagina } from './soporte/unidad'
import { sembrarFotos } from './soporte/vehiculos-lista'

// La cabecera de la página de la unidad (`/logistica/vehiculo/<id>`, `docs/UX.md` › «Logística: estados propios» › «Cabecera»): sólo la portada, quieta; tocarla abre la ficha
// completa, como el resto de la cabecera. En dos columnas mide 100 px y la portada los llena; en una columna la portada es la chica.
test.describe.configure({ mode: 'serial' })

let proyecto = ''
let terreno: TerrenoDeMover
let duena = ''

test.beforeAll(async ({}, info) => {
  proyecto = info.project.name
  await borrarMover(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-cabecera-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dalia Cabecera' })
  terreno = await sembrarMover(proyecto)
})

test.afterAll(async () => {
  await borrarFotosDe([terreno.enB.id])
  await borrarMover(proyecto)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const laCabecera = (page: Page) => page.locator('[data-slot="cabecera-de-la-unidad"]')
const laPortada = (page: Page) => laCabecera(page).locator('[data-slot="portada-de-la-unidad"]')
const laFicha = (page: Page) => page.getByRole('dialog', { name: terreno.enB.titulo })

async function abrirLaUnidad(page: Page) {
  await page.goto(`/logistica/vehiculo/${terreno.enB.id}`)
  await expect(laPortada(page)).toBeVisible()
  // El toque que abre la ficha llega aparte, tras su `Suspense`.
  await expect(
    laCabecera(page).getByRole('button', { name: `Ver la ficha de ${terreno.enB.titulo}` }),
  ).toBeVisible()
}

// Toca el centro de la portada (por coordenadas: quien recibe el clic es el toque de la cabecera) y comprueba que abre la ficha, no el visor.
async function tocarLaPortada(page: Page, medida: readonly [number, number]) {
  const caja = await laPortada(page).boundingBox()
  if (!caja) throw new Error('la portada no se dibujó')
  expect([Math.round(caja.width), Math.round(caja.height)]).toEqual(medida)
  const flechas = laCabecera(page).getByRole('button', { name: /Foto (anterior|siguiente)/ })
  await expect(flechas).toHaveCount(0)
  await expect(laPortada(page).getByRole('button')).toHaveCount(0)
  await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2)
  await expect(page).toHaveURL(/[?&]ver=ficha/)
  await expect(laFicha(page)).toBeVisible()
  await expect(page.locator('[data-visor-de-imagenes]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(laFicha(page)).toBeHidden()
}

test('E2E cabecera de la unidad · tocar la portada, con fotos o sin ellas, abre la ficha completa', async ({
  page,
}, info) => {
  const medida = esMovil(page) ? ([80, 60] as const) : ([108, 81] as const)
  await entrar(page, duena, { fresco: true })
  for (const conFotos of [false, true]) {
    if (conFotos) await sembrarFotos(terreno.enB.id, 2)
    await abrirLaUnidad(page)
    await expect(laPortada(page).locator('img')).toHaveCount(conFotos ? 1 : 0)
    await tocarLaPortada(page, medida)
  }
  await capturar(page, info, 'cabecera')
})

test('E2E escritorio · la cabecera mide 100 px, nada se sale de ella y la página no se desplaza', async ({
  page,
}) => {
  test.skip(esMovil(page), 'Escritorio: el alto fijo de la cabecera es de las dos columnas.')
  await entrar(page, duena, { fresco: true })
  for (const { width, height } of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize({ width, height })
    await abrirLaUnidad(page)
    const marco = await laCabecera(page).boundingBox()
    const titulo = await laCabecera(page).locator('h2').boundingBox()
    const origen = await laCabecera(page)
      .getByText(/Embarcado/)
      .boundingBox()
    if (!marco || !titulo || !origen) throw new Error('la cabecera no se dibujó')
    // Antes medía 80 px: 10 más arriba y 10 más abajo.
    expect(Math.abs(marco.height - 100), 'el alto de la cabecera').toBeLessThanOrEqual(1)
    expect(titulo.y).toBeGreaterThanOrEqual(marco.y)
    expect(origen.y + origen.height).toBeLessThanOrEqual(marco.y + marco.height)
    expect(await sinDesplazarLaPagina(page)).toBe(true)
  }
})
