import { expect, test, type Locator, type Page } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { esperarDosCuadros } from './soporte/barra-de-filtros'
import { correoDePrueba, crearPersona } from './soporte/base'
import { idDePersona, sembrarCotizaciones } from './soporte/cotizaciones-sembradas'
import { limpiarGuardado, prepararGuardado } from './soporte/cotizar-guardar'
import { esRpc } from './soporte/esperas'
import { vincular } from './soporte/leads'
import { embudoPorDefecto, etapa } from './soporte/leads-oportunidades'
import { drawerDeTodos, verTodosLosSeguimientos } from './soporte/leads-seguimientos'
import { literal, sql } from './soporte/sql'

// La búsqueda en los bloques de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): la lupa de Seguimiento, Cotizaciones, Vehículos y
// Oportunidades busca en la base lo que el bloque no dibuja, el vacío ofrece «Limpiar búsqueda» y abrir la lupa no cambia el alto del bloque; el drawer
// «Ver todos» de seguimientos lleva el término y su propio campo. Un seguimiento privado de otra persona no aparece por su texto. Sobre un lead de la
// dueña con 10 seguimientos (más uno privado de Otra), 12 cotizaciones, 5 vehículos vinculados y 13 oportunidades, sembrados por SQL. Lo que no se ve
// lo cubren las pruebas de la base (`areas/leads/busqueda-en-la-ficha.sql`, `areas/vehiculos/relacionados-del-lead-buscar.sql`,
// `areas/cotizaciones/buscar-en-un-lead.sql`).

let duena = ''
let lead = ''
let vin = ''
let numeroDeLaDuodecima = ''

test.beforeAll(async ({}, info) => {
  const proyecto = info.project.name
  let origen: { id: string }
  ;({ origen, duena, lead } = await prepararGuardado(proyecto, 'fichabuscar'))
  const otra = correoDePrueba(`otra-fichabuscar-${proyecto}`)
  await crearPersona({
    email: otra,
    contrasena: CONTRASENA,
    nombre: 'Otra Privada',
    invitada: true,
  })
  const deLaDuena = idDePersona(duena)
  const l = literal(lead)
  // Seguimientos: 10 de la dueña (el más nuevo, «Llamada 1»; el 8.º, «Visita por el Ñandú») y uno privado de Otra, más nuevo que todos, con el mismo texto.
  sql(`
    begin;
    set local session_replication_role = replica;
    insert into public.seguimientos (lead_id, usuario_id, tipo_id, titulo, visibilidad, ocurrido_en)
    select ${l}, ${literal(deLaDuena)}, (select id from public.tipos_seguimiento where clave = 'nota'),
           case when g = 8 then 'Visita por el Ñandú' else 'Llamada ' || g end, 'publico', now() - make_interval(hours => g)
      from generate_series(1, 10) g;
    insert into public.seguimientos (lead_id, usuario_id, tipo_id, titulo, visibilidad, ocurrido_en)
    values (${l}, ${literal(idDePersona(otra))}, (select id from public.tipos_seguimiento where clave = 'nota'),
            'Secreto de Otra sobre el ñandú', 'privado', now() - interval '10 minutes');
    commit;`)
  // Cotizaciones: 12 de la dueña; la ficha dibuja las 10 más nuevas («Sembrada 1» a «Sembrada 10»).
  sembrarCotizaciones({ origenId: origen.id, leadId: lead, creadoPor: deLaDuena, cuantas: 12 })
  numeroDeLaDuodecima = sql(
    `select numero from public.cotizaciones where lead_id = ${l} and titulo = 'Sembrada 12'`,
  )
  // Vehículos: 5 vinculados, uno tras otro; el grupo dibuja los 3 más recientes y el primero (con su VIN) queda fuera.
  vin = `E2EBUSC${String(Date.now()).slice(-8)}`
  const ids = sql(`
    insert into public.vehiculos (origen_id, titulo, vin)
    select ${literal(origen.id)}, 'Buscable ' || g, case when g = 1 then ${literal(vin)} end from generate_series(1, 5) g
    returning id, titulo;`)
    .split('\n')
    .map((fila) => fila.split('|'))
    .sort((a, b) => (a[1] ?? '').localeCompare(b[1] ?? ''))
  for (const [id] of ids) {
    await vincular(id ?? '', lead)
  }
  // Oportunidades: 12 abiertas en «Nuevo» (la primera en entrar, la más vieja: «Oportunidad zafiro») y una en «Ganado»; cada columna dibuja 3.
  const embudo = await embudoPorDefecto(duena)
  sql(`
    insert into public.oportunidades (lead_id, usuario_id, embudo_id, etapa_id, titulo, moneda)
    select ${l}, ${literal(deLaDuena)}, ${literal(embudo.id)}, ${literal(etapa(embudo, 'Nuevo'))},
           case when g = 1 then 'Oportunidad zafiro' else 'Oportunidad ' || g end, 'USD'
      from generate_series(1, 12) g;
    insert into public.oportunidades (lead_id, usuario_id, embudo_id, etapa_id, titulo, moneda)
    values (${l}, ${literal(deLaDuena)}, ${literal(embudo.id)}, ${literal(etapa(embudo, 'Ganado'))}, 'Oportunidad cerrada', 'USD');`)
})

