import { expect, test } from './soporte/prueba'
import { entrar } from './soporte/alta'
import { sql } from './soporte/sql'
import {
  CLIENTE_DEL_PROYECTO,
  limpiarMencionesDeAgenda,
  prepararMencionesDeAgenda,
  TITULO_DE_LA_TAREA,
  TITULO_DEL_EVENTO,
  TITULO_DEL_RECORDATORIO,
  VEHICULO_DEL_PROYECTO,
  type TerrenoDeMencionesDeAgenda,
} from './soporte/chat-menciones-de-agenda'

// El chat (T708): «#» también menciona un recordatorio propio, un evento, una tarea y un proyecto de repuestos. Ana los busca y los envía; tocar uno de
// la agenda abre su panel en `/chat` sin perder el hilo, y el proyecto es un enlace a su página. Luis lee lo que no ve sin un dato («un evento que no
// puedes ver»), ve la tarea de la que es responsable y no encuentra proyectos sin `repuestos.ver`. Un recordatorio borrado: Ana, que lo vería, lee «ya
// no existe»; Luis sigue leyendo «no puedes ver».
test.describe.configure({ mode: 'serial' })

let t: TerrenoDeMencionesDeAgenda

test.beforeAll(async ({}, info) => {
  t = await prepararMencionesDeAgenda(info.project.name)
})

test.afterAll(async () => {
  await limpiarMencionesDeAgenda()
})

test('E2E: Ana busca y envía las cuatro menciones nuevas, con teclado y con el ratón', async ({
  page,
}) => {
  await entrar(page, t.ana.email)
  await page.goto(`/chat?c=${t.conLaDuena}`)
  const campo = page.getByRole('textbox', { name: 'Mensaje' })
  const hilo = page.getByRole('log', { name: 'Mensajes' })
  const selector = page.getByRole('listbox', { name: 'Menciones' })

  // El recordatorio, con el teclado.
  await campo.fill('Mira #zafiro')
  await expect(selector.getByRole('group', { name: 'Recordatorios' })).toBeVisible()
  await expect(selector.getByRole('option', { name: /Llamar zafiro E2E/ })).toBeVisible()
  await campo.press('ArrowDown')
  await campo.press('Enter')
  await expect(campo).toHaveValue(`Mira #${TITULO_DEL_RECORDATORIO} `)

  // El evento y la tarea, con el clic.
  await campo.pressSequentially('#rubi')
  await expect(selector.getByRole('group', { name: 'Eventos' })).toBeVisible()
  await selector.getByRole('option', { name: /Visita rubi E2E/ }).click()
  await campo.pressSequentially('#onix')
  await expect(selector.getByRole('group', { name: 'Tareas' })).toBeVisible()
  await selector.getByRole('option', { name: /Revisar onix E2E/ }).click()

  // El proyecto, por el nombre del cliente: la opción dice el número y el vehículo.
  await campo.pressSequentially('#Teodora')
  await expect(selector.getByRole('group', { name: 'Proyectos de repuestos' })).toBeVisible()
  const proyecto = selector.getByRole('option', {
    name: new RegExp(`^${t.numeroDelProyecto} ${VEHICULO_DEL_PROYECTO}`),
  })
  await expect(proyecto).toContainText(CLIENTE_DEL_PROYECTO)
  await proyecto.click()
  await expect(campo).toHaveValue(
    `Mira #${TITULO_DEL_RECORDATORIO} #${TITULO_DEL_EVENTO} #${TITULO_DE_LA_TAREA} #${t.numeroDelProyecto} ${VEHICULO_DEL_PROYECTO} `,
  )
  await campo.press('Enter')

  await expect(
    hilo.getByRole('button', { name: `Abrir recordatorio ${TITULO_DEL_RECORDATORIO}` }),
  ).toBeVisible()
  await expect(
    hilo.getByRole('button', { name: `Abrir evento ${TITULO_DEL_EVENTO}` }),
  ).toBeVisible()
  await expect(
    hilo.getByRole('button', { name: `Abrir tarea ${TITULO_DE_LA_TAREA}` }),
  ).toBeVisible()
  await expect(
    hilo.getByRole('link', { name: `Abrir proyecto de repuestos ${t.numeroDelProyecto}` }),
  ).toHaveAttribute('href', `/repuestos/${t.proyecto}`)
  await expect(hilo.getByText('#[')).toHaveCount(0)
  await expect(hilo.getByText('No enviado')).toHaveCount(0)
})

