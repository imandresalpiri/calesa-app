// @sin-celular-archivo: Configuración se usa en escritorio; la persona pidió no probarla en celular (2026-11-08)
import { expect, test } from './soporte/prueba'
import { capturar } from './soporte/recorrido'
import { CONTRASENA, entrar } from './soporte/alta'
import {
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
} from './soporte/base'
import { borrarOrigenes, crearOrigenDePrueba } from './soporte/origenes'
import { literal, sql } from './soporte/sql'

// El flujo de un origen › el botón de avisos de «Revisar» (5.12-2, `docs/UX.md` › «Flujos: revisar (estados propios)»): un flujo con una fase sin salida y una espera
// mutua con el flujo de repuestos da un botón con «2»; su modal (`?panel=avisos-del-flujo`) lista los avisos, «Ir a la fase» de la fase sin salida cierra el modal y abre
// su inspector, y al agregarle la salida desde ahí el aviso se va.
// Un solo recorrido: cada código lo prueba la base (`supabase/tests/flujos-revisar.sql`). Todo se siembra por SQL.
test.describe.configure({ mode: 'serial' })

const P = 'E2E 5.12'
const INICIO = `${P} Inicio`
const A = `${P} A`
const B = `${P} B`
const FIN = `${P} Fin`

let duena = ''
let origen = { id: '', nombre: '' }
let flujoDeRepuestos = ''
let esperasDeRepuestosAntes: string | null = null
const fases: Record<string, string> = {}

function borrarRequisitosDePrueba(): void {
  sql(`delete from public.fases_requisitos where notas like ${literal(`${P}%`)}`)
}

function fijarEsperas(flujo: string, activa: boolean): void {
  sql(
    `insert into public.flujos_reglas (flujo_id, regla, activa) values ('${flujo}', 'esperas', ${String(activa)})
       on conflict (flujo_id, regla) do update set activa = excluded.activa`,
  )
}

function sembrar(): void {
  const flujo = sql(`select id from public.flujos where origen_id = '${origen.id}'`)
  fijarEsperas(flujo, true)
  const filas = [
    [INICIO, 10, true, false],
    [A, 20, false, false],
    [B, 30, false, false],
    [FIN, 40, false, true],
  ] as const
  for (const [nombre, orden, inicial, final] of filas) {
    fases[nombre] = sql(
      `insert into public.fases (flujo_id, nombre, orden, es_inicial, es_final)
       values ('${flujo}', ${literal(nombre)}, ${String(orden)}, ${String(inicial)}, ${String(final)}) returning id`,
    )
  }
  for (const [de, a] of [
    [INICIO, A],
    [A, FIN],
    [INICIO, B],
  ] as const) {
    sql(
      `insert into public.fases_transiciones (flujo_id, de_fase_id, a_fase_id) values ('${flujo}', '${fases[de] ?? ''}', '${fases[a] ?? ''}')`,
    )
  }
  // La espera mutua: A espera a la primera fase de repuestos y esa fase espera a A (las dos bloqueantes: un informativo sumaría otro aviso).
  flujoDeRepuestos = sql(
    `select id from public.flujos where ambito = 'repuestos' order by nombre limit 1`,
  )
  const r = sql(
    `select id from public.fases where flujo_id = '${flujoDeRepuestos}' and activa order by orden limit 1`,
  )
  const antes = sql(
    `select activa::text from public.flujos_reglas where flujo_id = '${flujoDeRepuestos}' and regla = 'esperas'`,
  )
  esperasDeRepuestosAntes = antes === '' ? null : antes
  fijarEsperas(flujoDeRepuestos, true)
  sql(
    `insert into public.fases_requisitos (fase_id, tipo, bloqueante, espera_fase_id, espera_ambito, notas)
     values ('${fases[A] ?? ''}', 'espera', true, '${r}', 'hijos', ${literal(`${P} A espera a R`)})`,
  )
  sql(
    `insert into public.fases_requisitos (fase_id, tipo, bloqueante, espera_fase_id, espera_ambito, notas, orden)
     select '${r}', 'espera', true, '${fases[A] ?? ''}', 'padre', ${literal(`${P} R espera a A`)}, coalesce(max(orden), 0) + 10
       from public.fases_requisitos where fase_id = '${r}'`,
  )
}

