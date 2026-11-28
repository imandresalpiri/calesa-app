import { describe, expect, it } from 'vitest'

import { elegir } from './e2e-afectados-ayuda'
import { parametrosDeLaLinea, urlsQuitadas } from './e2e-afectados/quitados.mjs'

// T561 (#606, 2026-11-28): la rama quitó rutas y parámetros (`?pestana=`, `/flujo?seccion=`). Quitar una URL no es quitar un texto visible,
// y un archivo compartido (`use-ir-al-llegar.ts`, 177 specs) llenó el tope: cayeron `leads-recorrido` y `configuracion-logistica`.
const COMPARTIDO = 'src/shared/ui/ficha-en-bloques/use-ir-al-llegar.ts'
const PAGINA_DE_LEADS = 'src/app/(app)/leads/page.tsx'
const RUTA_DEL_FLUJO = 'src/app/(app)/configuracion/origenes/[id]/flujo/route.ts'
const LEADS = 'e2e/leads-recorrido.spec.ts'
const LOGISTICA = 'e2e/configuracion-logistica.spec.ts'

const relleno = () =>
  Object.fromEntries(
    Array.from({ length: 60 }, (_, i) => [
      `e2e/vehiculos-relleno-${String(i)}.spec.ts`,
      "await page.goto('/vehiculos/x?seccion=cotizaciones')",
    ]),
  )

const PAGINA_ANTES = [
  '  const parametros = await searchParams',
  "      pestana: unParametro(parametros['pestana']),",
  "      lead: unParametro(parametros['lead']),",
]

const elegirTras606 = (extra: Record<string, string> = {}) =>
  elegir({
    archivos: [COMPARTIDO, PAGINA_DE_LEADS, RUTA_DEL_FLUJO],
    cambios: {
      [COMPARTIDO]: { agregadas: [], quitadas: ['// un enlace viejo'] },
      [PAGINA_DE_LEADS]: { agregadas: [], quitadas: PAGINA_ANTES },
      [RUTA_DEL_FLUJO]: { agregadas: [], quitadas: ['export function GET() {}'] },
    },
    specs: {
      ...relleno(),
      ...extra,
      [LEADS]: 'await page.goto(`/leads?alcance=todos&lead=${id}&pestana=seguimientos`)',
      [LOGISTICA]: 'await page.goto(`/configuracion/origenes/${id}/flujo?seccion=reglas`)',
    },
    fuentes: {
      [COMPARTIDO]: 'export function useIrAlLlegar() {}',
      [PAGINA_DE_LEADS]: "import { x } from '@/shared/ui/ficha-en-bloques/use-ir-al-llegar'",
      'src/app/(app)/vehiculos/[id]/page.tsx':
        "import { x } from '@/shared/ui/ficha-en-bloques/use-ir-al-llegar'",
    },
    tope: 5,
  })

describe('e2e-afectados › la URL o el parámetro que la rama quita (T561)', () => {
  it('trae los specs que escriben la ruta quitada y el parámetro que la página ya no lee, aunque un compartido llene el tope', () => {
    const r = elegirTras606()
    expect(r.specs).toContain(LEADS)
    expect(r.specs).toContain(LOGISTICA)
    expect(r.razones[LEADS]).toContainEqual(expect.stringContaining('?pestana='))
    expect(r.razones[LOGISTICA]).toContainEqual('quitado /configuracion/origenes/[id]/flujo')
  })

  it('dice qué quitó la rama y qué specs lo escriben', () => {
    const r = elegirTras606()
    expect(r.urls).toContainEqual(
      expect.objectContaining({
        clase: 'url',
        que: '/configuracion/origenes/[id]/flujo',
        specs: [LOGISTICA],
      }),
    )
    expect(r.urls).toContainEqual(
      expect.objectContaining({ clase: 'parametro', que: '?pestana=', specs: [LEADS] }),
    )
  })

  it('un parámetro sólo lleva a los specs de una pantalla que la rama toca', () => {
    const r = elegirTras606({ 'e2e/agenda.spec.ts': "await page.goto('/agenda?pestana=semana')" })
    expect(r.specs).not.toContain('e2e/agenda.spec.ts')
    expect(r.urls.find((u: { que: string }) => u.que === '?pestana=')?.fuera).toBe(1)
  })

  it('una URL que ningún spec escribe no trae nada ni falla', () => {
    const r = elegir({
      archivos: ['src/app/(app)/vehiculos/enlace-viejo/route.ts'],
      cambios: {
        'src/app/(app)/vehiculos/enlace-viejo/route.ts': { agregadas: [], quitadas: ['x'] },
      },
      specs: { [LEADS]: "await page.goto('/leads')" },
    })
    expect(r.urls).toEqual([expect.objectContaining({ que: '/vehiculos/enlace-viejo', specs: [] })])
    expect(r.specs).toEqual([])
  })

  it('una ruta que `rutas.ts` deja de nombrar es una URL quitada, y una que sigue, no', () => {
    const quitadas = urlsQuitadas({
      archivos: ['src/shared/lib/rutas.ts'],
      cambios: {
        'src/shared/lib/rutas.ts': {
          agregadas: [],
          quitadas: [
            "  tablasCompartidas: '/configuracion/catalogos/tablas',",
            "  equipo: '/configuracion/equipo',",
            "  colores: '/configuracion/origenes?panel=colores',",
            "  // la vieja '/configuracion/cotizacion/x'",
          ],
        },
      },
      leer: () => "  equipo: '/configuracion/equipo',",
    })
    expect(quitadas.map((q: { que: string }) => q.que)).toEqual([
      '/configuracion/catalogos/tablas',
      '/configuracion/origenes?panel=colores',
    ])
    expect(quitadas[1]?.patron.test("goto('/configuracion/origenes?panel=colores')")).toBe(true)
  })

  it('un parámetro que la página todavía lee no está quitado', () => {
    const quitadas = urlsQuitadas({
      archivos: [PAGINA_DE_LEADS],
      cambios: { [PAGINA_DE_LEADS]: { agregadas: [], quitadas: PAGINA_ANTES } },
      leer: () => "const lead = unParametro(parametros['lead'])",
    })
    expect(quitadas.map((q: { que: string }) => q.que)).toEqual(['?pestana='])
  })

  it('reconoce cómo una línea lee un parámetro', () => {
    expect(parametrosDeLaLinea("pestana: unParametro(parametros['pestana']),")).toEqual(['pestana'])
    expect(parametrosDeLaLinea("const x = searchParams.get('seccion')")).toEqual(['seccion'])
    expect(parametrosDeLaLinea('const { tc, moneda } = await searchParams')).toEqual([
      'tc',
      'moneda',
    ])
    expect(parametrosDeLaLinea('href: `/x?panel=${p}&vista=1`')).toEqual(['panel', 'vista'])
    expect(parametrosDeLaLinea("// parametros['viejo']")).toEqual([])
    expect(parametrosDeLaLinea("const id = params['id']")).toEqual([])
  })
})
