import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { aLaVistaSinDesplazar, capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'

// «Agregar ítem» de `/repuestos/[id]` (`docs/UX.md` › «Repuestos: proyecto (estados propios)»): lo que sirve para seguir el pedido a la vista (taller, bodega, fecha de pedido, N.º de orden y tracking, todos opcionales), «Agregar y seguir» deja la descripción y el tracking vacíos con el foco en
// la descripción y conserva tipo, condición, vía, taller, bodega, fecha de pedido y N.º de orden; arriba dice cuántos van en la tanda. Sin descripción lo dice junto al campo; con algo escrito, cerrar pregunta; con 200 ítems «Agregar y seguir» se apaga con el aviso de tope.
test.describe.configure({ mode: 'serial' })

const TIPO = 'Alta tipo bomba'
const CONDICION = 'Alta condición usada'
const TALLER = 'Alta taller norte'
const BODEGA = 'Alta bodega central'
const VIA = 'Alta vía aérea'
const UNO = 'Faro alta uno'
const DOS = 'Faro alta dos'
const TRES = 'Faro alta tres'

let duena = ''
let etiqueta = ''
let etiquetaLlena = ''
let proyecto = ''
let proyectoLleno = ''

const catalogo = (clave: string, nombre: string) =>
  sql(
    `insert into repuestos_catalogos (catalogo, nombre) values (${literal(clave)}, ${literal(nombre)})`,
  )
const proyectoNuevo = (nombre: string) =>
  sql(
    `insert into repuestos_proyectos (vehiculo_etiqueta) values (${literal(nombre)}) returning id`,
  )
    .trim()
    .split('\n')[0] as string

function limpiar() {
  sql(
    `delete from repuestos_proyectos where vehiculo_etiqueta in (${literal(etiqueta)}, ${literal(etiquetaLlena)})`,
  )
  sql(
    `delete from repuestos_catalogos where nombre in (${[TIPO, CONDICION, TALLER, BODEGA, VIA].map(literal).join(', ')})`,
  )
}

test.beforeAll(async ({}, info) => {
  const nombre = info.project.name
  etiqueta = `Prueba alta ${nombre}`
  etiquetaLlena = `Prueba alta llena ${nombre}`
  limpiar()
  catalogo('tipo_pieza', TIPO)
  catalogo('condicion', CONDICION)
  catalogo('taller', TALLER)
  catalogo('bodega', BODEGA)
  catalogo('modo_transporte', VIA)
  proyecto = proyectoNuevo(etiqueta)
  proyectoLleno = proyectoNuevo(etiquetaLlena)
  sql(
    `insert into repuestos_items (proyecto_id, descripcion) select '${proyectoLleno}', 'Ítem de relleno ' || g from generate_series(1, 199) g`,
  )
  await borrarPersonasDePrueba()
  duena = correoDePrueba(`duena-alta-${nombre}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Alta Altamirano' })
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
})

test('E2E agrega tres ítems seguidos conservando taller, bodega y N.º de orden y vaciando el tracking; el contador dice 3 y la lista los muestra', async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  await page.getByRole('button', { name: 'Agregar ítem', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Agregar ítems' })
  const descripcion = drawer.getByLabel('Descripción', { exact: true })
  await expect(descripcion).toBeFocused()
  await expect(drawer.getByText('Lo demás se completa en el ítem.')).toBeVisible()
  await capturar(page, info, 'alta-vacia')
  const alto = (await descripcion.boundingBox())?.y ?? 0

  // El primero, con cantidad, los datos comunes del pedido y su tracking.
  await descripcion.fill(UNO)
  await drawer.getByLabel('Cantidad', { exact: true }).fill('2')
  await drawer.getByLabel('Tipo de pieza', { exact: true }).selectOption({ label: TIPO })
  await drawer.getByLabel('Condición', { exact: true }).selectOption({ label: CONDICION })
  await drawer.getByLabel('Vía de transporte', { exact: true }).selectOption({ label: VIA })
  await drawer.getByLabel('Taller', { exact: true }).selectOption({ label: TALLER })
  await drawer.getByLabel('Bodega', { exact: true }).selectOption({ label: BODEGA })
  await drawer.getByLabel('N.º de orden', { exact: true }).fill('OC-77')
  await drawer.getByLabel('Tracking', { exact: true }).fill('TRK-0001')
  await drawer.getByRole('button', { name: 'Agregar y seguir', exact: true }).click()
  await expect(drawer.getByText('1 agregado en esta tanda')).toBeVisible()
  await expect(descripcion).toHaveValue('')
  await expect(descripcion).toBeFocused()
  await expect(drawer.getByLabel('Cantidad', { exact: true })).toHaveValue('1')
  await expect(drawer.getByLabel('Tipo de pieza', { exact: true })).toHaveValue(/.+/)
  await expect(drawer.getByLabel('Vía de transporte', { exact: true })).toHaveValue(/.+/)
  await expect(drawer.getByLabel('Taller', { exact: true })).toHaveValue(/.+/)
  await expect(drawer.getByLabel('Bodega', { exact: true })).toHaveValue(/.+/)
  await expect(drawer.getByLabel('N.º de orden', { exact: true })).toHaveValue('OC-77')
  await expect(drawer.getByLabel('Tracking', { exact: true })).toHaveValue('')
  // Nada baja al sumar el primero a la tanda (en el celular el formulario se desplaza: se vuelve arriba para medir lo mismo que al abrir).
  await descripcion.evaluate((campo) => {
    for (let padre = campo.parentElement; padre; padre = padre.parentElement) padre.scrollTop = 0
  })
  expect((await descripcion.boundingBox())?.y).toBe(alto)

  // El segundo con Ctrl+Enter, el tercero con el botón.
  await descripcion.fill(DOS)
  await descripcion.press('Control+Enter')
  await expect(drawer.getByText('2 agregados en esta tanda')).toBeVisible()
  await expect(descripcion).toHaveValue('')
  await descripcion.fill(TRES)
  await drawer.getByRole('button', { name: 'Agregar y seguir', exact: true }).click()
  await expect(drawer.getByText('3 agregados en esta tanda')).toBeVisible()
  await expect(drawer.getByText(`${TRES} · ${DOS} · ${UNO}`)).toBeVisible()
  await capturar(page, info, 'alta-tanda')

  // Sin nada escrito, cerrar no pregunta y la lista ya los muestra.
  await drawer.getByRole('button', { name: 'Listo', exact: true }).click()
  await expect(drawer).toBeHidden()
  await expect(page.locator('[data-tarjeta-de-item]')).toHaveCount(3)
  for (const nombre of [UNO, DOS, TRES]) {
    await expect(
      page.locator('[data-tarjeta-de-item]').getByText(nombre, { exact: true }),
    ).toBeVisible()
  }
  expect(
    sql(
      `select count(*) from repuestos_items i
       join repuestos_catalogos t on t.id = i.tipo_pieza_id and t.nombre = ${literal(TIPO)}
       join repuestos_catalogos p on p.id = i.taller_id and p.nombre = ${literal(TALLER)}
       join repuestos_catalogos b on b.id = i.bodega_id and b.nombre = ${literal(BODEGA)}
       where i.proyecto_id = '${proyecto}' and i.numero_de_orden = 'OC-77'`,
    ).trim(),
  ).toBe('3')
  // El tracking sólo lo tiene el primero: «Agregar y seguir» lo vacía.
  expect(
    sql(
      `select descripcion || ':' || coalesce(tracking, '') from repuestos_items where proyecto_id = '${proyecto}' and tracking is not null`,
    ).trim(),
  ).toBe(`${UNO}:TRK-0001`)
  expect(
    sql(
      `select cantidad from repuestos_items where proyecto_id = '${proyecto}' and descripcion = ${literal(UNO)}`,
    ).trim(),
  ).toBe('2')
})

test('E2E sin descripción el rechazo va junto al campo; con algo escrito, cerrar pregunta; al 200 % nada se desborda', async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  await page.getByRole('button', { name: 'Agregar ítem', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Agregar ítems' })
  const descripcion = drawer.getByLabel('Descripción', { exact: true })
  await drawer.getByRole('button', { name: 'Agregar ítem', exact: true }).click()
  await expect(drawer.getByText('Escribe qué repuesto es')).toBeVisible()
  await expect(descripcion).toHaveAttribute('aria-invalid', 'true')
  await expect(descripcion).toBeFocused()

  await descripcion.fill('Algo sin guardar')
  await expect(descripcion).not.toHaveAttribute('aria-invalid', 'true')
  await drawer.getByRole('button', { name: 'Listo', exact: true }).click()
  await expect(drawer.getByText('Tienes cambios sin guardar.')).toBeVisible()
  await drawer.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(descripcion).toHaveValue('Algo sin guardar')

  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  // La página de atrás puede desbordar por sí sola al 200 %; lo que se mide es el panel: ni él ni su cuerpo se desplazan de costado.
  const desbordan = await drawer.evaluate((panel) => {
    // El pie pegado se extiende sobre el relleno del cuerpo (`-mx-4`): se mide el panel y el cuerpo que se desplaza, no el formulario.
    const cuerpo = panel.querySelector('form')?.parentElement
    return [panel, cuerpo]
      .flatMap((e) => (e ? [e] : []))
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.tagName.toLowerCase())
  })
  expect(desbordan, 'se desplaza de costado al 200 %').toEqual([])
  await capturar(page, info, 'alta-200')
  await aLaVistaSinDesplazar(
    drawer.getByRole('button', { name: 'Agregar ítem', exact: true }),
    'Agregar ítem',
  )
  await page.evaluate(() => {
    document.documentElement.style.fontSize = ''
  })

  await drawer.getByRole('button', { name: 'Listo', exact: true }).click()
  await drawer.getByRole('button', { name: 'Descartar' }).click()
  await expect(drawer).toBeHidden()
})

test('E2E con 200 ítems «Agregar y seguir» se apaga con el aviso de tope', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyectoLleno}`)
  await page.getByRole('button', { name: 'Agregar ítem', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Agregar ítems' })
  await drawer.getByLabel('Descripción', { exact: true }).fill('El ítem 200')
  await drawer.getByRole('button', { name: 'Agregar y seguir', exact: true }).click()
  await expect(drawer.getByText('1 agregado en esta tanda')).toBeVisible()
  await expect(drawer.getByText('Este proyecto llegó a 200 ítems', { exact: false })).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Agregar y seguir', exact: true })).toBeDisabled()
  await expect(drawer.getByRole('button', { name: 'Agregar ítem', exact: true })).toBeDisabled()
})
