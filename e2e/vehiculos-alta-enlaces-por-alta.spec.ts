import { expect, test } from './soporte/prueba'
import {
  desmontarSubasta,
  ficha,
  otroCopart,
  prepararSubasta,
  simularApibara,
  type EstadoDeApibara,
} from './soporte/apibara'
import { enlacesPorAltaDe } from './soporte/enlaces-por-alta'
import { entrar } from './soporte/inventario'

// @sin-celular-archivo: los enlaces por alta se fijan en Configuración, que no se prueba en el celular (e2e.md)

// Los enlaces por alta de un origen de subasta (docs/GLOSARIO.md › «Enlaces por alta»): de fábrica 1 (el alta trae de a un enlace); la dueña lo
// sube a 3 en la pestaña «Alta» del origen y el alta vuelve al pegado de varias líneas, con su tope y «Revisar y guardar».
let duena = ''
let subasta = { id: '', nombre: '' }
let apibaraAntes: EstadoDeApibara

test.beforeAll(async ({}, info) => {
  ;({ duena, subasta, apibaraAntes } = await prepararSubasta(info.project.name))
})

test.afterAll(async () => {
  await desmontarSubasta(apibaraAntes)
})

test('E2E subir los enlaces por alta a 3 devuelve el pegado de varias líneas con su tope', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await entrar(page, duena)
  await page.goto(`/configuracion/origenes/${subasta.id}/alta`)
  const tarjeta = page.getByRole('region', { name: 'Enlaces por alta', exact: true })
  await expect(tarjeta).toContainText('1 (de fábrica)')

  await tarjeta.getByRole('button', { name: 'Editar Enlaces por alta', exact: true }).click()
  await expect(page).toHaveURL(/panel=enlaces-por-alta/)
  const modal = page.getByRole('dialog', { name: 'Enlaces por alta', exact: true })
  const numero = modal.getByRole('spinbutton', { name: 'Enlaces por alta', exact: true })
  await numero.fill('21')
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(modal.getByText('Escribe un número de 1 a 20.')).toBeVisible()
  await numero.fill('3')
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(modal).toBeHidden()
  await expect(page.getByText('Enlaces por alta guardados.')).toBeVisible()
  await expect(tarjeta).toContainText('Hasta 3, uno por línea')
  expect(enlacesPorAltaDe(subasta.id)).toBe('3')

  await simularApibara(page, (entrada) =>
    ficha(
      otroCopart({
        title: `2020 TOPE ${entrada}`,
        lot_number: entrada,
        vin: `1HGCM8263${entrada}`,
      }),
    ),
  )
  await page.goto(`/vehiculos?origen=${subasta.id}&panel=nuevo`)
  const alta = page.getByRole('dialog', { name: 'Nuevo vehículo' })
  const pegado = alta.getByLabel('Enlaces, VIN o lotes')
  await expect(pegado).toBeVisible()
  await expect(alta.getByText('Uno por línea, hasta 3.')).toBeVisible()
  await pegado.fill(['31111111', '32222222', '33333333', '34444444'].join('\n'))
  await alta.getByRole('button', { name: 'Traer datos' }).click()
  await expect(alta.getByText('Se consultaron las primeras 3; quedaron fuera 1.')).toBeVisible()
  const lista = alta.getByRole('list', { name: 'Resultado por línea' })
  await expect(lista.getByRole('listitem')).toHaveCount(3)
  await expect(lista.getByRole('button', { name: 'Revisar y guardar' })).toHaveCount(3)
})
