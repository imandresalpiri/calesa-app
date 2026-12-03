import type { Locator, Page } from '@playwright/test'
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { admin, borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { crearVehiculoDePrueba } from './soporte/cotizar-guardada'
import { idDe } from './soporte/leads'
import { PREFIJO_CLAVE_E2E, borrarOrigenes, crearOrigenDePrueba } from './soporte/origenes'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'
import { borrarVehiculosDe } from './soporte/vehiculos'
import { abrirVistaYOpciones } from './soporte/vista-y-opciones'

// Repuestos por origen (T789): arriba se elige el origen, con «Sin vehículo» al final, y todo lo de abajo (proyectos, cadena y stock) es de ese origen. Elegir uno lo guarda y
// `/repuestos` sin parámetro abre el último; cambiar de pestaña no arrastra filtros ni hace saltar la barra; «Nuevo proyecto» crea en la pestaña y dice si el vehículo es de
// otra; un origen que dejó de usar repuestos sigue mientras tenga proyectos abiertos, con su aviso, y en «Stock» mientras guarde stock.
test.describe.configure({ mode: 'serial' })

type Terreno = { id: string; nombre: string; proyecto: string; vehiculo: string }

let duena = ''
let claves: string[] = []
let a: Terreno
let b: Terreno

const etiquetas = (nombre: string) => ({
  proyectoDeA: `E2E RPO unidad A ${nombre}`,
  proyectoDeB: `E2E RPO unidad B ${nombre}`,
  libreDeB: `E2E RPO libre B ${nombre}`,
  externo: `RPO externo ${nombre}`,
  stock: `RPO farol en stock ${nombre}`,
  nuevo: `RPO nuevo externo ${nombre}`,
})
let t: ReturnType<typeof etiquetas>

function limpiarProyectos() {
  sql(
    `delete from repuestos_proyectos p where p.vehiculo_etiqueta in (${literal(t.externo)}, ${literal(t.nuevo)})
       or p.vehiculo_id in (select v.id from vehiculos v join origenes o on o.id = v.origen_id
                             where o.clave in (${claves.map((c) => literal(c)).join(', ')}))`,
  )
}

async function limpiar() {
  limpiarProyectos()
  await borrarVehiculosDe(claves)
  await borrarOrigenes(claves)
}

function crearProyectoDe(vehiculoId: string): string {
  return sql(
    `insert into repuestos_proyectos (vehiculo_id) values (${literal(vehiculoId)}) returning id`,
  ).split('\n')[0] as string
}

async function sembrarOrigen(letra: string, nombre: string, titulo: string): Promise<Terreno> {
  const clave = `rpo_${letra}_${nombre}`
  const origen = await crearOrigenDePrueba(`E2E RPO ${letra.toUpperCase()} ${nombre}`, clave, {
    usaRepuestos: true,
  })
  const vehiculo = crearVehiculoDePrueba(origen.id, titulo)
  return { ...origen, vehiculo, proyecto: crearProyectoDe(vehiculo) }
}

test.beforeAll(async ({}, info) => {
  const nombre = info.project.name
  t = etiquetas(nombre)
  claves = ['a', 'b'].map((letra) => `${PREFIJO_CLAVE_E2E}rpo_${letra}_${nombre}`)
  await limpiar()
  await borrarPersonasDePrueba()
  duena = correoDePrueba(`duena-rpo-${nombre}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Olga Origen' })
  a = await sembrarOrigen('a', nombre, t.proyectoDeA)
  b = await sembrarOrigen('b', nombre, t.proyectoDeB)
  sql(`insert into repuestos_proyectos (vehiculo_etiqueta) values (${literal(t.externo)})`)
  sql(
    `insert into repuestos_items (proyecto_id, descripcion, stock_cantidad, en_stock_desde)
       values (${literal(a.proyecto)}, ${literal(t.stock)}, 1, now())`,
  )
})

test.afterAll(async () => {
  await limpiar()
  await borrarPersonasDePrueba()
})

const origenes = (page: Page) => page.getByRole('navigation', { name: 'Orígenes' })
const pestana = (page: Page, nombre: string) => origenes(page).getByRole('link', { name: nombre })
const barra = (page: Page) => page.locator('[data-barra-de-repuestos]:visible')
const titulo = (page: Page, texto: string) => page.getByText(texto).filter({ visible: true })

async function caja(lugar: Locator) {
  const medida = await lugar.boundingBox()
  expect(medida).not.toBeNull()
  return medida
}

async function ultimoOrigen(): Promise<string | null> {
  const { data } = await admin()
    .from('preferencias_usuario')
    .select('valor')
    .eq('usuario_id', await idDe(duena))
    .eq('clave', 'repuestos.ultimo_origen')
    .maybeSingle<{ valor: string }>()
  return data?.valor ?? null
}

async function verOtraVista(page: Page, vista: 'Proyectos' | 'Cadena' | 'Stock') {
  await (
    await abrirVistaYOpciones(page)
  )
    .getByRole('navigation', { name: 'Qué ver' })
    .getByRole('link', { name: vista })
    .click()
}

test('E2E cada pestaña muestra lo de su origen, sin arrastrar filtros ni hacer saltar la barra', async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/repuestos?origen=${a.id}`)
  await expect(pestana(page, a.nombre)).toHaveAttribute('aria-current', 'page')
  await expect(origenes(page).getByRole('link').last()).toHaveText('Sin vehículo')
  await expect(titulo(page, t.proyectoDeA)).toBeVisible()
  await expect(titulo(page, t.proyectoDeB)).toHaveCount(0)
  await expect(titulo(page, t.externo)).toHaveCount(0)
  await expect(
    page.getByRole('link', { name: `Configurar el flujo de ${a.nombre}` }),
  ).toHaveAttribute('href', `/configuracion/origenes/${a.id}/fases?flujo=repuestos`)
  await capturar(page, info, 'proyectos-de-a')
  const enA = await caja(barra(page))

  // La búsqueda es de la pestaña: cambiar de origen la suelta. Se entra con ella en la URL: tras teclearla, `useFiltros` la escribe dos veces
  // y un clic en medio se pierde (`docs/LECCIONES.md`).
  await page.goto(`/repuestos?origen=${a.id}&q=RPO+nadie`)
  await expect(page.getByRole('searchbox')).toHaveValue('RPO nadie')
  await expect(page.getByText('Nada coincide con los filtros')).toBeVisible()
  await expect(titulo(page, t.proyectoDeA)).toHaveCount(0)
  await pestana(page, b.nombre).click()
  await expect(page).toHaveURL(`/repuestos?origen=${b.id}`)
  await expect(titulo(page, t.proyectoDeB)).toBeVisible()
  await expect(titulo(page, t.proyectoDeA)).toHaveCount(0)
  await expect(page.getByRole('searchbox')).toHaveValue('')
  expect(await caja(barra(page))).toEqual(enA)

  await pestana(page, 'Sin vehículo').click()
  await expect(page).toHaveURL('/repuestos?origen=sin-vehiculo')
  await expect(titulo(page, t.externo)).toBeVisible()
  await expect(titulo(page, t.proyectoDeB)).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Configurar el flujo de / })).toHaveCount(0)
  expect(await caja(barra(page))).toEqual(enA)
  await capturar(page, info, 'sin-vehiculo')
})

