import { describe, expect, it } from 'vitest'

import { elegir } from './e2e-afectados-ayuda'
import { ES_TAREA_DE_ORO, MIDE_PRESUPUESTO } from './e2e-afectados/presupuestos.mjs'

// T588 (#640, 2026-11-28): el cambio tocaba el marco y de «toda pantalla» sólo entró `presupuesto-js`, no los specs con tope propio:
// `cotizaciones-papelera` dio 480.002 B contra 480.000. T566 (#616) y T580 (#632): la tarea de oro de la pantalla tocada (teclas, 35
// contra 34) no entró. Tocar el marco lleva todos los specs que miden un presupuesto propio y todas las tareas de oro; la tarea de oro de
// una pantalla tocada entra como un presupuesto más.
const PAPELERA = 'e2e/cotizaciones-papelera.spec.ts'
const HOJA = 'e2e/cotizar-hoja-200.spec.ts'
const TABLA = 'e2e/presupuesto-js.spec.ts'
const ORO_LEADS = 'e2e/leads-alta.spec.ts'
const ORO_LOGISTICA = 'e2e/logistica-tarea-de-oro.spec.ts'
const MARCO = 'src/app/(app)/_shell/marco.tsx'
const LAYOUT = 'src/app/(app)/layout.tsx'

const specs = () => ({
  ...Object.fromEntries(
    Array.from({ length: 60 }, (_, i) => [
      `e2e/agenda-relleno-${String(i)}.spec.ts`,
      "await page.goto('/agenda')",
    ]),
  ),
  [PAPELERA]: [
    "import { medirJsEnFrio } from './soporte/js-en-frio'",
    "await page.goto('/cotizaciones/papelera')",
  ].join('\n'),
  [HOJA]: [
    "await page.goto('/cotizaciones/nuevo')",
    "const n = await hoja.evaluate((e) => e.querySelectorAll('*').length)",
  ].join('\n'),
  [TABLA]: "import { PRESUPUESTO_DE_JS_EN_KB } from './soporte/presupuestos'",
  [ORO_LEADS]: [
    "await page.goto('/leads')",
    'const klm = teclado.klm(3)',
    'expect(klm).toBeLessThanOrEqual(25)',
  ].join('\n'),
  [ORO_LOGISTICA]: ["await page.goto('/logistica')", 'const klm = teclado.klm(5)'].join('\n'),
})

const soportes = {
  'e2e/soporte/presupuestos.ts': "export const PRESUPUESTO_DE_JS_EN_KB = {\n  '/leads': 560,\n}",
  'e2e/soporte/js-en-frio.ts': 'export function medirJsEnFrio() {}',
}

describe('e2e-afectados › el marco y las tareas de oro (T588, T566)', () => {
  it('reconoce lo que mide un presupuesto y una tarea de oro', () => {
    expect(MIDE_PRESUPUESTO.test("import x from './soporte/js-en-frio'")).toBe(true)
    expect(MIDE_PRESUPUESTO.test("e.querySelectorAll('*').length")).toBe(true)
    expect(MIDE_PRESUPUESTO.test("await page.goto('/agenda')")).toBe(false)
    expect(ES_TAREA_DE_ORO.test('const klm = teclado.klm(3)')).toBe(true)
    expect(ES_TAREA_DE_ORO.test("await page.goto('/agenda')")).toBe(false)
  })

  it('tocar el marco lleva todos los que miden un presupuesto propio y todas las tareas de oro, aunque el tope no deje lugar', () => {
    const r = elegir({
      archivos: [MARCO, LAYOUT],
      specs: specs(),
      soportes,
      fuentes: {
        [LAYOUT]: "import { Marco } from './_shell/marco'",
        [MARCO]: 'export function Marco() {}',
      },
      tope: 3,
    })
    for (const s of [PAPELERA, HOJA, TABLA, ORO_LEADS, ORO_LOGISTICA]) expect(r.specs).toContain(s)
    expect(r.presupuestos.map((p: { spec: string }) => p.spec).sort()).toEqual(
      [HOJA, ORO_LEADS, ORO_LOGISTICA, PAPELERA, TABLA].sort(),
    )
    // No cuentan para el tope de 3: son los de presupuesto, aparte.
    expect(r.porRegla.presupuesto).toBe(5)
    expect(r.porRegla.puntos).toBeLessThanOrEqual(3)
  })

  it('un archivo que sólo llega a una pantalla lleva su tarea de oro y no la de otra', () => {
    const r = elegir({
      archivos: ['src/modules/leads/features/alta/components/formulario.tsx'],
      specs: specs(),
      soportes,
      fuentes: {
        'src/modules/leads/features/alta/components/formulario.tsx': 'export function F() {}',
        'src/app/(app)/leads/page.tsx':
          "import { F } from '@/modules/leads/features/alta/components/formulario'",
      },
      tope: 3,
    })
    expect(r.specs).toContain(ORO_LEADS)
    expect(r.specs).not.toContain(ORO_LOGISTICA)
    expect(r.presupuestos).toContainEqual(
      expect.objectContaining({ spec: ORO_LEADS, clase: 'oro' }),
    )
    // Un archivo de una pantalla no lleva los presupuestos de otras.
    expect(r.specs).not.toContain(PAPELERA)
  })

  it('una rama que no toca el marco ni una pantalla con tarea de oro no trae ninguna', () => {
    const r = elegir({
      archivos: ['src/modules/agenda/entities/evento.ts'],
      specs: specs(),
      soportes,
      fuentes: {
        'src/modules/agenda/entities/evento.ts': 'export type Evento = {}',
        'src/app/(app)/agenda/page.tsx': "import { x } from '@/modules/agenda/entities/evento'",
      },
    })
    expect(r.presupuestos).toEqual([])
  })
})
