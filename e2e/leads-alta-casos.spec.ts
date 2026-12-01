import { expect, test, type Page } from './soporte/prueba'
import {
  abrirConN,
  crearElLead,
  crearYCerrar,
  dialogo,
  dialogoDeLeadCreado,
  entrar,
  limpiarAlta,
  prepararAlta,
  CONTRASENA,
  type PersonasDelAlta,
} from './soporte/alta'
import { esperarDosCuadros } from './soporte/barra-de-filtros'
import { borrarCamposDeLeadDePrueba } from './soporte/leads'
import {
  codigoDePaisDeLaEmpresa,
  crearCampoDePrueba,
  dejarActivosLosOrigenes,
  leadsConTelefono,
  sesionDe,
  telefonoAlAzar,
} from './soporte/leads-alta'

// Lo que no sale bien a la primera, contra la app compilada y el Supabase local.
test.describe.configure({ mode: 'serial' })

let personas: PersonasDelAlta
let restaurar = async () => {}
let codigo = ''

test.beforeAll(async ({}, info) => {
  const terreno = await prepararAlta(`${info.project.name}-casos`)
  personas = terreno.personas
  restaurar = terreno.restaurarCatalogos
  codigo = await codigoDePaisDeLaEmpresa()
})

test.afterAll(async () => {
  await limpiarAlta(restaurar)
})

const nuevoNumero = () => {
  const nacional = telefonoAlAzar()
  return { nacional, normalizado: `${codigo}${nacional}` }
}

// Llena el teléfono y el nombre del alta.
async function llenarDatos(page: Page, telefono: string, nombre: string) {
  const panel = dialogo(page)
  await panel.getByLabel('Teléfono principal').fill(telefono)
  await panel.getByLabel('Nombre', { exact: true }).fill(nombre)
}

