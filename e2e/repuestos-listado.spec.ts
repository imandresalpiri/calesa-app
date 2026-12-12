import type { Page } from '@playwright/test'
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
import { esperarLista, ida, modoDeLosFiltros, SEPARADOR } from './soporte/filtros-que-ordenan'
import { cerrarPanelDeFiltros } from './soporte/inventario'
import { abrirVistaYOpciones, panelDeVistaYOpciones } from './soporte/vista-y-opciones'
import { crearAsesoraDeLaSemilla } from './soporte/recorrido'
import { sql } from './soporte/sql'

// `/repuestos` (8.09-1): la dueña crea un proyecto externo con la tecla N, cae en su detalle y lo ve en la lista; la búsqueda por `?q=` lo deja o no deja filas; quien sólo ve repuestos ve la
// lista sin «Nuevo proyecto» ni atajo; la asesora de la semilla no tiene `repuestos.ver`; con «Ordenar», los del estado elegido van primero y los del otro debajo. El vinculado a un vehículo (`?vehiculo=`) se prueba en 8.09-4 con
// `repuestos-proyecto.spec.ts`. El spec limpia lo que crea por su etiqueta.
test.describe.configure({ mode: 'serial' })

const ETIQUETA = 'E2E Camión de reparto'
const limpiar = () => {
  sql(`delete from repuestos_proyectos where vehiculo_etiqueta like 'E2E%'`)
  sql(`delete from leads where nombre = 'E2E Cliente Claro'`)
}
let duena = ''
let lectora = ''
let asesora = ''

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  duena = correoDePrueba(`duena-repuestos-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Repuestos' })
  lectora = correoDePrueba(`lectora-repuestos-${proyecto}`)
  await crearPersona({
    email: lectora,
    contrasena: CONTRASENA,
    nombre: 'Lola Lectora',
    invitada: true,
  })
  await darRolDePrueba({
    email: lectora,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}Ve repuestos ${proyecto}`,
      clave: `e2e_ve_repuestos_${proyecto}`,
    },
    permisos: ['repuestos.ver'],
  })
  asesora = (await crearAsesoraDeLaSemilla(proyecto)).email
  limpiar()
})

