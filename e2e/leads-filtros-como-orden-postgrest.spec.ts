import { condicionesDelTramo } from '../src/modules/leads/entities/condiciones-por-grupo'
import type { CondicionSimpleDeLead } from '../src/modules/leads/entities/filtros'
import { aplicarCondicionesDeLeads } from '../src/modules/leads/infra/queries/condiciones'
import { aplicarCursor } from '../src/shared/lib/supabase/consultas'
import { CONTRASENA } from './soporte/alta'
import { idDePersona, origenDeLead, sesionDe } from './soporte/leads-alta'
import { meterSeguimiento, nuevoLead } from './soporte/leads-ficha'
import { completoCon, nacional } from './soporte/leads-ficha-telefonos'
import { limpiarListado, prepararListado, type TerrenoDelListado } from './soporte/leads-listado'
import { crearEtiquetaDe, ponerEtiquetaDe, ponerMarcaDe } from './soporte/leads-marcas'
import { expect, test } from './soporte/prueba'
import { sql } from './soporte/sql'

// @sin-celular-archivo: no abre ninguna página: compara lecturas de la base por PostgREST

// «Ordenar» del listado de leads (`?modo=ordenar`) lee dos tramos: los que cumplen y el resto, y el resto es el contrario de los filtros escrito para PostgREST
// (`complemento.ts`). Contra el PostgREST de verdad y con la RLS de cada persona: con cada condición, los dos tramos suman el alcance y no comparten a nadie. Un nulo
// sin su `is.null` dejaría un lead fuera de los dos; una coma o un paréntesis sin citar, un 400.

type Cliente = Awaited<ReturnType<typeof sesionDe>>
type Caso = { nombre: string; condiciones: CondicionSimpleDeLead[]; soloMios?: boolean }

const HOSTIL = 'a, "b" (50%) {c} \\ d_*'
const DIA = 24 * 60 * 60 * 1000
const haceDias = (dias: number) => new Date(Date.now() - dias * DIA).toISOString()

// Los que dejan un tramo vacío a propósito.
const SIN_PARTIR = new Set(['tipo que ya no existe', 'rango de número', 'campo privado, en «Míos»'])

let t: TerrenoDelListado
let etiqueta: string
let origen: string
let tipo: string

// Los leads de la prueba, entre lo que haya en la base: se comparan sólo los de nombre «E2E …».
const PRUEBA: CondicionSimpleDeLead = {
  tipo: 'busqueda',
  texto: 'E2E',
  numero: null,
  soloNumero: false,
  idsDelNumero: [],
}

test.beforeAll(async ({}, info) => {
  info.setTimeout(180_000)
  t = await prepararListado(info.project.name)
  const { berta, carlos, veTodos } = t.personas
  const crear = (corto: string, deQuien: string, atributos?: Record<string, unknown>) =>
    nuevoLead({
      corto,
      telefono: completoCon(t, nacional()),
      deQuien,
      ...(atributos ? { atributos } : {}),
    })
  // De quien ve «todos» (para que tenga cartera), de Berta y de Carlos: con y sin el dato, con seguimiento reciente, viejo y ninguno.
  const conTodo = await crear('FO Con todo', veTodos, {
    e2e_color: HOSTIL,
    e2e_ci: 'CI-77',
    e2e_ciudad: 'op_1',
  })
  const sinNada = await crear('FO Sin nada', veTodos)
  const deBerta = await crear('FO De Berta', berta, { e2e_color: 'azul', e2e_ci: 'CI-77-1' })
  const deCarlos = await crear('FO De Carlos', carlos, { e2e_color: HOSTIL, e2e_ci: 'CI-77-2' })
  await meterSeguimiento(conTodo.id, await idDePersona(veTodos))
  await meterSeguimiento(deBerta.id, await idDePersona(berta))
  sql(
    `update public.leads set ultimo_seguimiento_en = now() - interval '40 days' where id = '${deBerta.id}'`,
  )
  sql(
    `update public.leads set creado_en = now() - interval '3 days' where id in ('${sinNada.id}', '${deCarlos.id}')`,
  )
  origen = (await origenDeLead('facebook')).id
  sql(`update public.leads set origen_lead_id = '${origen}' where id = '${conTodo.id}'`)
  sql(`update public.leads set origen_lead_id = null where id = '${sinNada.id}'`)
  tipo = sql(`select tipo_lead_id from public.leads where id = '${conTodo.id}'`).trim()
  sql(
    `update public.leads set tipo_lead_id = (select id from public.tipos_lead where id <> '${tipo}' limit 1) where id = '${deCarlos.id}'`,
  )
  etiqueta = await crearEtiquetaDe(veTodos, 'E2E, con «coma»')
  await ponerEtiquetaDe(veTodos, conTodo.id, etiqueta)
  await ponerMarcaDe(veTodos, conTodo.id, 'favorito')
  await ponerMarcaDe(veTodos, sinNada.id, 'tachado')
})

