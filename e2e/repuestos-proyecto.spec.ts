import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  admin,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
  PREFIJO_ROL_E2E,
} from './soporte/base'
import { crearVehiculoDePrueba } from './soporte/cotizar-guardada'
import { faseDeRepuestosDe } from './soporte/flujo-de-repuestos'
import { fotos } from './soporte/fotos'
import { borrarOrigenes, crearOrigenDePrueba } from './soporte/origenes'
import {
  abrirItem,
  accionDelItem,
  accionDelProyecto,
  agregarItems,
  tarjetaDe,
} from './soporte/repuestos-tarjetas'
import { literal, sql } from './soporte/sql'
import { borrarVehiculosDe } from './soporte/vehiculos'

// `/repuestos/[id]` (8.09-2): la dueña crea un proyecto externo, cae en su detalle, agrega dos ítems sólo con el teclado, pone un precio, recarga y siguen; cierra el proyecto (la hoja queda de lectura) y
// lo reabre; elimina un ítem con su confirmación. Quien sólo ve repuestos ve la hoja sin celdas editables, sin fila nueva y sin «Eliminar». Un cambio ajeno del ítem sale como conflicto y no se pisa. El
// caso de la ficha del vehículo lo suma 8.09-4. Las imágenes del ítem (8.09-3): sube dos, recarga y siguen, quita una con «Deshacer», quita otra y su objeto queda en la cola de limpieza; quien sólo ve las ve sin
// zona ni «Quitar». El proyecto de un vehículo se mueve por el flujo de repuestos de su origen; con el origen apagado no se crea otro y el motivo lo dice. El spec limpia lo que crea por su etiqueta, borra
// los objetos que subió y su origen.
test.describe.configure({ mode: 'serial' })

const ETIQUETA = 'E2E Hoja de repuestos'
const limpiar = () => {
  sql(`delete from repuestos_proyectos where vehiculo_etiqueta like 'E2E%'`)
}
let duena = ''
let lectora = ''
let proyecto = ''
let itemConImagenes = ''
let claveDelOrigen = ''

// Los proyectos de sus vehículos sostienen al origen: primero ellos.
async function borrarElOrigen() {
  const clave = `e2e_${claveDelOrigen}`
  sql(
    `delete from repuestos_proyectos where vehiculo_id in (select v.id from vehiculos v join origenes o on o.id = v.origen_id where o.clave = ${literal(clave)})`,
  )
  await borrarVehiculosDe([clave])
  await borrarOrigenes([clave])
}

// Lo que el spec subió al bucket `repuestos` (nadie lo borra desde la app: borrar la fila lo encola) y lo que quedó en la cola.
async function borrarImagenesDePrueba(itemId: string) {
  if (itemId === '') return
  const { data } = await admin().storage.from('repuestos').list(itemId, { limit: 20 })
  const rutas = (data ?? []).map((objeto) => `${itemId}/${objeto.name}`)
  if (rutas.length > 0) await admin().storage.from('repuestos').remove(rutas)
  await admin()
    .from('cola_gc_storage')
    .delete()
    .eq('bucket', 'repuestos')
    .like('ruta', `${itemId}/%`)
}

