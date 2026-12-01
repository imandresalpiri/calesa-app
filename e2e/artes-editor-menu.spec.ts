// @sin-celular-archivo: el editor de artes es una herramienta de escritorio y desde 1024 px de ancho no se dibuja en el celular
import { CONTRASENA, entrar } from './soporte/alta'
import {
  PREFIJO_ROL_E2E,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
} from './soporte/base'
import {
  abrirCapas,
  abrirElEditorDeArtes,
  borrarPlantillasDeArte,
  filaDeCapas,
  sembrarPlantillaDeArte,
  subastaDeLaSemilla,
} from './soporte/artes-editor'
import { capasConDatos } from './soporte/artes-con-datos'
import { idDePersona } from './soporte/cotizaciones-sembradas'
import { literal, sql } from './soporte/sql'
import { expect, test, type Page } from './soporte/prueba'

// El «⋯» del editor de artes (docs/UX.md › «Editor de artes») contra la app compilada y el Supabase local: «Vaciar la plantilla» (con «Deshacer»
// y Ctrl+Z), «Nueva plantilla…» (la actual queda; con lo no guardado, «Guardar y seguir» o «Descartar»), «Reemplazar por una nueva…» (elimina la
// actual al crear la otra), «Eliminar la plantilla…» (vuelve a `/artes`, avisa si era la por defecto) y, de otra persona, apagadas con su motivo.
test.describe.configure({ mode: 'serial' })

const PREFIJO = 'E2E Menu'
const MOTIVO_SIN_GESTIONAR = 'Sólo quien tiene Artes › gestionar las de la empresa.'

let duena = ''
let otra = ''
let vaciar = ''
let nueva = ''
let descartar = ''
let reemplazar = ''
let eliminar = ''
let ajena = ''
let nombres: Record<string, string> = {}

const FILA = 'Texto · Hola'

const cuantas = (nombre: string): number =>
  Number(sql(`select count(*) from public.artes_plantillas where nombre = ${literal(nombre)}`))