// @sin-celular: igual en pasos y elementos en escritorio y celular, y su JS del celular lo ejecuta otra prueba que se queda (scripts/comparar-anchos.mjs, 5a-fix-3)
test('se cae la conexión al guardar: el modal lo conserva todo y guarda una sola vez al volver', async ({
  page,
  context,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  const nombre = `E2E Sin red ${info.project.name}`
  await entrar(page, personas.duena)
  await abrirConN(page)
  const panel = dialogo(page)
  await llenarDatos(page, nacional, nombre)

  await context.setOffline(true)
  await crearElLead(page)
  await expect(panel.getByText(/No hay conexión\. Lo que escribiste sigue acá/)).toBeVisible()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Nombre', { exact: true })).toHaveValue(nombre)
  expect(await leadsConTelefono(normalizado)).toHaveLength(0)

  await context.setOffline(false)
  await expect(dialogoDeLeadCreado(page)).toHaveAccessibleName(`Lead creado · ${nombre}`)
  expect(await leadsConTelefono(normalizado)).toHaveLength(1)
})

test('la respuesta se perdió pero el lead entró: reintentar no duplica', async ({ page }, info) => {
  const { nacional, normalizado } = nuevoNumero()
  await entrar(page, personas.duena)
  await abrirConN(page)
  const panel = dialogo(page)
  const nombre = `E2E Respuesta perdida ${info.project.name}`
  // La verificación del teléfono (una action, 400 ms después de tipear) termina antes del alta: si saliera después de que el alta
  // perdida entró, encontraría ese lead y frenaría el reintento (`docs/PENDIENTES.md`).
  const verificado = page.waitForResponse(
    (r) => r.request().method() === 'POST' && (r.request().postData() ?? '').includes(nacional),
  )
  await llenarDatos(page, nacional, nombre)
  await verificado

  // El servidor recibe y guarda; el navegador nunca ve la respuesta (una vez). Sólo el alta: la
  // verificación del teléfono (con su espera de 400 ms) también es una action y puede salir después
  // de instalar la ruta; el alta es la que lleva el nombre.
  let perdida = false
  await page.route('**/*', async (ruta) => {
    const pedido = ruta.request()
    if (
      !perdida &&
      pedido.method() === 'POST' &&
      pedido.headers()['next-action'] &&
      (pedido.postData() ?? '').includes(nombre)
    ) {
      perdida = true
      await ruta.fetch()
      await ruta.abort('failed')
      return
    }
    await ruta.continue()
  })
  await crearElLead(page)
  await expect(panel.getByText(/No pudimos llegar al servidor/)).toBeVisible()
  expect(await leadsConTelefono(normalizado)).toHaveLength(1)
  await expect(panel.getByLabel('Nombre', { exact: true })).toHaveValue(nombre)

  await panel.getByRole('button', { name: 'Reintentar' }).click()
  await expect(dialogoDeLeadCreado(page)).toHaveAccessibleName(`Lead creado · ${nombre}`)
  expect(await leadsConTelefono(normalizado)).toHaveLength(1)
})

// @sin-celular: igual en pasos y elementos en escritorio y celular, y su JS del celular lo ejecuta otra prueba que se queda (scripts/comparar-anchos.mjs, 5a-fix-3)
test('cerrar con algo escrito pregunta, y recargar no pierde lo tipeado', async ({
  page,
}, info) => {
  const { nacional } = nuevoNumero()
  const nombre = `E2E Borrador ${info.project.name}`
  await entrar(page, personas.duena)
  await abrirConN(page)
  const panel = dialogo(page)
  await panel.getByLabel('Teléfono principal').fill(nacional)
  await panel.getByLabel('Nombre', { exact: true }).fill(nombre)

  // Esc pregunta en el pie del mismo modal; «Seguir editando» vuelve con todo.
  await esperarDosCuadros(page)
  await page.keyboard.press('Escape')
  await expect(panel.getByText('Tienes cambios sin guardar.')).toBeVisible()
  await panel.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(panel.getByRole('button', { name: 'Crear lead' })).toBeVisible()
  await expect(panel.getByLabel('Teléfono principal')).toHaveValue(nacional)
  await expect(panel.getByLabel('Nombre', { exact: true })).toHaveValue(nombre)

  // Recargar la pantalla: vuelve del borrador, avisando.
  await page.reload()
  await abrirConN(page)
  await expect(panel.getByLabel('Nombre', { exact: true })).toHaveValue(nombre)
  await expect(page.getByText('Recuperamos lo que habías escrito y no guardaste.')).toBeVisible()
  await expect(panel.getByLabel('Teléfono principal')).toHaveValue(nacional)
})

test('un campo requerido propio vacío se dice junto al campo y lleva el foco', async ({
  page,
}, info) => {
  const { nacional } = nuevoNumero()
  await crearCampoDePrueba({
    clave: 'e2e_signo',
    etiqueta: 'E2E Signo',
    tipo: 'opcion',
    requerido: true,
    opciones: [
      { clave: 'leo', etiqueta: 'Leo' },
      { clave: 'aries', etiqueta: 'Aries' },
    ],
  })
  try {
    await entrar(page, personas.duena)
    await abrirConN(page)
    const panel = dialogo(page)
    // Sin grupo, va en su tarjeta, «Otros datos», a la vista.
    const signo = panel
      .getByRole('region', { name: 'Otros datos' })
      .getByLabel('E2E Signo (obligatorio)')
    await expect(signo).toBeVisible()
    await llenarDatos(page, nacional, `E2E Requerido ${info.project.name}`)
    await crearElLead(page)
    await expect(panel.getByText('Este dato es obligatorio.')).toBeVisible()
    await expect(signo).toBeFocused()
    await expect(dialogoDeLeadCreado(page)).toHaveCount(0)

    await signo.selectOption('leo')
    await crearYCerrar(page)
  } finally {
    await borrarCamposDeLeadDePrueba()
  }
})

// @sin-celular: igual en pasos y elementos en escritorio y celular, y su JS del celular lo ejecuta otra prueba que se queda (scripts/comparar-anchos.mjs, 5a-fix-3)
test('sin leads.crear no hay botón, ni atajo, ni URL, y la base lo rechaza', async ({ page }) => {
  await entrar(page, personas.sinCrear)
  await expect(page.getByRole('button', { name: 'Nuevo lead' })).toHaveCount(0)
  await page.keyboard.press('n')
  await expect(dialogo(page)).toHaveCount(0)
  await page.goto('/?panel=nuevo-lead')
  await expect(dialogo(page)).toHaveCount(0)

  const sesion = await sesionDe(personas.sinCrear, CONTRASENA)
  const intento = await sesion.rpc('crear_lead', {
    p_id: crypto.randomUUID(),
    p_lead: { nombre: 'E2E No debería', telefono_principal: '+59179999999' },
  })
  expect(intento.error?.code).toBe('42501')
  const verificar = await sesion.rpc('verificar_telefono', { p_cc: '', p_tel: '+59179999999' })
  expect(verificar.error?.code).toBe('42501')
})

// @sin-celular: igual en pasos y elementos en escritorio y celular, y su JS del celular lo ejecuta otra prueba que se queda (scripts/comparar-anchos.mjs, 5a-fix-3)
test('con orígenes de lead apagados el modal no ofrece el apagado, y sin ninguno se guarda sin origen', async ({
  page,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  try {
    await dejarActivosLosOrigenes(['web'])
    await entrar(page, personas.duena)
    await abrirConN(page)
    const panel = dialogo(page)
    const origenes = panel.getByRole('group', { name: 'Origen del lead' }).getByRole('radio')
    await expect(origenes).toHaveCount(1)
    await expect(origenes).toHaveAccessibleName('Web')

    await page.keyboard.press('Escape')
    await dejarActivosLosOrigenes([])
    await page.reload()
    await abrirConN(page)
    await expect(panel.getByRole('group', { name: 'Origen del lead' })).toHaveCount(0)
    await expect(
      panel.getByText('No hay un origen de lead activo: se guarda sin origen.'),
    ).toBeVisible()
    await llenarDatos(page, nacional, `E2E Sin origen ${info.project.name}`)
    await crearYCerrar(page)
    expect((await leadsConTelefono(normalizado))[0]?.origen_lead_id).toBeNull()
  } finally {
    await dejarActivosLosOrigenes(['facebook', 'web'])
  }
})

// @sin-celular: igual en pasos y elementos en escritorio y celular, y su JS del celular lo ejecuta otra prueba que se queda (scripts/comparar-anchos.mjs, 5a-fix-3)
test('un privado lo llena y lo ve quien queda en la cartera, y no quien sólo ve el lead', async ({
  page,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  const nombre = `E2E Privado ${info.project.name}`
  await crearCampoDePrueba({
    clave: 'e2e_reservado',
    etiqueta: 'E2E Reservado',
    tipo: 'documento',
    soloCartera: true,
  })
  try {
    await entrar(page, personas.duena)
    await abrirConN(page)
    const panel = dialogo(page)
    await llenarDatos(page, nacional, nombre)
    // En su tarjeta, a la vista: quien crea queda en la cartera y lo puede llenar.
    await panel.getByLabel('E2E Reservado (solo la cartera)').fill('CI 4455 LP')
    await crearYCerrar(page)

    const [lead] = await leadsConTelefono(normalizado)
    const delDueno = await sesionDe(personas.duena, CONTRASENA)
    const suyo = await delDueno
      .from('leads_vista')
      .select('atributos')
      .eq('id', lead?.id ?? '')
      .single<{ atributos: Record<string, unknown> }>()
    expect(suyo.data?.atributos).toMatchObject({ e2e_reservado: 'CI 4455 LP' })

    // Ve todos los leads pero no está en la cartera de éste: el privado no le llega.
    const ajena = await sesionDe(personas.veTodos, CONTRASENA)
    const visto = await ajena
      .from('leads_vista')
      .select('nombre, atributos')
      .eq('id', lead?.id ?? '')
      .single<{ nombre: string; atributos: Record<string, unknown> }>()
    expect(visto.data?.nombre).toBe(nombre)
    expect(visto.data?.atributos).not.toHaveProperty('e2e_reservado')
  } finally {
    await borrarCamposDeLeadDePrueba()
  }
})

test('dos personas guardan el mismo teléfono a la vez: una lo crea y la otra ve «existe»', async ({
  page,
  browser,
}, info) => {
  const { nacional, normalizado } = nuevoNumero()
  const otra = await browser.newContext({
    baseURL: String(info.project.use.baseURL),
    locale: 'es-BO',
    timezoneId: 'America/La_Paz',
    ...(page.viewportSize() ? { viewport: page.viewportSize() } : {}),
  })
  const paginaOtra = await otra.newPage()
  try {
    await entrar(page, personas.duena)
    await entrar(paginaOtra, personas.veTodos)
    await abrirConN(page)
    await abrirConN(paginaOtra)
    // Las dos llenan el alta con el teléfono libre.
    await llenarDatos(page, nacional, `E2E Carrera A ${info.project.name}`)
    await llenarDatos(paginaOtra, nacional, `E2E Carrera B ${info.project.name}`)

    await Promise.all([crearElLead(page), crearElLead(paginaOtra)])

    // Una creó; la otra sigue en el alta diciendo que ya existe, con todo lo suyo intacto.
    await expect.poll(async () => (await leadsConTelefono(normalizado)).length).toBe(1)
    // La fila entra antes de que la ganadora muestre su aviso: se espera a que alguna de las dos
    // diga «ya existe» en vez de deducirlo de un aviso que puede no haber llegado todavía.
    const existe = (p: Page) => p.getByText(/Ya existe: E2E Carrera|Lo tiene /)
    const cualPerdio = async () =>
      (await existe(page).isVisible()) ? 'a' : (await existe(paginaOtra).isVisible()) ? 'b' : null
    await expect.poll(cualPerdio).not.toBeNull()
    const perdedora = (await cualPerdio()) === 'a' ? page : paginaOtra
    await expect(existe(perdedora)).toBeVisible()
    await expect(dialogo(perdedora).getByLabel('Nombre', { exact: true })).not.toHaveValue('')
    expect(await leadsConTelefono(normalizado)).toHaveLength(1)
  } finally {
    await otra.close()
  }
})
