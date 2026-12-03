import { expect, test } from './soporte/prueba'
import {
  abrirConN,
  dialogo,
  entrar,
  limpiarAlta,
  prepararAlta,
  type PersonasDelAlta,
} from './soporte/alta'
import { clavesDe, ordenDelTab, pegadoAbajo, tarjetaDelAlta } from './soporte/arriba-y-abajo'
import { esMovil } from './soporte/inventario'
import { capturar } from './soporte/recorrido'
import { literal, sql } from './soporte/sql'

// «Nuevo lead» con un control «Abajo» (docs/GLOSARIO.md › «Acomodo del alta»): «Nombre», primero en la lista de «Contacto», va pegado al borde inferior de
// su tarjeta, que mide lo que la de al lado, y se lee y se recorre con el Tab después de «Teléfono principal». `ajustes_leads.alta_acomodo` es global: al
// terminar vuelve a nulo. Elegirlo en el editor lo prueba configuracion-leads-alta.
let personas: PersonasDelAlta
let restaurar = async () => {}

const tarjeta = (id: string, columna: number, campos: object[]) => ({
  id,
  titulo: null,
  nota: null,
  columna,
  fila: 1,
  ancho: 6,
  alto: 1,
  campos,
})

const ACOMODO = {
  version: 1,
  tarjetas: [
    tarjeta('contacto', 1, [
      { clave: 'nombre', ancho: 'entera', alineacion: 'abajo' },
      { clave: 'telefono_principal', ancho: 'entera' },
    ]),
    tarjeta('clasificacion', 7, [
      { clave: 'tipo', ancho: 'entera' },
      { clave: 'origen', ancho: 'entera' },
      { clave: 'telefonos_extra', ancho: 'entera' },
      { clave: 'notas', ancho: 'entera' },
    ]),
  ],
}

const ponerElAcomodo = (acomodo: object | null) => {
  const valor = acomodo === null ? 'null' : `${literal(JSON.stringify(acomodo))}::jsonb`
  sql(`update public.ajustes_leads set alta_acomodo = ${valor} where id = 1;`)
}

test.beforeAll(async ({}, info) => {
  const terreno = await prepararAlta(`${info.project.name}-lados`)
  personas = terreno.personas
  restaurar = terreno.restaurarCatalogos
  ponerElAcomodo(ACOMODO)
})

test.afterAll(async () => {
  ponerElAcomodo(null)
  await limpiarAlta(restaurar)
})

test('E2E «Nombre», puesto «Abajo», va pegado al borde inferior de «Contacto» y después de «Teléfono principal»', async ({
  page,
}, info) => {
  await entrar(page, personas.berta)
  await page.goto('/leads')
  await abrirConN(page)
  const alta = dialogo(page)
  expect(await clavesDe(tarjetaDelAlta(alta, 'contacto'), 'data-control-del-alta')).toEqual([
    'telefono_principal',
    'nombre',
  ])
  const hueco = await pegadoAbajo(alta, {
    id: 'contacto',
    clave: 'nombre',
    conElDeArriba: 'telefono_principal',
  })
  // Lado a lado, la tarjeta mide lo que la de al lado y lo que sobra queda entre los dos; apiladas no sobra nada: la separación de siempre.
  if (esMovil(page)) expect(Math.abs(hueco - 16)).toBeLessThanOrEqual(2)
  else expect(hueco).toBeGreaterThan(40)
  await capturar(page, info, 'nuevo-lead-arriba-y-abajo')
  expect(await ordenDelTab(page, 'tipo')).toEqual(['telefono_principal', 'nombre', 'tipo'])
})