test.afterAll(async () => {
  await limpiarListado(t)
})

function casosDe(): Caso[] {
  const publico = { columna: 'atributos_publicos' } as const
  const privado = { columna: 'atributos' } as const
  const CARTERA: CondicionSimpleDeLead = { tipo: 'en_cartera', desdeLaCartera: false }
  const uno = (nombre: string, ...condiciones: CondicionSimpleDeLead[]): Caso => ({
    nombre,
    condiciones,
  })
  const texto: CondicionSimpleDeLead = {
    tipo: 'atributo_texto',
    clave: 'e2e_color',
    texto: HOSTIL,
    ...publico,
  }
  const cedula: CondicionSimpleDeLead = {
    tipo: 'atributo_texto',
    clave: 'e2e_ci',
    texto: 'CI-',
    ...privado,
  }
  return [
    uno('origen', { tipo: 'columna_en', columna: 'origen_lead_id', valores: [origen] }),
    uno('tipo', { tipo: 'columna_en', columna: 'tipo_lead_id', valores: [tipo] }),
    uno('tipo que ya no existe', { tipo: 'columna_en', columna: 'tipo_lead_id', valores: [] }),
    uno('sin seguimiento: sí', {
      tipo: 'sin_seguimiento',
      valor: true,
      creadosAntesDe: haceDias(1),
    }),
    uno('sin seguimiento: no', {
      tipo: 'sin_seguimiento',
      valor: false,
      creadosAntesDe: haceDias(1),
    }),
    uno('último seguimiento: 7 días', { tipo: 'ultimo_seguimiento', desde: haceDias(7) }),
    uno('último seguimiento: hace más de 30', {
      tipo: 'ultimo_seguimiento',
      antesDe: haceDias(30),
    }),
    uno('favoritos', { tipo: 'favorito', valor: true }),
    uno('tachados', { tipo: 'tachado', valor: true }),
    uno('etiquetas', { tipo: 'etiquetas', ids: [etiqueta] }),
    uno('opción de un campo', {
      tipo: 'atributos_contienen',
      alternativas: [{ e2e_ciudad: 'op_1' }],
      ...publico,
    }),
    uno('varias opciones, con símbolos', {
      tipo: 'atributos_contienen',
      alternativas: [{ e2e_ciudad: 'op_42' }, { e2e_color: HOSTIL }],
      ...publico,
    }),
    uno('texto de un campo, con símbolos', texto),
    uno('rango de texto', {
      tipo: 'atributo_rango_texto',
      clave: 'e2e_color',
      desde: 'b',
      antesDe: 'z',
      ...publico,
    }),
    uno('rango de número', {
      tipo: 'atributo_rango_numero',
      clave: 'e2e_color',
      min: 1,
      max: 5,
      ...publico,
    }),
    uno('campo privado, viendo a todos', CARTERA, cedula),
    { ...uno('campo privado, en «Míos»', CARTERA, cedula), soloMios: true },
    uno(
      'varios a la vez, con los tachados ocultos',
      texto,
      { tipo: 'favorito', valor: true },
      {
        tipo: 'tachado',
        valor: false,
      },
    ),
  ]
}

