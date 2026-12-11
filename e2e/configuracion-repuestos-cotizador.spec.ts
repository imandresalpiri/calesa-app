// @sin-celular-archivo: Configuración se usa en escritorio; la persona pidió no probarla en celular (2026-11-08)
import { expect, test } from './soporte/prueba'
import { CONTRASENA, entrar } from './soporte/alta'
import { borrarPersonasDePrueba, correoDePrueba, crearDuenaDePrueba } from './soporte/base'
import { sql } from './soporte/sql'

// Configuración › Repuestos › «Cotizador» (8.12-2): quien tiene `repuestos.configurar` abre la sub-ruta del cotizador, publica la fórmula (la vigente sale primera en el
// historial y «Publicar cambios» se apaga hasta que algo cambie), agrega un tramo de logística en USD y uno que se cruza con él no se agrega: la base lo
// dice en «Desde». Los tramos de la prueba van desde 900 000 para no cruzarse con los de otro spec (D27); la configuración publicada la borra
// `borrarPersonasDePrueba()` (su `creado_por` es la dueña de prueba). Lo que escribe cada rol lo prueba `supabase/tests/areas/repuestos/cotizador-configuracion.sql`.
test.describe.configure({ mode: 'serial' })

let duena = ''
const limpiarTramos = () => {
  sql('delete from public.repuestos_tramos_logistica where costo_min >= 900000')
}
// El tope de 20 tablas de ayuda es de toda la base: ningún spec deja las suyas.
const AYUDA_E2E = 'Ayuda E2E'
const limpiarAyudas = () => {
  sql(`delete from public.repuestos_cotizador_ayudas where titulo like '${AYUDA_E2E}%'`)
}

test.beforeAll(async ({}, info) => {
  limpiarTramos()
  limpiarAyudas()
  await borrarPersonasDePrueba()
  duena = correoDePrueba(`duena-cotizador-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Repuestos' })
})

test.afterAll(async () => {
  limpiarTramos()
  limpiarAyudas()
  await borrarPersonasDePrueba()
})

test('publicar la fórmula y agregar un tramo; uno que se cruza no se agrega', async ({ page }) => {
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos/configuracion/cotizador')
  await expect(
    page.getByRole('heading', { name: 'Configuración de repuestos', level: 1 }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fórmula', level: 2 })).toBeVisible()

  await page.getByLabel('Factor de importado').fill('1,4321')
  await page.getByLabel('Recargo local (%)').fill('12,5')
  await page.getByLabel('Redondeo').fill('1')
  const publicar = page.getByRole('button', { name: 'Publicar cambios' })
  await publicar.click()
  await expect(page.getByText('Configuración publicada.')).toBeVisible()
  const vigente = page.getByRole('listitem').filter({ hasText: 'Vigente' })
  await expect(vigente).toContainText('1,4321')
  await expect(vigente).toContainText(/12,5\s?%/)
  await expect(publicar).toBeDisabled()

  const tramos = page.getByRole('region', { name: 'Tramos en USD' })
  const dialogo = page.getByRole('dialog', { name: 'Agregar tramo en USD' })
  await tramos.getByRole('button', { name: 'Agregar tramo en USD' }).click()
  await dialogo.getByLabel('Desde').fill('910000')
  await dialogo.getByLabel('Hasta').fill('920000')
  await dialogo.getByLabel('Logística').fill('15')
  await dialogo.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(dialogo).toBeHidden()
  await expect(tramos.getByRole('listitem').filter({ hasText: '910.000,00' })).toContainText(
    '920.000,00',
  )

  await tramos.getByRole('button', { name: 'Agregar tramo en USD' }).click()
  await dialogo.getByLabel('Desde').fill('915000')
  await dialogo.getByLabel('Hasta').fill('930000')
  await dialogo.getByLabel('Logística').fill('20')
  await dialogo.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(
    dialogo.getByText('Ese tramo se cruza con otro de USD (de 910000,00 a 920000,00).'),
  ).toBeVisible()
  await expect(dialogo).toBeVisible()
})

test('agregar, editar y desactivar una tabla de ayuda; un cambio ajeno da conflicto y lo escrito queda', async ({
  page,
}, info) => {
  const titulo = `${AYUDA_E2E} ${info.project.name}`
  await entrar(page, duena, { fresco: true })
  await page.goto('/repuestos/configuracion/cotizador')
  const seccion = page.getByRole('region', { name: 'Ayuda al cotizar' })
  const tarjeta = seccion.getByRole('listitem').filter({ hasText: titulo })

  // Crear: dos filas, una con «Hasta». La tarjeta las resume en su orden (las filas embebidas, por `orden`).
  await seccion.getByRole('button', { name: 'Agregar tabla de ayuda' }).click()
  const nueva = page.getByRole('dialog', { name: 'Agregar tabla de ayuda' })
  await nueva.getByLabel('Título').fill(titulo)
  await nueva.getByLabel('Moneda').selectOption('USD')
  await nueva
    .getByRole('group', { name: 'Fila 1' })
    .getByLabel('Texto')
    .fill('Parachoque del./tras.')
  await nueva.getByRole('group', { name: 'Fila 1' }).getByLabel('Monto').fill('150')
  await nueva.getByRole('button', { name: 'Agregar fila' }).click()
  await nueva.getByRole('group', { name: 'Fila 2' }).getByLabel('Texto').fill('Chaperío')
  await nueva.getByRole('group', { name: 'Fila 2' }).getByLabel('Monto').fill('900')
  await nueva.getByRole('group', { name: 'Fila 2' }).getByLabel('Hasta').fill('2500')
  await nueva.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(nueva).toBeHidden()
  await expect(tarjeta).toContainText(
    /Parachoque del\.\/tras\. .*150,00.* · Chaperío .*900,00.* – .*2\.500,00/,
  )

  // Editar: renombrar y quitar la primera fila.
  const editar = page.getByRole('dialog', { name: 'Editar tabla de ayuda' })
  await tarjeta.getByRole('button', { name: `Editar la tabla «${titulo}»` }).click()
  await editar.getByLabel('Título').fill(`${titulo} bis`)
  await editar.getByRole('button', { name: 'Quitar la fila 1' }).click()
  await editar.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(editar).toBeHidden()
  await expect(tarjeta).toContainText(`${titulo} bis`)
  await expect(tarjeta).not.toContainText('Parachoque')

  // Desactivar: la insignia lo dice.
  await tarjeta.getByRole('button', { name: `Editar la tabla «${titulo} bis»` }).click()
  await editar.getByRole('switch', { name: 'Activa' }).click()
  await editar.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(editar).toBeHidden()
  await expect(tarjeta.getByText('Desactivada', { exact: true })).toBeVisible()

  // Conflicto: otra persona la cambia con el modal abierto. «Recargar» trae la versión nueva y lo escrito queda.
  await tarjeta.getByRole('button', { name: `Editar la tabla «${titulo} bis»` }).click()
  await editar.getByLabel('Título').fill(`${titulo} ter`)
  sql(`update public.repuestos_cotizador_ayudas set activa = true where titulo = '${titulo} bis'`)
  await editar.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(
    editar.getByText('Otra persona cambió esta tabla de ayuda. Recarga para ver lo nuevo.'),
  ).toBeVisible()
  await editar.getByRole('button', { name: 'Recargar' }).click()
  await expect(editar.getByLabel('Título')).toHaveValue(`${titulo} ter`)
  await editar.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(editar).toBeHidden()
  await expect(tarjeta).toContainText(`${titulo} ter`)
})