test.afterAll(async () => {
  await limpiarGuardado()
})

type Bloque = { id: string; nombre: string; seccion: string; rpc: string }

const SEGUIMIENTO: Bloque = {
  id: 'seguimientos-titulo',
  nombre: 'Seguimiento',
  seccion: 'seguimientos',
  rpc: 'lead_seguimientos',
}
const COTIZACIONES: Bloque = {
  id: 'cotizaciones-titulo',
  nombre: 'Cotizaciones',
  seccion: 'cotizaciones',
  rpc: 'cotizaciones_buscar',
}
const VEHICULOS: Bloque = {
  id: 'relacionados-titulo',
  nombre: 'Vehículos',
  seccion: 'vehiculos',
  rpc: 'lead_relacionados',
}
const OPORTUNIDADES: Bloque = {
  id: 'titulo-oportunidades',
  nombre: 'Oportunidades',
  seccion: 'oportunidades',
  rpc: 'lead_oportunidades',
}

// La región del bloque (nombrada por su `h2`) y la fila de su título; por CSS: con la lupa abierta el `h2` queda invisible.
const region = (page: Page, b: Bloque): Locator => page.locator(`[aria-labelledby="${b.id}"]`)
const cabecera = (page: Page, b: Bloque): Locator => page.locator(`#${b.id}`).locator('..')
const campoDe = (page: Page, b: Bloque): Locator =>
  region(page, b).getByRole('searchbox', { name: `Buscar en ${b.nombre}` })
const alto = async (lugar: Locator): Promise<number> => (await lugar.boundingBox())?.height ?? -1

async function irAlBloque(page: Page, b: Bloque): Promise<void> {
  await entrar(page, duena)
  await page.goto(`/leads/${lead}?seccion=${b.seccion}`)
  await expect(region(page, b)).toBeVisible()
}

// Abre la lupa (antes de hidratar el clic no vale: se insiste) y comprueba que el bloque y su cabecera no cambian de alto.
async function abrirLaLupa(page: Page, b: Bloque): Promise<Locator> {
  const campo = campoDe(page, b)
  await esperarDosCuadros(page)
  const antes = [await alto(region(page, b)), await alto(cabecera(page, b))]
  await expect(async () => {
    if (!(await campo.isVisible())) {
      await region(page, b)
        .getByRole('button', { name: `Buscar en ${b.nombre}` })
        .click()
    }
    await expect(campo).toBeFocused({ timeout: 1000 })
  }).toPass()
  await esperarDosCuadros(page)
  expect([await alto(region(page, b)), await alto(cabecera(page, b))]).toEqual(antes)
  return campo
}

// Escribe el término y espera la respuesta de la RPC del bloque que lo lleva (nunca la URL: el término llega a la URL antes de leer).
async function buscar(page: Page, campo: Locator, rpc: string, texto: string): Promise<void> {
  const respuesta = page.waitForResponse(
    (r) =>
      esRpc(rpc)(r) &&
      (r.request().postData() ?? '').includes(`"p_texto":${JSON.stringify(texto)}`),
  )
  await campo.fill(texto)
  expect((await respuesta).ok()).toBe(true)
}

