import { expect, test, type Locator, type Page } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenesDeCotizar, crearOrigenDeCotizar } from './soporte/cotizar-formula'
import { publicarFormulaDeTresSumandos } from './soporte/diseno-editor'
import { disenoEnLaRejilla, PRECIO_A_LA_IZQUIERDA } from './soporte/hoja-en-rejilla'

// La tarjeta del vehículo como pieza de la hoja de cotizar (docs/GLOSARIO.md › «Lugar del vehículo»), en los dos proyectos: con la pieza en «Extras» (la segunda
// sección), a 1.920 px la tarjeta va en su pieza y el lugar suelto no se ve; a 412 px (la vista apilada) va suelta, primera y al ancho de las secciones, y la pieza no
// se ve. Al cambiar de ancho la tarjeta cambia de lugar sin volver a montarse (conserva una marca puesta en su nodo) y sin perder el foco.
let duena = ''
let origen = { id: '', nombre: '' }

// El diseño de la rejilla con «Extras» llevando la tarjeta del vehículo arriba, a todo su ancho, y «Aduana» debajo.
function disenoConElVehiculo() {
  const diseno = disenoEnLaRejilla(PRECIO_A_LA_IZQUIERDA)
  return {
    ...diseno,
    secciones: diseno.secciones.map((s) =>
      s.id === 'extras'
        ? {
            ...s,
            items: [
              { tipo: 'vehiculo', ancho: 12, posicion: { columna: 1, fila: 1 } },
              ...s.items.map((i) => ({ ...i, posicion: { columna: 1, fila: 2 } })),
            ],
          }
        : s,
    ),
  }
}

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-pieza-vehiculo-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Pía Pieza' })
  origen = await crearOrigenDeCotizar(proyecto, 'pvehiculo', false)
  publicarFormulaDeTresSumandos(origen.id, disenoConElVehiculo())
})

test.afterAll(async () => {
  borrarOrigenesDeCotizar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const ESCRITORIO = { width: 1920, height: 1080 }
const CELULAR = { width: 412, height: 915 }

const tarjeta = (page: Page) => page.locator('[data-hoja] [data-tarjeta-del-vehiculo]')
const pieza = (page: Page) =>
  page.locator('[data-secciones] [data-seccion="extras"] [data-pieza-del-vehiculo]')
const suelto = (page: Page) => page.locator('[data-hoja] [data-vehiculo-suelto]')
const caja = async (lugar: Locator) => {
  const c = await lugar.boundingBox()
  expect(c, 'sin caja').not.toBeNull()
  return c ?? { x: 0, y: 0, width: 0, height: 0 }
}

test('E2E la tarjeta del vehículo va en su pieza a 1.920 px y suelta y primera a 412 px, sin volver a montarse ni perder el foco', async ({
  page,
}) => {
  await page.setViewportSize(ESCRITORIO)
  await entrar(page, duena, { fresco: true })
  await page.goto(`/cotizaciones/nuevo?origen=${origen.id}`)
  await expect(pieza(page).locator('[data-barra-del-vehiculo]')).toBeVisible()
  await expect(suelto(page)).toBeHidden()
  await expect(tarjeta(page)).toHaveCount(1)
  // La marca en el nodo de la tarjeta: si se volviera a montar, se perdería.
  await tarjeta(page).evaluate((e) => {
    e.setAttribute('data-marca', '')
  })
  const barra = page.locator('[data-barra-del-vehiculo]')
  await barra.focus()

  await page.setViewportSize(CELULAR)
  await expect(suelto(page).locator('[data-tarjeta-del-vehiculo][data-marca]')).toBeVisible()
  await expect(pieza(page)).toBeHidden()
  await expect(barra).toBeFocused()
  // Primera y al ancho de las secciones: arriba de su rejilla, con su mismo ancho.
  const enElCelular = await caja(tarjeta(page))
  const rejilla = await caja(page.locator('[data-vehiculo-suelto] + div'))
  expect(enElCelular.y + enElCelular.height).toBeLessThanOrEqual(rejilla.y + 1)
  expect(Math.abs(enElCelular.width - rejilla.width)).toBeLessThanOrEqual(2)

  await page.setViewportSize(ESCRITORIO)
  await expect(pieza(page).locator('[data-tarjeta-del-vehiculo][data-marca]')).toBeVisible()
  await expect(suelto(page)).toBeHidden()
  await expect(barra).toBeFocused()
})