test('E2E «Stock» y «Cadena» son los del origen elegido, y cambiar de vista lo conserva', async ({
  page,
}, info) => {
  await entrar(page, duena)
  await page.goto(`/repuestos?origen=${a.id}`)
  await verOtraVista(page, 'Stock')
  await expect(page).toHaveURL(`/repuestos?vista=stock&origen=${a.id}`)
  await expect(titulo(page, t.stock)).toBeVisible()
  await capturar(page, info, 'stock-de-a')

  await pestana(page, b.nombre).click()
  await expect(page).toHaveURL(`/repuestos?vista=stock&origen=${b.id}`)
  await expect(titulo(page, t.stock)).toHaveCount(0)

  await verOtraVista(page, 'Cadena')
  await expect(page).toHaveURL(`/repuestos?vista=cadena&origen=${b.id}`)
  await expect(pestana(page, b.nombre)).toHaveAttribute('aria-current', 'page')
  await capturar(page, info, 'cadena-de-b')
})

test('E2E sin `?origen=` se abre el último usado, sin redirigir; la URL con uno que no está, también', async ({
  page,
}) => {
  await entrar(page, duena)
  await page.goto(`/repuestos?origen=${b.id}`)
  await expect.poll(ultimoOrigen).toBe(b.id)

  await page.goto('/repuestos')
  await expect(pestana(page, b.nombre)).toHaveAttribute('aria-current', 'page')
  await expect(titulo(page, t.proyectoDeB)).toBeVisible()
  expect(new URL(page.url()).search).toBe('')

  const inexistente = '00000000-0000-4000-8000-000000000000'
  await page.goto(`/repuestos?origen=${inexistente}`)
  await expect(pestana(page, b.nombre)).toHaveAttribute('aria-current', 'page')
  await expect(page).toHaveURL(`/repuestos?origen=${inexistente}`)

  await pestana(page, 'Sin vehículo').click()
  await expect.poll(ultimoOrigen).toBe('sin-vehiculo')
  await page.goto('/repuestos')
  await expect(pestana(page, 'Sin vehículo')).toHaveAttribute('aria-current', 'page')
})