test.beforeAll(async ({}, info) => {
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  borrarRequisitosDePrueba()
  await borrarOrigenes([])
  origen = await crearOrigenDePrueba(`${P} Origen`, 'e2e_flujo_revisar')
  sembrar()
  duena = correoDePrueba(`duena-revisar-${info.project.name}`)
  await crearDuenaDePrueba({ email: duena, contrasena: CONTRASENA, nombre: 'Rita Revisar' })
})

test.afterAll(async () => {
  // Antes que el origen: la espera de repuestos apunta a una fase suya.
  borrarRequisitosDePrueba()
  if (flujoDeRepuestos !== '') {
    if (esperasDeRepuestosAntes === null) {
      sql(
        `delete from public.flujos_reglas where flujo_id = '${flujoDeRepuestos}' and regla = 'esperas'`,
      )
    } else {
      fijarEsperas(flujoDeRepuestos, esperasDeRepuestosAntes === 'true')
    }
  }
  await borrarOrigenes([])
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
})

test(`${P} el botón de avisos marca la fase sin salida y la espera cruzada, lleva a la fase y el aviso se va al agregarle la salida`, async ({
  page,
}, info) => {
  await entrar(page, duena, { fresco: true })
  await page.goto(`/configuracion/origenes/${origen.id}/fases`)
  // Sin título ni frase sobre el diagrama: la región la nombra su pestaña.
  await expect(page.getByRole('region', { name: 'Fases' })).toBeVisible()
  await expect(page.getByText('Toca una fase para editarla')).toHaveCount(0)
  const boton = page.getByRole('button', { name: /^Avisos del flujo/ })
  await expect(boton).toHaveText('2')
  await expect(boton).toHaveAccessibleName('Avisos del flujo: 2 avisos')

  await capturar(page, info, 'barra')
  await boton.click()
  await expect(page).toHaveURL(/panel=avisos-del-flujo/)
  const modal = page.getByRole('dialog', { name: 'Avisos del flujo' })
  await expect(modal.getByRole('listitem').filter({ hasText: B })).toContainText('no tiene salida')
  await expect(modal.getByRole('listitem').filter({ hasText: A })).toContainText('Esperas cruzadas')

  await capturar(page, info, 'modal')
  // «Ir a la fase» cierra el modal y abre el inspector de la fase sin salida; ahí se le agrega la salida.
  await modal.getByRole('button', { name: `Ir a la fase «${B}»` }).click()
  await expect(page).toHaveURL(new RegExp(`fase=${fases[B] ?? ''}`))
  await expect(page).not.toHaveURL(/panel=avisos-del-flujo/)
  await expect(modal).toBeHidden()
  const inspector = page.getByRole('dialog').filter({ hasText: 'Salidas y quién mueve' })
  await expect(inspector).toBeVisible()
  await capturar(page, info, 'fase')
  await expect(inspector.getByRole('heading', { name: B })).toBeVisible()
  const formulario = inspector.getByRole('form', { name: 'Agregar salida' })
  await inspector.getByRole('button', { name: 'Agregar salida' }).click()
  await formulario.getByLabel('Fase de destino').selectOption({ label: FIN })
  await formulario.getByLabel('Acción').fill('Cerrar')
  await formulario.getByRole('button', { name: 'Agregar salida' }).click()
  await expect(formulario).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(inspector).toBeHidden()

  // Releída tras guardar: queda la espera cruzada y la fase sin salida ya no está.
  await expect(boton).toHaveText('1')
  await boton.click()
  await expect(modal.getByRole('listitem').filter({ hasText: B })).toHaveCount(0)
  await expect(modal.getByRole('listitem').filter({ hasText: A })).toContainText('Esperas cruzadas')
})
