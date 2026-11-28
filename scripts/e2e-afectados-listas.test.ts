import { describe, expect, it } from 'vitest'

import { elegir } from './e2e-afectados-ayuda'
import { comparaUnaListaExacta } from './e2e-afectados/listas.mjs'

// T587 (#636, 2026-11-28): la rama agregó «Modo Live» a la lista de Empresa y equipo, que `configuracion-navegacion` compara exacta
// (`toHaveText([...secciones])`), y la corrida se cortó en el tope. Un texto que la rama agrega lleva los specs de esa pantalla que comparan
// una lista exacta de textos.
const SECCIONES = 'src/app/(app)/configuracion/secciones.ts'
const NAVEGACION = 'e2e/configuracion-navegacion.spec.ts'

const specs = () => ({
  [NAVEGACION]: [
    "await page.goto('/configuracion/inicio')",
    "const secciones = ['Empresa', 'Equipo', 'Roles y permisos']",
    "await expect(menu.getByRole('link')).toHaveText([...secciones])",
    "await expect(main.getByRole('link')).toHaveText(['Leads'])",
  ].join('\n'),
  'e2e/agenda-libreta.spec.ts': [
    "await page.goto('/agenda')",
    "expect(await abrirNuevo(page)).toEqual(['Evento', 'Tarea', 'Recordatorio'])",
  ].join('\n'),
  'e2e/configuracion-sin-lista.spec.ts': [
    "await page.goto('/configuracion/inicio')",
    "await expect(page.getByText('Empresa', { exact: true })).toBeVisible()",
  ].join('\n'),
  // Compara una lista, pero de ids: no es una lista de textos.
  'e2e/configuracion-ids.spec.ts': [
    "await page.goto('/configuracion/inicio')",
    "expect(orden).toEqual(['base', 'resumen'])",
  ].join('\n'),
  ...Object.fromEntries(
    Array.from({ length: 50 }, (_, i) => [
      `e2e/configuracion-relleno-${String(i)}.spec.ts`,
      "await page.goto('/configuracion/inicio')",
    ]),
  ),
})

const fuentes = {
  [SECCIONES]:
    "export const SECCIONES = [{ titulo: 'Empresa' }, { titulo: 'Equipo' }, { titulo: 'Modo Live' }]",
  'src/app/(app)/agenda/page.tsx': 'export default function P() {}',
}

const elegirTras636 = (agrega: string[]) =>
  elegir({
    archivos: [SECCIONES],
    cambios: { [SECCIONES]: { agregadas: agrega, quitadas: [] } },
    specs: specs(),
    fuentes,
    tope: 3,
  })

describe('e2e-afectados › una lista exacta donde la rama agrega un texto (T587)', () => {
  it('reconoce una lista exacta de textos y no una de ids ni una vacía', () => {
    expect(comparaUnaListaExacta("await expect(t).toHaveText(['Reglas', 'Identidad'])")).toBe(true)
    expect(comparaUnaListaExacta("expect(x).toEqual(['Evento', 'Tarea'])")).toBe(true)
    expect(comparaUnaListaExacta("await expect(t).toHaveText([\n  'Tipos de documento',\n])")).toBe(
      true,
    )
    expect(comparaUnaListaExacta("expect(x).toEqual(['base', 'resumen'])")).toBe(false)
    expect(comparaUnaListaExacta('expect(x).toEqual([])')).toBe(false)
    expect(comparaUnaListaExacta("await expect(t).toContainText(['Reglas'])")).toBe(false)
  })

  it('trae el spec de esa pantalla que compara la lista, y no el de otra pantalla ni el que no compara lista', () => {
    const r = elegirTras636(["  { titulo: 'Modo Live' },"])
    expect(r.specs).toContain(NAVEGACION)
    for (const otro of [
      'e2e/agenda-libreta.spec.ts',
      'e2e/configuracion-sin-lista.spec.ts',
      'e2e/configuracion-ids.spec.ts',
    ])
      expect(r.razones[otro] ?? []).not.toContainEqual(expect.stringContaining('lista exacta'))
    expect(r.listas).toContainEqual({ texto: 'Modo Live', specs: [NAVEGACION] })
    expect(r.razones[NAVEGACION]).toContainEqual('lista exacta, la rama agrega «Modo Live»')
  })

  it('entra aunque el tope de 40 lo llenen otros: la lista que quedó fuera se dice', () => {
    const r = elegirTras636(["  { titulo: 'Modo Live' },"])
    expect(r.porClase.lista).toBe(1)
    expect(r.fuera.length).toBeGreaterThan(0)
  })

  it('sin un texto agregado no hay lista que romper', () => {
    const r = elegirTras636(['  const a = 1'])
    expect(r.listas).toEqual([])
    expect(r.razones[NAVEGACION] ?? []).not.toContainEqual(expect.stringContaining('lista exacta'))
  })

  it('un texto agregado en el marco lleva los de toda pantalla que comparan una lista', () => {
    const r = elegir({
      archivos: ['src/app/(app)/_shell/navegacion.ts'],
      cambios: {
        'src/app/(app)/_shell/navegacion.ts': {
          agregadas: ["    etiqueta: 'Modo Live',"],
          quitadas: [],
        },
      },
      specs: specs(),
      fuentes: {
        'src/app/(app)/layout.tsx': "import { x } from './_shell/navegacion'",
        'src/app/(app)/_shell/navegacion.ts': 'export const NAVEGACION = []',
      },
      tope: 3,
    })
    expect(r.specs).toContain(NAVEGACION)
    expect(r.specs).toContain('e2e/agenda-libreta.spec.ts')
  })
})
