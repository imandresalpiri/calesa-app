import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
  PREFIJO_ROL_E2E,
} from './soporte/base'
import { literal, sql } from './soporte/sql'
import { formatearMonto } from '../src/shared/lib/formato'

// La pestaña «Cotizaciones» de `/repuestos/[id]` y la hoja en sólo lectura (8.12-3): la dueña abre la pestaña vacía, crea una cotización (va directo a su hoja,
// «Borrador», sin líneas), vuelve y la ve en la lista «Sin total» (nulo no es 0); una segunda «Nueva cotización» crea otra (el id del intento se renovó). Con
// dos líneas y el total sembrados por SQL y la cotización aceptada (una borrador es editable desde 8.12-4, D53), la hoja muestra cada una en su bloque y el total que guardó la base. Quien sólo tiene
// `repuestos.ver` no ve la pestaña, y la URL de la cotización le dice que no tiene permiso.
// La etiqueta no empieza con «E2E»: la limpieza de `repuestos-proyecto.spec.ts` borra esas. Borrar el proyecto borra sus cotizaciones y líneas en cascada.
test.describe.configure({ mode: 'serial' })

// La moneda base del seed (`ajustes_empresa.moneda_base`, `DEFAULT 'USD'`).
const BASE = 'USD'
const monto = (valor: number) => formatearMonto(valor, { moneda: BASE, locale: 'es-BO' })

let etiqueta = ''
let duena = ''
let lectora = ''
let proyecto = ''
let rutaDeLaPrimera = ''
const limpiar = () => {
  if (etiqueta !== '') {
    sql(`delete from repuestos_proyectos where vehiculo_etiqueta = ${literal(etiqueta)}`)
  }
}