// El vacío por búsqueda y «Limpiar búsqueda»: la lupa queda abierta, vacía y con el foco.
async function vacioYLimpiar(page: Page, b: Bloque, campo: Locator): Promise<void> {
  await buscar(page, campo, b.rpc, 'qxjwv')
  await expect(region(page, b).getByText('Nada con «qxjwv»')).toBeVisible()
  await region(page, b).getByRole('button', { name: 'Limpiar búsqueda' }).click()
  await expect(campo).toHaveValue('')
  await expect(campo).toBeFocused()
}

const seguimientosDelBloque = (page: Page): Locator =>
  region(page, SEGUIMIENTO)
    .getByRole('region', { name: 'Seguimientos', exact: true })
    .getByRole('article')

test('E1 Seguimiento: encuentra el 8.º sin tildes, nunca el privado de otra persona, y Esc vuelve a lo de siempre', async ({
  page,
}) => {
  await irAlBloque(page, SEGUIMIENTO)
  await expect(seguimientosDelBloque(page)).toHaveCount(3)
  await expect(seguimientosDelBloque(page).first()).toHaveAccessibleName('Llamada 1')
  const campo = await abrirLaLupa(page, SEGUIMIENTO)

  await buscar(page, campo, SEGUIMIENTO.rpc, 'nandu')
  await expect(seguimientosDelBloque(page)).toHaveCount(1)
  await expect(seguimientosDelBloque(page).first()).toHaveAccessibleName('Visita por el Ñandú')
  await expect(page).toHaveURL(/buscar_seguimientos=nandu/)
  // El privado de Otra no aparece ni con su propio texto.
  await buscar(page, campo, SEGUIMIENTO.rpc, 'secreto')
  await expect(region(page, SEGUIMIENTO).getByText('Nada con «secreto»')).toBeVisible()

  await vacioYLimpiar(page, SEGUIMIENTO, campo)
  await expect(seguimientosDelBloque(page)).toHaveCount(3)
  await page.keyboard.press('Escape')
  await expect(
    region(page, SEGUIMIENTO).getByRole('button', { name: 'Buscar en Seguimiento' }),
  ).toBeFocused()
  await expect(page).not.toHaveURL(/buscar_seguimientos/)
})

test('E2 «Ver todos» lleva el término de la lupa y su campo filtra la lista; cerrar el drawer lo limpia', async ({
  page,
}) => {
  await irAlBloque(page, SEGUIMIENTO)
  const campo = await abrirLaLupa(page, SEGUIMIENTO)
  await buscar(page, campo, SEGUIMIENTO.rpc, 'llamada')
  await expect(seguimientosDelBloque(page)).toHaveCount(3)
  await verTodosLosSeguimientos(page).click()
  const drawer = drawerDeTodos(page)
  await expect(drawer).toBeVisible()
  const campoDelDrawer = drawer.getByRole('searchbox', { name: 'Buscar en los seguimientos' })
  await expect(campoDelDrawer).toHaveValue('llamada')
  await expect(page).toHaveURL(/todos=seguimientos.*q=llamada|q=llamada.*todos=seguimientos/)
  const delDrawer = drawer.getByRole('article')
  await expect(delDrawer).toHaveCount(9)

  await buscar(page, campoDelDrawer, SEGUIMIENTO.rpc, 'nandu')
  await expect(delDrawer).toHaveCount(1)
  await expect(delDrawer.first()).toHaveAccessibleName('Visita por el Ñandú')
  await buscar(page, campoDelDrawer, SEGUIMIENTO.rpc, 'secreto')
  await expect(drawer.getByText('Nada con «secreto»')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page).not.toHaveURL(/todos=|[?&]q=/)
})

const tarjetas = (page: Page): Locator =>
  page.getByRole('list', { name: 'Cotizaciones del lead' }).locator('article')