test.beforeAll(async ({}, info) => {
  const nombre = info.project.name
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-hoja-${nombre}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Hoja' })
  lectora = correoDePrueba(`lectora-hoja-${nombre}`)
  await crearPersona({
    email: lectora,
    contrasena: CONTRASENA,
    nombre: 'Lola Hoja',
    invitada: true,
  })
  await darRolDePrueba({
    email: lectora,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}Ve repuestos hoja ${nombre}`,
      clave: `e2e_ve_repuestos_hoja_${nombre}`,
    },
    permisos: ['repuestos.ver'],
  })
  limpiar()
  claveDelOrigen = `hoja_repuestos_${nombre}`
  await borrarElOrigen()
})

test.afterAll(async () => {
  limpiar()
  await borrarElOrigen()
  await borrarImagenesDePrueba(itemConImagenes)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const FARO = 'Faro izquierdo'
const PARACHOQUES = 'Parachoques delantero'

test('la dueña crea un proyecto, carga dos ítems con el teclado en «Agregar ítem», cambia un precio y todo sigue tras recargar', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  const dialogo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  await dialogo.getByLabel('Vehículo', { exact: true }).fill(ETIQUETA)
  await dialogo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  proyecto = new URL(page.url()).pathname.split('/').pop() ?? ''
  await expect(page.getByRole('heading', { name: /^Proyecto #\d+$/ })).toBeVisible()
  await expect(page.getByText('Este proyecto todavía no tiene ítems.')).toBeVisible()

  // Dos ítems en «Agregar ítem»: «Agregar y seguir» con el primero y «Agregar ítem» con el segundo (cierra).
  const agregar = await agregarItems(page, [FARO, PARACHOQUES])
  await expect(agregar).toBeHidden()
  await expect(tarjetaDe(page, FARO)).toBeVisible()
  await expect(tarjetaDe(page, PARACHOQUES)).toBeVisible()

  // Un precio con el teclado: «Cantidades y precios» se edita en su modal, desde el «⋯» del panel; en la celda del precio se tipea y Enter confirma; el ítem queda con la moneda de la empresa.
  const drawer = await abrirItem(page, FARO)
  await drawer.getByRole('button', { name: 'Más acciones de Repuesto' }).click()
  await page.getByRole('menuitem', { name: 'Editar cantidades y precios…' }).click()
  const modal = page.getByRole('dialog', { name: 'Cantidades y precios' })
  const precio = modal.getByRole('group', { name: 'Precio al cliente' })
  await precio.locator('[data-parada="0"]').focus()
  await page.keyboard.type('1250')
  await page.keyboard.press('Enter')
  await expect(precio).toContainText(/1\.?250/)
  await expect(modal.getByLabel(`Moneda del ítem ${FARO}`)).not.toHaveValue('')
  await modal.getByRole('button', { name: 'Listo' }).click()
  await expect(modal).toBeHidden()

  // Recarga: el precio sigue (el drawer sigue abierto: `?item=`) y, al cerrarlo, los dos ítems: detrás del drawer modal las tarjetas no se buscan por rol.
  await page.reload()
  const recargado = page.getByRole('dialog', { name: FARO, exact: true })
  await expect(recargado.getByRole('region', { name: 'Datos del pedido' })).toContainText(/1\.?250/)
  await page.keyboard.press('Escape')
  await expect(recargado).toBeHidden()
  await expect(tarjetaDe(page, PARACHOQUES)).toBeVisible()
})

test('cerrar el proyecto deja la hoja de lectura, reabrir la devuelve y un ítem se elimina con su confirmación', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  await accionDelProyecto(page, 'Cerrar proyecto')
  await expect(
    page.getByText('El proyecto está cerrado: reábrelo para editar los ítems.'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Agregar ítem', exact: true })).toHaveCount(0)
  await expect(tarjetaDe(page, FARO)).toBeVisible()
  const cerrada = await abrirItem(page, FARO)
  await expect(cerrada.getByRole('button', { name: /^Editar / })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(cerrada).toBeHidden()

  await accionDelProyecto(page, 'Reabrir proyecto')
  const abierta = await abrirItem(page, FARO)
  await expect(abierta.getByRole('button', { name: 'Más acciones de Repuesto' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(abierta).toBeHidden()

  await accionDelItem(page, PARACHOQUES, 'Eliminar')
  const confirmar = page.getByRole('dialog', { name: `Eliminar el ítem «${PARACHOQUES}»` })
  await expect(confirmar).toBeVisible()
  await confirmar.getByRole('button', { name: 'Eliminar' }).click()
  await expect(tarjetaDe(page, PARACHOQUES)).toHaveCount(0)
  await expect(tarjetaDe(page, FARO)).toBeVisible()
})

test('quien sólo ve repuestos ve la hoja sin celdas editables, sin fila nueva y sin eliminar', async ({
  page,
}) => {
  await entrar(page, lectora, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  await expect(tarjetaDe(page, FARO)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Agregar ítem', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Más acciones de Proyecto #\d+$/ })).toHaveCount(0)
  const drawer = await abrirItem(page, FARO)
  await expect(drawer.getByRole('button', { name: /^Editar / })).toHaveCount(0)
  await expect(drawer.locator('[data-xcell]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await page.getByRole('button', { name: `Más acciones de ${FARO}`, exact: true }).click()
  await expect(page.getByRole('menuitem', { name: 'Imágenes', exact: true })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Eliminar', exact: true })).toHaveCount(0)
})

test('si otra persona cambia el ítem, guardar otra celda sale como conflicto y no pisa; recargar trae lo nuevo', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  const drawer = await abrirItem(page, FARO)
  await drawer.getByRole('button', { name: 'Más acciones de Repuesto' }).click()
  await page.getByRole('menuitem', { name: 'Editar qué es…' }).click()
  const modal = page.getByRole('dialog', { name: 'Qué es' })
  const descripcion = modal.getByLabel(`Descripción del ítem ${FARO}`)
  await expect(descripcion).toBeVisible()
  sql(
    `update repuestos_items set precio_cliente = 99 where proyecto_id = '${proyecto}' and descripcion = '${FARO}' and eliminado_en is null`,
  )
  await descripcion.fill(`${FARO} derecho`)
  await descripcion.press('Enter')
  await expect(
    modal.getByText('Otra persona cambió este ítem. Recarga para ver lo nuevo.'),
  ).toBeVisible()
  await modal.getByRole('button', { name: 'Recargar', exact: true }).click()
  // El aviso se va cuando las filas nuevas llegaron: cerrar antes descartaba el refresco en vuelo y el panel se quedaba con el precio viejo.
  await expect(
    modal.getByText('Otra persona cambió este ítem. Recarga para ver lo nuevo.'),
  ).toBeHidden()
  await expect(modal.getByLabel(`Descripción del ítem ${FARO}`)).toBeVisible()
  await modal.getByRole('button', { name: 'Listo' }).click()
  await expect(modal).toBeHidden()
  await expect(drawer.getByRole('region', { name: 'Datos del pedido' })).toContainText(/99/)
})

test('las imágenes de un ítem: sube dos, siguen tras recargar, quita una con «Deshacer» y quita otra que queda en la cola', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}`)
  itemConImagenes = sql(
    `select id from repuestos_items where proyecto_id = '${proyecto}' and descripcion = '${FARO}' and eliminado_en is null`,
  )
  await accionDelItem(page, FARO, 'Imágenes')
  const panel = page.getByRole('dialog', { name: `Imágenes de «${FARO}»` })
  await expect(panel.getByText('0 de 8 imágenes')).toBeVisible()
  await expect(panel.getByText('Este ítem aún no tiene imágenes')).toBeVisible()

  // Elegir sube al momento: dos imágenes distintas, achicadas y nombradas por su hash.
  await panel.locator('input[type="file"]').first().setInputFiles(fotos(1, 2))
  await expect(panel.getByText('2 de 8 imágenes')).toBeVisible()
  await expect(
    panel.getByRole('list', { name: `Imágenes de «${FARO}»` }).getByRole('img'),
  ).toHaveCount(2)

  // Recargar con el panel abierto: siguen.
  await page.reload()
  const recargado = page.getByRole('dialog', { name: `Imágenes de «${FARO}»` })
  await expect(recargado.getByText('2 de 8 imágenes')).toBeVisible()

  // Quitar y «Deshacer»: vuelve (queda al final).
  await recargado.getByRole('button', { name: `Quitar la imagen 1 de «${FARO}»` }).click()
  await expect(recargado.getByText('1 de 8 imágenes')).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(recargado.getByText('2 de 8 imágenes')).toBeVisible()
  expect(
    sql(
      `select count(*) from cola_gc_storage where bucket = 'repuestos' and ruta like '${itemConImagenes}/%' and reclamado_en is null`,
    ),
  ).toBe('0')

  // Quitar sin deshacer: el objeto queda en la cola de limpieza (no se borra desde la app).
  await recargado.getByRole('button', { name: `Quitar la imagen 1 de «${FARO}»` }).click()
  await expect(recargado.getByText('1 de 8 imágenes')).toBeVisible()
  await expect
    .poll(() =>
      sql(
        `select count(*) from cola_gc_storage where bucket = 'repuestos' and ruta like '${itemConImagenes}/%' and reclamado_en is null`,
      ),
    )
    .toBe('1')
})