test.beforeAll(async ({}, info) => {
  const nombre = info.project.name
  etiqueta = `Prueba cotizaciones e2e ${nombre}`
  limpiar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-cotizaciones-${nombre}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Cotiza' })
  lectora = correoDePrueba(`lectora-cotizaciones-${nombre}`)
  await crearPersona({
    email: lectora,
    contrasena: CONTRASENA,
    nombre: 'Lola Cotiza',
    invitada: true,
  })
  await darRolDePrueba({
    email: lectora,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}Ve repuestos cotizaciones ${nombre}`,
      clave: `e2e_ve_repuestos_cotizaciones_${nombre}`,
    },
    permisos: ['repuestos.ver'],
  })
  // El seed no trae configuración del cotizador (D39): ésta queda vigente (la de id más alto) y la borra `borrarPersonasDePrueba()`.
  sql(`
    insert into repuestos_cotizador_config (factor_importado, recargo_local, redondeo, creado_por)
      select 1.3500, 0.1000, 1.00, id from auth.users where email = ${literal(duena)}`)
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test('crear una cotización lleva a su hoja; la lista y la hoja muestran lo que guardó la base', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  const nuevo = page.getByRole('dialog', { name: 'Nuevo proyecto' })
  await nuevo.getByLabel('Vehículo', { exact: true }).fill(etiqueta)
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  proyecto = new URL(page.url()).pathname.split('/').pop() ?? ''

  await page.getByRole('tab', { name: 'Cotizaciones', exact: true }).click()
  await expect(page).toHaveURL(/[?&]pestana=cotizaciones/)
  await expect(page.getByText('Todavía no hay cotizaciones en este proyecto.')).toBeVisible()

  await page.getByRole('button', { name: 'Nueva cotización' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}\/cotizaciones\/[0-9a-f-]{36}$/)
  rutaDeLaPrimera = new URL(page.url()).pathname
  const titulo = page.getByRole('heading', { level: 1, name: /^Cotización N\.º \d+$/ })
  await expect(titulo).toBeVisible()
  const primera = Number((await titulo.textContent())?.replace(/\D/g, ''))
  await expect(page.getByText('Borrador', { exact: true })).toBeVisible()
  // Un bloque vacío conserva su banda, sus encabezados y su fila para agregar.
  await expect(page.getByRole('button', { name: '+ Agregar repuesto' })).toHaveCount(2)

  await page
    .getByRole('navigation', { name: 'Migas' })
    .getByRole('link', { name: /^Proyecto N\.º \d+$/ })
    .click()
  const lista = page.getByRole('list', { name: 'Cotizaciones del proyecto' })
  const tarjeta = lista
    .getByRole('listitem')
    .filter({ hasText: `Cotización N.º ${String(primera)}` })
  await expect(tarjeta).toContainText('Borrador')
  await expect(tarjeta).toContainText('Sin total')
  await expect(tarjeta.locator('[data-monto]')).toHaveCount(0)

  // La pantalla conserva su estado al volver: otra «Nueva cotización» crea otra, no devuelve la primera.
  await page.getByRole('button', { name: 'Nueva cotización' }).click()
  await expect(page).not.toHaveURL(new RegExp(`${rutaDeLaPrimera}$`))
  await expect(
    page.getByRole('heading', { level: 1, name: /^Cotización N\.º \d+$/ }),
  ).not.toHaveText(`Cotización N.º ${String(primera)}`)

  const id = rutaDeLaPrimera.split('/').pop() ?? ''
  sql(`
    insert into repuestos_cotizaciones_lineas (cotizacion_id, descripcion, bloque, cantidad, costo, logistica_sugerida, caja, total, orden) values
      (${literal(id)}, 'Filtro importado', 'importado', 1, 80, 15, 10, 133, 0),
      (${literal(id)}, 'Aceite local', 'local', 2, 90, 15, 5, 242, 1);
    update repuestos_cotizaciones set total = 375, estado = 'aceptada', aceptada_en = now() where id = ${literal(id)}`)
  await page.goto(rutaDeLaPrimera)
  const importado = page.getByRole('region', { name: 'Importado' })
  await expect(importado.getByRole('row', { name: 'Filtro importado' })).toHaveCount(1)
  await expect(importado).toContainText('Filtro importado')
  await expect(importado).toContainText(monto(133))
  const local = page.getByRole('region', { name: 'Local' })
  await expect(local).toContainText('Aceite local')
  await expect(local).toContainText(monto(242))
  await expect(page.locator('[data-total-de-la-cotizacion]')).toContainText(monto(375))
})

test('la aceptada va arriba y destacada; las anuladas, al final; las tarjetas miden lo mismo', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=cotizaciones`)
  const numeroDeLaAceptada = Number(
    sql(
      `select numero from repuestos_cotizaciones where id = ${literal(rutaDeLaPrimera.split('/').pop() ?? '')}`,
    ),
  )

  // Arriba, sola y a todo el ancho: título, insignia, total grande, repuestos por bloque, cuándo y quién.
  const aceptada = page.getByRole('list', { name: 'Cotización aceptada' })
  await expect(aceptada.getByRole('listitem')).toHaveCount(1)
  await expect(aceptada).toContainText(`Cotización N.º ${String(numeroDeLaAceptada)}`)
  await expect(aceptada).toContainText('Aceptada')
  await expect(aceptada.locator('[data-total-de-la-aceptada]')).toContainText(monto(375))
  await expect(aceptada).toContainText('2 repuestos · 1 importado · 1 local')
  await expect(aceptada).toContainText('Creada el')
  await expect(aceptada).toContainText('por Rita Cotiza')
  await expect(aceptada.getByRole('button', { name: 'Abrir', exact: true })).toBeVisible()

  // «Nueva cotización» crea y abre la página de la cotización; la nueva queda en la lista.
  await page.getByRole('button', { name: 'Nueva cotización', exact: true }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}\/cotizaciones\/[0-9a-f-]{36}$/)
  await page
    .getByRole('navigation', { name: 'Migas' })
    .getByRole('link', { name: /^Proyecto N\.º \d+$/ })
    .click()

  // La más vieja de las borrador se anula (por SQL): va al final de las demás, atenuada y con su insignia.
  const numeroDeLaAnulada = Number(
    sql(
      `select min(numero) from repuestos_cotizaciones where proyecto_id = ${literal(proyecto)} and estado = 'borrador'`,
    ),
  )
  sql(
    `update repuestos_cotizaciones set estado = 'anulada' where proyecto_id = ${literal(proyecto)} and numero = ${String(numeroDeLaAnulada)}`,
  )
  await page.goto(`/repuestos/${proyecto}?pestana=cotizaciones`)
  const demas = page.getByRole('list', { name: 'Cotizaciones del proyecto' })
  const tarjetas = demas.getByRole('listitem')
  await expect(tarjetas).toHaveCount(2)
  await expect(tarjetas.first()).toContainText('Borrador')
  await expect(tarjetas.first()).toContainText('Sin total')
  await expect(tarjetas.last()).toContainText(`Cotización N.º ${String(numeroDeLaAnulada)}`)
  await expect(tarjetas.last()).toContainText('Anulada')
  await expect(tarjetas.last().locator('[data-anulada]')).toHaveCount(1)

  // Las tarjetas de «las demás» miden lo mismo, y la aceptada va encima de ellas.
  const alturas = await Promise.all(
    [0, 1].map(async (i) => (await tarjetas.nth(i).boundingBox())?.height),
  )
  expect(new Set(alturas).size).toBe(1)
  const cajaAceptada = await aceptada.boundingBox()
  const cajaDemas = await demas.boundingBox()
  expect(cajaAceptada?.y).toBeLessThan(cajaDemas?.y ?? 0)
  // «Nueva cotización» queda arriba de todo.
  const cajaBoton = await page
    .getByRole('button', { name: 'Nueva cotización', exact: true })
    .boundingBox()
  expect(cajaBoton?.y).toBeLessThan(cajaAceptada?.y ?? 0)

  // Sin aceptada no se reserva el lugar: el primer renglón es la lista de las demás.
  sql(
    `update repuestos_cotizaciones set estado = 'anulada' where proyecto_id = ${literal(proyecto)} and estado = 'aceptada'`,
  )
  await page.goto(`/repuestos/${proyecto}?pestana=cotizaciones`)
  await expect(page.getByRole('list', { name: 'Cotización aceptada' })).toHaveCount(0)
  await expect(demas.getByRole('listitem')).toHaveCount(3)
})

test('sin `repuestos.cotizar`: no hay botón «Cotizaciones» y la hoja dice que no hay permiso', async ({
  page,
}) => {
  await entrar(page, lectora, { fresco: true })
  await page.goto(`/repuestos/${proyecto}?pestana=cotizaciones`)
  // La URL abre la pestaña Ítems (vacía): tiene que verse, no sólo faltar lo de cotizaciones.
  await expect(page.getByRole('heading', { level: 1, name: /^Proyecto #\d+$/ })).toBeVisible()
  await expect(page.getByText('Este proyecto todavía no tiene ítems.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Agregar ítem', exact: true })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: 'Cotizaciones', exact: true })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Cotizaciones del proyecto' })).toHaveCount(0)
  await page.goto(rutaDeLaPrimera)
  await expect(page.getByText('No tienes permiso para ver esto')).toBeVisible()
  await expect(page.getByText('Filtro importado')).toHaveCount(0)
})