test('E3 Cotizaciones: encuentra la 12.ª, con más de 10 lleva al listado con el término, y el vacío vuelve a las 10', async ({
  page,
}) => {
  await irAlBloque(page, COTIZACIONES)
  await expect(tarjetas(page)).toHaveCount(10)
  const campo = await abrirLaLupa(page, COTIZACIONES)

  await buscar(page, campo, COTIZACIONES.rpc, 'sembrada')
  await expect(tarjetas(page)).toHaveCount(10)
  await expect(
    region(page, COTIZACIONES).getByRole('link', { name: 'Ver todas en Cotizaciones' }),
  ).toHaveAttribute('href', `/cotizaciones?lead=${lead}&q=sembrada`)
  await buscar(page, campo, COTIZACIONES.rpc, 'sembrada 12')
  await expect(tarjetas(page)).toHaveCount(1)
  await expect(tarjetas(page).first()).toContainText(`N.º ${numeroDeLaDuodecima}`)

  await vacioYLimpiar(page, COTIZACIONES, campo)
  await expect(tarjetas(page)).toHaveCount(10)
  await expect(region(page, COTIZACIONES).getByRole('link', { name: 'Ver más' })).toHaveAttribute(
    'href',
    `/cotizaciones?lead=${lead}`,
  )
})

const vinculados = (page: Page): Locator =>
  region(page, VEHICULOS).getByRole('region', { name: 'Vinculado', exact: true })

test('E4 Vehículos: encuentra por VIN el vinculado que el grupo no dibuja, y el vacío vuelve a los 3', async ({
  page,
}) => {
  await irAlBloque(page, VEHICULOS)
  await expect(vinculados(page).getByRole('listitem')).toHaveCount(3)
  await expect(vinculados(page).getByRole('link', { name: 'Buscable 1' })).toHaveCount(0)
  const campo = await abrirLaLupa(page, VEHICULOS)

  await buscar(page, campo, VEHICULOS.rpc, vin.toLowerCase())
  await expect(vinculados(page).getByRole('listitem')).toHaveCount(1)
  await expect(vinculados(page).getByRole('link', { name: 'Buscable 1' })).toBeVisible()

  await vacioYLimpiar(page, VEHICULOS, campo)
  await expect(vinculados(page).getByRole('listitem')).toHaveCount(3)
})

const oportunidades = (page: Page): Locator =>
  region(page, OPORTUNIDADES)
    .getByRole('group', { name: /^Etapas de «/ })
    .getByRole('article')

// La tarjeta cabe en la fila de columnas: en escritorio la fila se corre de costado hasta la primera etapa con algo encontrado.
async function dentroDeLaFila(page: Page, tarjeta: Locator): Promise<boolean> {
  const fila = await region(page, OPORTUNIDADES)
    .getByRole('group', { name: /^Etapas de «/ })
    .boundingBox()
  const caja = await tarjeta.boundingBox()
  return (
    fila !== null &&
    caja !== null &&
    caja.x >= fila.x - 1 &&
    caja.x + caja.width <= fila.x + fila.width + 1
  )
}

test('E5 Oportunidades: encuentra por título la que la columna no dibuja y por el nombre de su etapa, a la vista', async ({
  page,
}) => {
  await irAlBloque(page, OPORTUNIDADES)
  // La primera página trae las abiertas: «Nuevo» dibuja 3 y la de «Ganado» no llega.
  await expect(oportunidades(page)).toHaveCount(3)
  await expect(
    region(page, OPORTUNIDADES).getByRole('article', { name: 'Oportunidad cerrada' }),
  ).toHaveCount(0)
  const campo = await abrirLaLupa(page, OPORTUNIDADES)

  await buscar(page, campo, OPORTUNIDADES.rpc, 'zafiro')
  await expect(oportunidades(page)).toHaveCount(1)
  await expect(oportunidades(page).first()).toHaveAccessibleName('Oportunidad zafiro')
  await buscar(page, campo, OPORTUNIDADES.rpc, 'ganado')
  await expect(oportunidades(page)).toHaveCount(1)
  await expect(oportunidades(page).first()).toHaveAccessibleName('Oportunidad cerrada')
  // «Ganado» va al final del embudo: lo encontrado no queda detrás de las columnas vacías.
  await expect.poll(() => dentroDeLaFila(page, oportunidades(page).first())).toBe(true)

  await vacioYLimpiar(page, OPORTUNIDADES, campo)
  await expect(oportunidades(page)).toHaveCount(3)
})