test.beforeAll(async ({}, info) => {
  info.setTimeout(120_000)
  borrarPlantillasDeArte(PREFIJO)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  const proyecto = info.project.name
  duena = correoDePrueba(`duena-menu-${proyecto}`)
  otra = correoDePrueba(`otra-menu-${proyecto}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Dora Menú' })
  await crearPersona({ email: otra, contrasena: CONTRASENA, nombre: 'Olga Menú', invitada: true })
  await darRolDePrueba({
    email: otra,
    rol: { nombre: `${PREFIJO_ROL_E2E}Menu ${proyecto}`, clave: `e2e_menu_${proyecto}` },
    permisos: [{ clave: 'cotizaciones.ver', origenId: subastaDeLaSemilla() }],
  })
  nombres = {
    vaciar: `${PREFIJO} vaciar ${proyecto}`,
    nueva: `${PREFIJO} nueva ${proyecto}`,
    descartar: `${PREFIJO} descartar ${proyecto}`,
    reemplazar: `${PREFIJO} reemplazar ${proyecto}`,
    eliminar: `${PREFIJO} eliminar ${proyecto}`,
    ajena: `${PREFIJO} ajena ${proyecto}`,
  }
  const autorId = idDePersona(duena)
  const sembrar = (nombre: string, extra = {}) =>
    sembrarPlantillaDeArte({ nombre, autorId, capas: capasConDatos('Hola'), ...extra })
  vaciar = sembrar(nombres['vaciar'] ?? '')
  nueva = sembrar(nombres['nueva'] ?? '')
  descartar = sembrar(nombres['descartar'] ?? '')
  reemplazar = sembrar(nombres['reemplazar'] ?? '')
  eliminar = sembrar(nombres['eliminar'] ?? '')
  ajena = sembrar(nombres['ajena'] ?? '', { visibilidad: 'empresa' })
})

test.afterAll(async () => {
  borrarPlantillasDeArte(PREFIJO)
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

async function abrirElMenu(page: Page, nombre: string) {
  await page.getByRole('button', { name: `Más acciones de ${nombre}`, exact: true }).click()
  await expect(page.getByRole('menu')).toBeVisible()
}

const linea = (page: Page, nombre: string) =>
  page.getByRole('menuitem', { name: nombre, exact: true })

test('E2E «Vaciar la plantilla» deja el lienzo en blanco y se deshace con el aviso o con Ctrl+Z', async ({
  page,
}) => {
  const nombre = nombres['vaciar'] ?? ''
  await entrar(page, duena, { fresco: true })
  await abrirElEditorDeArtes(page, vaciar)
  await abrirCapas(page)
  await expect(filaDeCapas(page, FILA)).toBeVisible()
  const guardar = page.getByRole('button', { name: 'Guardar', exact: true })
  await expect(guardar).toBeDisabled()

  await abrirElMenu(page, nombre)
  await linea(page, 'Vaciar la plantilla').click()
  await expect(page.getByText('Plantilla vaciada.')).toBeVisible()
  await expect(filaDeCapas(page, FILA)).toHaveCount(0)
  // Queda como cambio sin guardar: nada se escribió en la base.
  await expect(guardar).toBeEnabled()
  expect(
    sql(
      `select jsonb_array_length(documento->'paginas'->0->'capas') from public.artes_plantillas where id = ${literal(vaciar)}::uuid`,
    ),
  ).not.toBe('0')

  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect(filaDeCapas(page, FILA)).toBeVisible()
  await expect(guardar).toBeDisabled()

  // También con Ctrl+Z.
  await abrirElMenu(page, nombre)
  await linea(page, 'Vaciar la plantilla').click()
  await expect(filaDeCapas(page, FILA)).toHaveCount(0)
  // Con el menú todavía cerrándose, el foco sigue dentro de él y el editor no atiende las teclas.
  await expect(page.getByRole('menu')).toBeHidden()
  await page.keyboard.press('Control+z')
  await expect(filaDeCapas(page, FILA)).toBeVisible()
})

test('E2E sin conexión «Eliminar» y «Reemplazar» se apagan con su motivo y «Vaciar» se puede', async ({
  page,
  context,
}) => {
  const nombre = nombres['vaciar'] ?? ''
  await entrar(page, duena)
  await abrirElEditorDeArtes(page, vaciar)
  await context.setOffline(true)
  try {
    await abrirElMenu(page, nombre)
    await expect(linea(page, 'Eliminar la plantilla…')).toBeDisabled()
    await expect(linea(page, 'Reemplazar por una nueva…')).toBeDisabled()
    await expect(linea(page, 'Vaciar la plantilla')).toBeEnabled()
    await expect(page.getByRole('menu')).toContainText('Sin conexión')
  } finally {
    await context.setOffline(false)
  }
})

test('E2E «Nueva plantilla…» abre la nueva y la actual sigue en la lista', async ({
  page,
}, info) => {
  const nombre = nombres['nueva'] ?? ''
  const creada = `${PREFIJO} creada ${info.project.name}`
  await entrar(page, duena)
  await abrirElEditorDeArtes(page, nueva)
  await abrirElMenu(page, nombre)
  await linea(page, 'Nueva plantilla…').click()
  await expect(page).toHaveURL(/panel=nueva/)
  const modal = page.getByRole('dialog', { name: 'Nueva plantilla', exact: true })
  await expect(modal).toBeVisible()
  await modal.getByLabel('Nombre', { exact: true }).fill(creada)
  await modal.getByRole('button', { name: 'Crear plantilla', exact: true }).click()
  await expect(page).toHaveURL(/\/artes\/[0-9a-f-]{36}$/)
  const id = /\/artes\/([0-9a-f-]{36})/.exec(page.url())?.[1] ?? ''
  expect(id).not.toBe(nueva)
  await expect(
    page.getByRole('button', { name: `Más acciones de ${creada}`, exact: true }),
  ).toBeVisible()
  expect(cuantas(nombre)).toBe(1)
  expect(cuantas(creada)).toBe(1)
})

test('E2E con lo no guardado pregunta: «Guardar y seguir» guarda y «Descartar» no', async ({
  page,
}, info) => {
  const proyecto = info.project.name
  const guardada = nombres['nueva'] ?? ''
  await entrar(page, duena)
  // Guardar y seguir.
  await abrirElEditorDeArtes(page, nueva)
  await abrirElMenu(page, guardada)
  await linea(page, 'Vaciar la plantilla').click()
  await abrirElMenu(page, guardada)
  await linea(page, 'Nueva plantilla…').click()
  const aviso = page.getByRole('dialog', { name: 'Tienes cambios sin guardar', exact: true })
  await expect(page).toHaveURL(/panel=guardar-antes/)
  await expect(aviso).toBeVisible()
  await aviso.getByRole('button', { name: 'Guardar y seguir', exact: true }).click()
  const modal = page.getByRole('dialog', { name: 'Nueva plantilla', exact: true })
  await expect(modal).toBeVisible()
  expect(
    sql(
      `select jsonb_array_length(documento->'paginas'->0->'capas') from public.artes_plantillas where id = ${literal(nueva)}::uuid`,
    ),
  ).toBe('0')
  await modal.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(modal).toBeHidden()

  // Descartar: la nueva se abre y lo no guardado de la actual no llega a la base.
  await abrirElEditorDeArtes(page, descartar)
  const sinGuardar = nombres['descartar'] ?? ''
  await abrirElMenu(page, sinGuardar)
  await linea(page, 'Vaciar la plantilla').click()
  await abrirElMenu(page, sinGuardar)
  await linea(page, 'Nueva plantilla…').click()
  await expect(aviso).toBeVisible()
  await aviso.getByRole('button', { name: 'Descartar', exact: true }).click()
  await expect(modal).toBeVisible()
  await modal.getByLabel('Nombre', { exact: true }).fill(`${PREFIJO} otra ${proyecto}`)
  await modal.getByRole('button', { name: 'Crear plantilla', exact: true }).click()
  await expect(page).not.toHaveURL(new RegExp(descartar))
  await expect(page).toHaveURL(/\/artes\/[0-9a-f-]{36}$/)
  expect(cuantas(sinGuardar)).toBe(1)
  expect(
    sql(
      `select jsonb_array_length(documento->'paginas'->0->'capas') from public.artes_plantillas where id = ${literal(descartar)}::uuid`,
    ),
  ).not.toBe('0')
})

test('E2E «Reemplazar por una nueva…» confirma, abre la nueva y elimina la vieja', async ({
  page,
}, info) => {
  const nombre = nombres['reemplazar'] ?? ''
  const creada = `${PREFIJO} reemplazo ${info.project.name}`
  await entrar(page, duena)
  await abrirElEditorDeArtes(page, reemplazar)
  await abrirElMenu(page, nombre)
  await linea(page, 'Reemplazar por una nueva…').click()
  await expect(page).toHaveURL(/panel=reemplazar/)
  const confirmar = page.getByRole('dialog', {
    name: `Reemplazar «${nombre}» por una nueva`,
    exact: true,
  })
  await expect(confirmar).toBeVisible()
  await expect(confirmar).toContainText(`Se elimina «${nombre}»`)
  // Confirmar no borra nada todavía: la vieja existe hasta que se crea la nueva.
  await confirmar.getByRole('button', { name: 'Elegir la nueva', exact: true }).click()
  const modal = page.getByRole('dialog', { name: 'Nueva plantilla', exact: true })
  await expect(modal).toBeVisible()
  await expect(modal).toContainText(`Al crearla se elimina «${nombre}».`)
  expect(cuantas(nombre)).toBe(1)
  await modal.getByLabel('Nombre', { exact: true }).fill(creada)
  await modal.getByRole('button', { name: 'Crear plantilla', exact: true }).click()
  await expect(page).toHaveURL(/\/artes\/[0-9a-f-]{36}$/)
  await expect(page).not.toHaveURL(new RegExp(reemplazar))
  await expect(
    page.getByRole('button', { name: `Más acciones de ${creada}`, exact: true }),
  ).toBeVisible()
  expect(cuantas(nombre)).toBe(0)
  expect(cuantas(creada)).toBe(1)
  await page.goto('/artes')
  await expect(page.getByRole('link', { name: creada, exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: nombre, exact: true })).toHaveCount(0)
})

test('E2E «Eliminar la plantilla…» avisa si es la por defecto y vuelve a /artes', async ({
  page,
}) => {
  const nombre = nombres['eliminar'] ?? ''
  sql(`insert into public.artes_por_defecto (usuario_id, origen_id, tipo, plantilla_id)
         values (${literal(idDePersona(duena))}::uuid, ${literal(subastaDeLaSemilla())}::uuid, 'imagen', ${literal(eliminar)}::uuid)`)
  await entrar(page, duena)
  await abrirElEditorDeArtes(page, eliminar)
  await abrirElMenu(page, nombre)
  await linea(page, 'Eliminar la plantilla…').click()
  await expect(page).toHaveURL(/panel=eliminar/)
  const confirmar = page.getByRole('dialog', { name: `Eliminar «${nombre}»`, exact: true })
  await expect(confirmar).toContainText('dejará de serlo')
  await confirmar.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(page).toHaveURL(/\/artes$/)
  await expect(page.getByRole('tab', { name: 'Plantillas', exact: true })).toBeVisible()
  expect(cuantas(nombre)).toBe(0)
  expect(
    sql(
      `select count(*) from public.artes_por_defecto where plantilla_id = ${literal(eliminar)}::uuid`,
    ),
  ).toBe('0')
})

test('E2E la de la empresa sin gestionar: «Vaciar», «Reemplazar» y «Eliminar» apagadas con su motivo', async ({
  page,
}) => {
  const nombre = nombres['ajena'] ?? ''
  await entrar(page, otra, { fresco: true })
  await abrirElEditorDeArtes(page, ajena)
  await abrirElMenu(page, nombre)
  for (const apagada of [
    'Vaciar la plantilla',
    'Reemplazar por una nueva…',
    'Eliminar la plantilla…',
  ]) {
    await expect(linea(page, apagada)).toBeDisabled()
  }
  await expect(linea(page, 'Nueva plantilla…')).toBeEnabled()
  await expect(page.getByRole('menu').getByText(MOTIVO_SIN_GESTIONAR)).toBeVisible()
})