test('quien sólo ve repuestos ve las imágenes del ítem sin zona para subir ni «Quitar»', async ({
  page,
}) => {
  await entrar(page, lectora, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?panel=imagenes&item=${itemConImagenes}`)
  const panel = page.getByRole('dialog', { name: `Imágenes de «${FARO}»` })
  await expect(panel.getByText('1 de 8 imágenes')).toBeVisible()
  await expect(panel.getByText('Sólo puedes ver las imágenes de este ítem.')).toBeVisible()
  await expect(
    panel.getByRole('list', { name: `Imágenes de «${FARO}»` }).getByRole('img'),
  ).toHaveCount(1)
  await expect(panel.getByRole('button', { name: /^Quitar la imagen/ })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Elegir imágenes' })).toHaveCount(0)
})

test('el proyecto de un vehículo se mueve por el flujo de su origen; con el origen apagado no se crea otro y lo dice', async ({
  page,
}) => {
  const COMPRADO = 'E2E Comprado en este origen'
  const RETROVISOR = 'Retrovisor'
  const origen = await crearOrigenDePrueba(`E2E ${claveDelOrigen}`, claveDelOrigen, {
    usaRepuestos: true,
  })
  const comprado = faseDeRepuestosDe(origen.id, 'Comprado')
  sql(`update fases set nombre = ${literal(COMPRADO)} where id = '${comprado}'`)
  const conProyecto = crearVehiculoDePrueba(origen.id, 'E2E Hoja con proyecto')
  const sinProyecto = crearVehiculoDePrueba(origen.id, 'E2E Hoja sin proyecto')

  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos?panel=nuevo-proyecto&vehiculo=${conProyecto}`)
  const nuevo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  const delVehiculo = new URL(page.url()).pathname.split('/').pop() ?? ''

  // Los pasos son los de ese origen, y el ítem pasa a una fase que sólo tiene él.
  await agregarItems(page, [RETROVISOR])
  await expect(page.locator(`[data-paso="${comprado}"]`)).toContainText(COMPRADO)
  sql(
    `update repuestos_items set precio_cliente = 50, moneda = 'USD' where proyecto_id = '${delVehiculo}'`,
  )
  await page.reload()
  await tarjetaDe(page, RETROVISOR)
    .getByRole('button', { name: `Comprar · ${RETROVISOR}` })
    .click()
  // El modal de mover se abre solo sobre el panel.
  await page
    .getByRole('dialog', { name: `Mover a «${COMPRADO}»` })
    .getByRole('button', { name: 'Comprar', exact: true })
    .click()
  await expect(page.getByText(`${RETROVISOR} pasó a «${COMPRADO}».`)).toBeVisible()
  expect(sql(`select fase_id from repuestos_items where proyecto_id = '${delVehiculo}'`)).toBe(
    comprado,
  )

  // Apagado: el proyecto abierto se sigue viendo, y el otro vehículo no puede tener uno: el motivo va junto al vehículo, con su salida.
  sql(`update origenes set usa_repuestos = false where id = '${origen.id}'`)
  await page.goto(`/repuestos/${delVehiculo}`)
  await expect(tarjetaDe(page, RETROVISOR)).toBeVisible()
  await page.goto(`/repuestos?panel=nuevo-proyecto&vehiculo=${sinProyecto}`)
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(
    nuevo.getByText(
      `«${origen.nombre}» no usa repuestos: no se puede crear un proyecto para sus vehículos.`,
    ),
  ).toBeVisible()
  expect(sql(`select count(*) from repuestos_proyectos where vehiculo_id = '${sinProyecto}'`)).toBe(
    '0',
  )
  await nuevo.getByRole('button', { name: 'Configurar repuestos' }).click()
  await expect(page).toHaveURL(`/configuracion/origenes/${origen.id}/fases?flujo=repuestos`)
  await expect(page.getByRole('switch', { name: 'Usa repuestos' })).not.toBeChecked()
})