test('E2E «Nuevo proyecto» crea en la pestaña elegida y dice cuando queda en otra', async ({
  page,
}, info) => {
  const libre = crearVehiculoDePrueba(b.id, t.libreDeB)
  await entrar(page, duena)
  const nuevo = page.getByRole('dialog', { name: 'Nuevo proyecto' })

  // En «Sin vehículo» empieza «Externo».
  await page.goto('/repuestos?origen=sin-vehiculo&panel=nuevo-proyecto')
  await expect(nuevo.getByRole('radio', { name: 'Externo' })).toBeChecked()
  await expect(nuevo.getByText(/al guardar pasas a esa pestaña/)).toHaveCount(0)

  // En la de A empieza «De un vehículo»; uno de B lo dice y, al guardar, la pestaña es la de B.
  await page.goto(`/repuestos?origen=${a.id}&panel=nuevo-proyecto`)
  await expect(nuevo.getByRole('radio', { name: 'De un vehículo' })).toBeChecked()
  await nuevo.getByRole('combobox', { name: 'Vehículo' }).fill(t.libreDeB)
  await nuevo.getByRole('button', { name: 'Buscar en todos los orígenes' }).click()
  await nuevo.getByRole('option', { name: new RegExp(t.libreDeB) }).click()
  await expect(
    nuevo.getByText(`Ese vehículo es de ${b.nombre}: al guardar pasas a esa pestaña.`),
  ).toBeVisible()
  await capturar(page, info, 'nuevo-de-otro-origen')
  await nuevo.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/repuestos\/[0-9a-f-]{36}$/)
  expect(
    sql(`select count(*) from repuestos_proyectos where vehiculo_id = ${literal(libre)}`),
  ).toBe('1')
  await expect.poll(ultimoOrigen).toBe(b.id)

  await page.goto('/repuestos')
  await expect(pestana(page, b.nombre)).toHaveAttribute('aria-current', 'page')
  await expect(titulo(page, t.libreDeB)).toBeVisible()
})

test('E2E un origen que dejó de usar repuestos sigue mientras tenga abiertos, y en «Stock» mientras guarde', async ({
  page,
}, info) => {
  sql(`update origenes set usa_repuestos = false where id = ${literal(a.id)}`)
  await entrar(page, duena)
  await page.goto(`/repuestos?origen=${a.id}`)
  await expect(pestana(page, a.nombre)).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Este origen no usa repuestos')).toBeVisible()
  await expect(titulo(page, t.proyectoDeA)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nuevo proyecto' })).toHaveCount(0)
  await capturar(page, info, 'origen-apagado')

  // Sin abiertos: fuera de «Proyectos» (la URL abre el último usado) y dentro de «Stock», que lo sigue guardando.
  sql(`update repuestos_proyectos set cerrado_en = now() where id = ${literal(a.proyecto)}`)
  await page.goto(`/repuestos?origen=${a.id}`)
  await expect(pestana(page, 'Sin vehículo')).toBeVisible()
  await expect(pestana(page, a.nombre)).toHaveCount(0)
  await page.goto(`/repuestos?vista=stock&origen=${a.id}`)
  await expect(pestana(page, a.nombre)).toHaveAttribute('aria-current', 'page')
  await expect(titulo(page, t.stock)).toBeVisible()
})
