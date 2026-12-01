import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import {
  borrarVehiculosPorTitulo,
  capasConDatos,
  crearVehiculoConVin,
  imagenesDelLienzo,
  textosDelLienzo,
} from './soporte/artes-con-datos'
import {
  abrirElEditorDeArtes,
  borrarPlantillasDeArte,
  sembrarPlantillaDeArte,
  subastaDeLaSemilla,
} from './soporte/artes-editor'
import { idDePersona } from './soporte/cotizaciones-sembradas'
import { borrarFotosDe } from './soporte/fotos'
import { expect, test, type Page } from './soporte/prueba'
import { literal, sql } from './soporte/sql'
import { sembrarFotos } from './soporte/vehiculos-lista'

// «Agregar» y «Textos» del editor de artes con muchos datos (docs/UX.md › «Artes»): un solo «Texto con datos» con su buscador (de a 50, la ficha de la
// subasta de la semilla es larga) y las fotos 1 a 5 del vehículo; «Textos» con el selector, la vista previa y el editor a la vista a 1440 × 900.
test.describe.configure({ mode: 'serial' })
test.use({ viewport: { width: 1440, height: 900 } })

const nombreDe = (proyecto: string) => `E2E Arte agregar ${proyecto}`

let duena = ''
let plantilla = ''
let origen = { id: '', nombre: '' }
let conFotos = { id: '', titulo: '' }

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarPlantillasDeArte(nombreDe(proyecto))
  await borrarPersonasDePrueba()
  origen = {
    id: subastaDeLaSemilla(),
    nombre: sql("select nombre from public.origenes where clave = 'subasta_usa'"),
  }
  conFotos = { id: '', titulo: `Hilux Seis Fotos ${proyecto}` }
  borrarVehiculosPorTitulo([conFotos.titulo])
  duena = correoDePrueba(`duena-arte-agregar-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dalia Agregar' })
  conFotos.id = crearVehiculoConVin(origen.id, conFotos.titulo, '1HGBH41JXMN109186')
  await sembrarFotos(conFotos.id, 6)
  plantilla = sembrarPlantillaDeArte({
    nombre: nombreDe(proyecto),
    autorId: idDePersona(duena),
    capas: capasConDatos('{vehiculo}\nVIN: {vin}'),
  })
})

test.afterAll(async ({}, info) => {
  await borrarFotosDe([conFotos.id])
  borrarVehiculosPorTitulo([conFotos.titulo])
  borrarPlantillasDeArte(nombreDe(info.project.name))
  await borrarPersonasDePrueba()
})

const disparador = (page: Page) => page.locator('[data-vehiculo-de-ejemplo-disparador]')

async function elegirVehiculo(page: Page) {
  await disparador(page).click()
  const popover = page.getByRole('dialog', { name: 'Vehículo de ejemplo' })
  await expect(popover).toBeVisible()
  await popover.getByLabel(`Buscar en ${origen.nombre}`).fill(conFotos.titulo)
  await popover.locator(`[data-vehiculo-de-ejemplo="${conFotos.id}"]`).click()
  await expect(disparador(page)).toContainText(`Vehículo de ejemplo: ${conFotos.titulo}`)
  await expect(popover.getByText('Leyendo el vehículo…')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(popover).toBeHidden()
}

// El selector «Texto base de <origen> | Mensaje del portal»: un control segmentado, el otro texto queda escondido.
async function elegirElTexto(page: Page, nombre: string) {
  await page.locator('label', { hasText: nombre }).click()
  await expect(page.getByRole('radio', { name: nombre })).toBeChecked()
}

test('E2E «Agregar» ofrece un solo «Texto con datos» con su buscador y las fotos 1 a 5 del vehículo', async ({
  page,
}) => {
  await entrar(page, duena)
  await abrirElEditorDeArtes(page, plantilla)
  const agregar = page.getByRole('tabpanel', { name: 'Agregar', exact: true })

  // Un solo elemento, no uno por dato: el buscador agrupa, filtra y, sin coincidencias, lo dice.
  await expect(agregar.getByRole('button', { name: 'Insertar Año ({anio})' })).toHaveCount(0)
  await agregar.getByRole('button', { name: /^Texto con datos/ }).click()
  const buscador = page.getByRole('combobox', { name: 'Texto con datos' })
  await expect(buscador).toBeFocused()
  await expect(page.locator('[cmdk-group-heading]', { hasText: 'Vehículo' })).toBeVisible()
  // De a 50 con «Ver más»: la ficha del origen es larga y la lista nunca se dibuja entera.
  await expect(page.getByRole('option', { name: 'Ver más' })).toBeVisible()
  expect(await page.getByRole('option').count()).toBeLessThanOrEqual(51)
  await buscador.fill('empresa')
  await expect(page.locator('[cmdk-group-heading]', { hasText: 'Empresa' })).toBeVisible()
  await buscador.fill('zzzz')
  await expect(page.getByText('Sin datos que coincidan')).toBeVisible()
  await buscador.fill('ano')
  await page.getByRole('option', { name: /^Año/ }).click()
  await expect(buscador).toBeHidden()
  await expect.poll(() => textosDelLienzo(page)).toContain('2021')

  // Con teclado: flechas y Enter.
  await agregar.getByRole('button', { name: /^Texto con datos/ }).click()
  await page.getByRole('combobox', { name: 'Texto con datos' }).fill('color')
  await page.keyboard.press('Enter')
  await expect.poll(() => textosDelLienzo(page)).toContain('Blanco')

  // Un vehículo con seis fotos: la 5 entra con su archivo y no hay «Foto 6».
  await elegirVehiculo(page)
  const foto5 = sql(
    `select id from public.vehiculos_imagenes where vehiculo_id = ${literal(conFotos.id)}::uuid
       order by es_portada desc, orden offset 4 limit 1`,
  )
  await expect(agregar.getByRole('button', { name: 'Agregar «Foto 5»' })).toBeVisible()
  await expect(agregar.getByRole('button', { name: 'Agregar «Foto 6»' })).toHaveCount(0)
  await agregar.getByRole('button', { name: 'Agregar «Foto 5»' }).click()
  await expect.poll(() => imagenesDelLienzo(page)).toContain(`/artes/fotos/${conFotos.id}/${foto5}`)
})

// En «Textos», a 1440 × 900, la vista previa y el editor entran sin desplazar la pestaña.
test.describe('«Textos» a 1440 × 900', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('E2E «Textos» muestra la vista previa y el editor a la vista, con el buscador de datos, y cambia al mensaje del portal', async ({
    page,
  }) => {
    await entrar(page, duena)
    await abrirElEditorDeArtes(page, plantilla)
    await elegirVehiculo(page)
    await page.getByRole('tab', { name: 'Textos', exact: true }).click()
    const panel = page.getByRole('tabpanel', { name: 'Textos', exact: true })
    const sinDesplazar = async () => {
      expect(await panel.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0)
    }

    const base = page.getByRole('region', { name: `Texto base de ${origen.nombre}` })
    await expect(base.getByLabel('Texto al compartir')).toBeInViewport({ ratio: 1 })
    await expect(
      base.getByRole('group', { name: `Vista previa con ${conFotos.titulo}` }),
    ).toBeInViewport({ ratio: 1 })
    await sinDesplazar()

    // Insertar un dato desde el buscador: queda en el cursor, con el foco en el campo.
    await base.getByLabel('Texto al compartir').fill('Año: ')
    await base.getByRole('button', { name: /^Insertar un dato/ }).click()
    await page.getByRole('combobox', { name: 'Insertar un dato' }).fill('ano')
    await page.getByRole('option', { name: /^Año/ }).click()
    await expect(base.getByLabel('Texto al compartir')).toHaveValue('Año: {anio}')
    await expect(base.getByLabel('Texto al compartir')).toBeFocused()
    await sinDesplazar()

    // El mensaje del portal, en el mismo lugar.
    await elegirElTexto(page, 'Mensaje del portal')
    const portal = page.getByRole('region', { name: 'Mensaje del portal', exact: true })
    await expect(portal.getByLabel('Texto para WhatsApp')).toBeInViewport({ ratio: 1 })
    await expect(portal.getByRole('group', { name: 'Vista previa' })).toBeInViewport({ ratio: 1 })
    await expect(base).toBeHidden()
    await sinDesplazar()
    await elegirElTexto(page, `Texto base de ${origen.nombre}`)
    await expect(base.getByLabel('Texto al compartir')).toHaveValue('Año: {anio}')
  })
})