async function nombresDe(
  cliente: Cliente,
  condiciones: Parameters<typeof aplicarCondicionesDeLeads>[1],
): Promise<string[]> {
  const base = cliente.from('leads_vista').select('id, nombre').ilike('nombre', 'E2E %')
  const { data, error } = await aplicarCondicionesDeLeads(base, condiciones).limit(200)
  if (error) {
    throw new Error(`${error.code} ${error.message}`)
  }
  return (data as { id: string; nombre: string }[]).map((lead) => lead.nombre).sort()
}

test('con cada filtro, los que cumplen y el resto suman el alcance sin repetir a nadie', async () => {
  test.setTimeout(120_000)
  const { duena, veTodos, berta } = t.personas
  for (const persona of [duena, veTodos, berta]) {
    const cliente = await sesionDe(persona, CONTRASENA)
    for (const caso of casosDe()) {
      const etiquetaDelCaso = `${persona} · ${caso.nombre}`
      const soloMios = caso.soloMios === true
      const condiciones = [PRUEBA, ...caso.condiciones]
      const alcance = condiciones.filter(
        (una) =>
          una.tipo === 'busqueda' ||
          (una.tipo === 'en_cartera' && soloMios) ||
          (una.tipo === 'tachado' && !una.valor),
      )
      const leer = (tramo: 'cumplen' | 'resto') =>
        nombresDe(cliente, condicionesDelTramo(condiciones, soloMios, tramo))
      const [cumplen, resto, todos] = [
        await leer('cumplen'),
        await leer('resto'),
        await nombresDe(cliente, alcance),
      ]
      expect([...cumplen, ...resto].sort(), etiquetaDelCaso).toEqual(todos)
      // Para quien ve «todos» y tiene cartera, cada caso parte la lista de verdad: ningún tramo vacío.
      if (persona === veTodos && !SIN_PARTIR.has(caso.nombre)) {
        expect(Math.min(cumplen.length, resto.length), etiquetaDelCaso).toBeGreaterThan(0)
      }
    }
  }
})

test('quien ve a todos: un campo privado ajeno cae en el resto, igual que quien no tiene el dato', async () => {
  const cliente = await sesionDe(t.personas.veTodos, CONTRASENA)
  const condiciones: CondicionSimpleDeLead[] = [
    PRUEBA,
    { tipo: 'en_cartera', desdeLaCartera: false },
    { tipo: 'atributo_texto', clave: 'e2e_ci', texto: 'CI-77', columna: 'atributos' },
  ]
  const cumplen = await nombresDe(cliente, condicionesDelTramo(condiciones, false, 'cumplen'))
  const resto = await nombresDe(cliente, condicionesDelTramo(condiciones, false, 'resto'))
  expect(cumplen).toEqual(['E2E FO Con todo'])
  expect(resto).toEqual(expect.arrayContaining(['E2E FO De Carlos', 'E2E FO Sin nada']))
})

test('el final de un tramo se lee hacia atrás, también con los candidatos', async () => {
  const cliente = await sesionDe(t.personas.veTodos, CONTRASENA)
  const id = '00000000-0000-0000-0000-000000000000'
  const instante = '0001-01-01T00:00:00Z'
  const base = cliente.from('leads_vista').select('id').ilike('nombre', '%E2E%')
  const { data, error } = await aplicarCursor(base, { instante, id, sentido: 'anterior' })
    .order('creado_en', { ascending: true })
    .order('id', { ascending: true })
    .limit(2)
  expect(error).toBeNull()
  const candidatos = await cliente.rpc('leads_candidatos', {
    p_filtros: { sentido: 'anterior', texto: 'E2E', cursor: { creado_en: instante, id } },
  })
  expect(candidatos.error).toBeNull()
  const { ids } = candidatos.data as { ids: string[] }
  expect(ids.slice(0, 2)).toEqual((data as { id: string }[]).map((lead) => lead.id))
})