test.afterAll(async () => {
  limpiar()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

const nuevo = (page: Page) => page.getByRole('dialog', { name: 'Nuevo proyecto' })

test('la dueña crea un proyecto externo con N y lo ve en la lista; la búsqueda lo deja o no', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo')
  await expect(page.getByRole('button', { name: 'Nuevo proyecto' }).first()).toBeVisible()

  // El atajo de esta pantalla existe recién cuando hidrató; antes, la «n» la toma el «Nuevo lead» del marco (de respaldo): se lo cierra y se insiste. Con el panel pedido (la URL lo
  // dice) no se vuelve a pulsar: la segunda «n» caería en el campo.
  await expect(async () => {
    const url = page.url()
    if (url.includes('panel=nuevo-lead')) await page.keyboard.press('Escape')
    else if (!url.includes('panel=nuevo-proyecto')) await page.keyboard.press('n')
    await expect(nuevo(page)).toBeVisible({ timeout: 1000 })
  }).toPass()

  // Sin decir qué vehículo es, «Crear proyecto» está apagado y dice por qué.
  const crear = nuevo(page).getByRole('button', { name: 'Crear proyecto' })
  await expect(crear).toBeDisabled()
  await expect(crear).toHaveAccessibleDescription('Escribe qué vehículo es para crear el proyecto.')

  // Con `leads.ver`, el cliente es «Cliente (lead)» (opcional): el cliente escrito a mano de un proyecto viejo se prueba en `repuestos-proyecto-con-lead.spec.ts`.
  await nuevo(page).getByLabel('Vehículo', { exact: true }).fill(ETIQUETA)
  await nuevo(page).getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(nuevo(page)).toBeHidden()

  // Tras crear se va al detalle del proyecto (8.09-2); de ahí se vuelve a la lista (a la pestaña donde quedó), donde el nuevo (el de número más alto) está primero, sin ítems.
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('heading', { name: /^Proyecto #\d+$/ })).toBeVisible()
  await page.goto('/repuestos')
  const principal = page.getByRole('main')
  await expect(principal.getByText(`Externo · ${ETIQUETA}`)).toBeVisible()
  await expect(principal.getByText('Sin ítems').first()).toBeVisible()

  // La búsqueda por `?q=` lo deja; otro texto no deja filas y dice que nada coincide.
  await page.goto(`/repuestos?origen=sin-vehiculo&q=${encodeURIComponent('E2E Camión')}`)
  await expect(principal.getByText(`Externo · ${ETIQUETA}`)).toBeVisible()
  await page.goto('/repuestos?origen=sin-vehiculo&q=zzzzqqqq')
  await expect(page.getByText('Nada coincide con los filtros')).toBeVisible()
  await expect(principal.getByText(`Externo · ${ETIQUETA}`)).toHaveCount(0)
})

test('quien sólo ve repuestos ve la lista, sin «Nuevo proyecto» ni el atajo N', async ({
  page,
}) => {
  await entrar(page, lectora, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo')
  await expect(page.getByRole('main').getByText(`Externo · ${ETIQUETA}`)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nuevo proyecto' })).toHaveCount(0)
  await page.keyboard.press('n')
  await expect(nuevo(page)).toHaveCount(0)
  // Una URL escrita a mano no abre el formulario ni rompe la pantalla.
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  await expect(page.getByRole('main').getByText(`Externo · ${ETIQUETA}`)).toBeVisible()
  await expect(nuevo(page)).toHaveCount(0)
})

test('la asesora de la semilla no tiene repuestos.ver y no ve la lista', async ({ page }) => {
  await entrar(page, asesora, { fresco: true })
  await page.goto('/repuestos')
  await expect(page.getByText('No tienes permiso para ver esto')).toBeVisible()
  await expect(page.getByText(`Externo · ${ETIQUETA}`)).toHaveCount(0)
})

test('con «Ordenar», los abiertos van arriba y los cerrados debajo, y al revés con «Cerrados»', async ({
  page,
}) => {
  // Doce proyectos alternados, del más nuevo al más viejo: abiertos los impares hasta el 9, cerrados los demás.
  const estadoDe = (n: number) => (n % 2 === 1 && n < 11 ? 'abierto' : 'cerrado')
  const numeros = Array.from({ length: 12 }, (_, i) => 12 - i)
  for (const n of [...numeros].reverse()) {
    sql(
      `insert into repuestos_proyectos (vehiculo_etiqueta, cerrado_en) values ('E2E Orden ${estadoDe(n)} ${String(n)}', ${estadoDe(n) === 'cerrado' ? 'now()' : 'null'})`,
    )
  }
  const de = (estado: string) =>
    numeros.filter((n) => estadoDe(n) === estado).map((n) => `E2E Orden ${estado} ${String(n)}`)
  const abiertos = de('abierto')
  const cerrados = de('cerrado')
  const patron = /E2E Orden (?:abierto|cerrado) \d+/

  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Orden&por=10')
  await esperarLista(page, patron, abiertos)
  // «Abiertos» es el valor por defecto: no está en la URL y también ordena.
  await (await modoDeLosFiltros(page, 'Ordenar')).click()
  await cerrarPanelDeFiltros(page)
  await expect(page.getByText('Ordenando por 1 filtro')).toBeVisible()
  await ida(page, patron, [
    [...abiertos, SEPARADOR, ...cerrados.slice(0, 5)],
    [SEPARADOR, ...cerrados.slice(5)],
  ])

  await page.goto(
    '/repuestos?origen=sin-vehiculo&q=E2E%20Orden&por=10&modo=ordenar&estado=cerrados',
  )
  await ida(page, patron, [
    [...cerrados, SEPARADOR, ...abiertos.slice(0, 3)],
    [SEPARADOR, ...abiertos.slice(3)],
  ])

  // La búsqueda quita en los dos modos; si ninguno cumple, se dice y el resto queda a la vista.
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Orden%20cerrado&por=10&modo=ordenar')
  await expect(page.getByText('Ninguno cumple los filtros')).toBeVisible()
  await esperarLista(page, patron, [SEPARADOR, ...cerrados])
})

// ——— La lista para reconocer cada proyecto (T929): cliente, vehículo, avance por fase y AP ———
const hoyEnLaPaz = "(now() at time zone 'America/La_Paz')::date"
const CLARO = /E2E Claro [ABC]/
const tarjetaClara = (page: Page, nombre: string) =>
  page.locator('main li:has(article)').filter({ hasText: `E2E Claro ${nombre}` })

// Cuatro proyectos de «Sin vehículo»: A con su cliente (un lead de la dueña), su VIN, cinco ítems en dos fases y el AP en 12 días; B sin ítems y con el AP en 3 días; C sin AP; D cerrado.
// Devuelve el nombre de las dos primeras fases del flujo y el teléfono del lead.
function sembrarLosClaros(correoDeLaDuena: string) {
  const telefono = `591${String(Math.floor(Math.random() * 90_000_000) + 10_000_000)}`
  sql(`
    do $$
    declare f uuid; fs uuid[]; a uuid; yo uuid; l uuid;
    begin
      select id into f from flujos where ambito = 'repuestos' and origen_repuestos_id is null;
      select array_agg(id order by orden) into fs from fases where flujo_id = f and activa;
      select id into yo from auth.users where email = '${correoDeLaDuena}';
      insert into leads (nombre, telefono_principal, telefono_cc, creado_por)
        values ('E2E Cliente Claro', '${telefono}', '+591', yo) returning id into l;
      insert into repuestos_proyectos (vehiculo_etiqueta, vin, lead_id, ap_vence_el)
        values ('E2E Claro A', 'E2ECLAROVIN000001', l, ${hoyEnLaPaz} + 12) returning id into a;
      insert into repuestos_items (proyecto_id, descripcion, cantidad, fase_id)
        select a, 'E2E ítem ' || g, 1, case when g <= 3 then fs[1] else fs[2] end from generate_series(1, 5) g;
      insert into repuestos_proyectos (vehiculo_etiqueta, ap_vence_el) values ('E2E Claro B', ${hoyEnLaPaz} + 3);
      insert into repuestos_proyectos (vehiculo_etiqueta) values ('E2E Claro C');
      insert into repuestos_proyectos (vehiculo_etiqueta, cerrado_en) values ('E2E Claro D', now());
    end $$;
  `)
  const fases = sql(
    `select string_agg(nombre, '|' order by orden) from (select nombre, orden from fases where flujo_id = (select id from flujos where ambito = 'repuestos' and origen_repuestos_id is null) and activa order by orden limit 2) x`,
  ).split('|')
  return { telefono, fases: fases.map((fase) => fase.toLowerCase()) }
}

test('cada proyecto se reconoce de un vistazo: cliente, teléfono, vehículo, VIN, avance por fase y AP; «AP más próximo» los ordena', async ({
  page,
}) => {
  const { telefono, fases } = sembrarLosClaros(duena)
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Claro')
  await esperarLista(page, CLARO, ['E2E Claro C', 'E2E Claro B', 'E2E Claro A'])

  const a = tarjetaClara(page, 'A')
  await expect(a).toContainText('E2E Cliente Claro')
  await expect(a).toContainText(`+591 ${telefono.slice(3)}`)
  await expect(a).toContainText('E2ECLAROVIN000001')
  await expect(a).toContainText(`3 ${fases[0] ?? ''} · 2 ${fases[1] ?? ''}`)
  await expect(a).toContainText('AP vence en 12 días')
  await expect(tarjetaClara(page, 'B')).toContainText('Sin repuestos todavía')
  await expect(tarjetaClara(page, 'B')).toContainText('AP vence en 3 días')
  await expect(tarjetaClara(page, 'C')).toContainText('Sin repuestos todavía')
  await expect(tarjetaClara(page, 'C')).not.toContainText('AP vence')

  // «AP más próximo»: primero los que tienen AP, el más cercano arriba; después los que no.
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Claro&orden=ap')
  await esperarLista(page, CLARO, ['E2E Claro B', 'E2E Claro A', 'E2E Claro C'])

  // Un cerrado se dice con texto.
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Claro&estado=cerrados')
  await expect(tarjetaClara(page, 'D')).toContainText('Cerrado')

  // Sin resultados: se ofrece «Quitar filtros».
  await page.goto('/repuestos?origen=sin-vehiculo&q=zzzzqqqq')
  await expect(page.getByRole('button', { name: 'Quitar filtros' })).toBeVisible()
})

// @sin-celular: «Tabla | Tarjetas» sólo se ofrece desde 768 px; por debajo siempre van las tarjetas y no hay nada que elegir.
test('en escritorio se elige «Tabla» y se recuerda; la primera columna abre el proyecto', async ({
  page,
}) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Claro')
  await expect(tarjetaClara(page, 'A')).toBeVisible()

  await abrirVistaYOpciones(page)
  // La preferencia se guarda con una Server Action: se espera su respuesta antes de recargar.
  const guardada = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.request().headers()['next-action'] !== undefined,
  )
  await panelDeVistaYOpciones(page)
    .getByRole('group', { name: 'Cómo ver la lista' })
    .getByRole('button', { name: 'Tabla' })
    .click()
  await guardada
  await page.keyboard.press('Escape')
  const columnas = [
    'Cliente',
    'Teléfono',
    'Vehículo',
    'VIN',
    'Repuestos',
    'AP',
    'Último movimiento',
    'Estado del proyecto',
  ]
  for (const nombre of columnas) {
    await expect(page.getByRole('columnheader', { name: nombre, exact: true })).toBeVisible()
  }
  const fila = page.getByRole('row').filter({ hasText: 'E2E Claro A' })
  await expect(fila).toContainText('E2E Cliente Claro')
  await expect(fila).toContainText('E2ECLAROVIN000001')

  // Se recuerda por persona: recargar sigue en la tabla.
  await page.reload()
  await expect(page.getByRole('columnheader', { name: 'Cliente', exact: true })).toBeVisible()

  await fila.getByRole('button', { name: /^Abrir proyecto \d+ de E2E Cliente Claro$/ }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)

  // Se deja como estaba para quien corra después.
  await page.goto('/repuestos?origen=sin-vehiculo&q=E2E%20Claro')
  await abrirVistaYOpciones(page)
  await panelDeVistaYOpciones(page)
    .getByRole('group', { name: 'Cómo ver la lista' })
    .getByRole('button', { name: 'Tarjetas' })
    .click()
  await page.keyboard.press('Escape')
  await expect(tarjetaClara(page, 'A')).toBeVisible()
})