test('E2E: tocar una mención de la agenda abre su panel en el chat y cerrarlo vuelve al hilo; el proyecto lleva a su página', async ({
  page,
}) => {
  await entrar(page, t.ana.email)
  await page.goto(`/chat?c=${t.conLuis}`)
  const campo = page.getByRole('textbox', { name: 'Mensaje' })
  const hilo = page.getByRole('log', { name: 'Mensajes' })
  // Un borrador sin enviar: si el hilo se volviera a montar al abrir o cerrar un panel, se perdería.
  await campo.fill('Borrador sin enviar')

  const casos = [
    {
      nombre: `Abrir recordatorio ${TITULO_DEL_RECORDATORIO}`,
      clave: 'recordatorio',
      id: t.recordatorio,
      panel: 'Recordatorio',
      titulo: TITULO_DEL_RECORDATORIO,
    },
    {
      nombre: `Abrir evento ${TITULO_DEL_EVENTO}`,
      clave: 'evento',
      id: t.evento,
      panel: 'Evento',
      titulo: TITULO_DEL_EVENTO,
    },
    {
      nombre: `Abrir tarea ${TITULO_DE_LA_TAREA}`,
      clave: 'tarea',
      id: t.tarea,
      panel: 'Tarea',
      titulo: TITULO_DE_LA_TAREA,
    },
  ]
  for (const caso of casos) {
    await hilo.getByRole('button', { name: caso.nombre }).click()
    await expect(page).toHaveURL(new RegExp(`/chat\\?c=${t.conLuis}&${caso.clave}=${caso.id}$`))
    const panel = page.getByRole('dialog', { name: caso.panel, exact: true })
    await expect(panel.getByRole('heading', { name: caso.titulo })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(new RegExp(`/chat\\?c=${t.conLuis}$`))
    await expect(campo).toHaveValue('Borrador sin enviar')
  }

  await hilo
    .getByRole('link', { name: `Abrir proyecto de repuestos ${t.numeroDelProyecto}` })
    .click()
  await expect(page).toHaveURL(new RegExp(`/repuestos/${t.proyecto}$`))
})

test('E2E: Luis lee lo que no ve sin un dato, ve su tarea y no encuentra proyectos', async ({
  page,
}) => {
  await entrar(page, t.luis.email)
  await page.goto(`/chat?c=${t.conLuis}`)
  const hilo = page.getByRole('log', { name: 'Mensajes' })
  for (const texto of [
    'un recordatorio que no puedes ver',
    'un evento que no puedes ver',
    'un proyecto de repuestos que no puedes ver',
  ]) {
    await expect(hilo.getByText(texto)).toBeVisible()
    await expect(hilo.getByRole('button', { name: texto })).toHaveCount(0)
    await expect(hilo.getByRole('link', { name: texto })).toHaveCount(0)
  }
  await expect(
    hilo.getByRole('button', { name: `Abrir tarea ${TITULO_DE_LA_TAREA}` }),
  ).toBeVisible()
  // Ni el título ni el id de lo que no ve: el DOM entero no los trae.
  for (const oculto of [TITULO_DEL_RECORDATORIO, TITULO_DEL_EVENTO, VEHICULO_DEL_PROYECTO]) {
    await expect(page.getByText(oculto)).toHaveCount(0)
  }
  await expect(page.locator(`[href*="${t.proyecto}"]`)).toHaveCount(0)

  const campo = page.getByRole('textbox', { name: 'Mensaje' })
  const selector = page.getByRole('listbox', { name: 'Menciones' })
  await campo.fill('#Teodora')
  await expect(selector.getByText('No encontramos nada con ese texto.')).toBeVisible()
  await expect(selector.getByRole('group', { name: 'Proyectos de repuestos' })).toHaveCount(0)
})

test('E2E: un recordatorio borrado se lee «ya no existe» sólo para quien lo vería', async ({
  page,
}) => {
  sql(`update public.recordatorios set eliminado_en = now() where id = '${t.recordatorio}'`)
  await entrar(page, t.ana.email)
  await page.goto(`/chat?c=${t.conLuis}`)
  const hilo = page.getByRole('log', { name: 'Mensajes' })
  await expect(hilo.getByText('un recordatorio que ya no existe')).toBeVisible()
  await expect(hilo.getByRole('button', { name: /Abrir recordatorio/ })).toHaveCount(0)

  await page.context().clearCookies()
  await entrar(page, t.luis.email, { fresco: true })
  await page.goto(`/chat?c=${t.conLuis}`)
  await expect(hilo.getByText('un recordatorio que no puedes ver')).toBeVisible()
  await expect(hilo.getByText('un recordatorio que ya no existe')).toHaveCount(0)
})
