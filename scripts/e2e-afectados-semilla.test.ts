import { describe, expect, it } from 'vitest'

import { elegir } from './e2e-afectados-ayuda'

// T843 (PR #865) y T782 (PR #805): un cambio de la semilla o de la vista inicial de un editor rompió specs que ninguna otra regla del
// elector alcanzaba.
const relleno = () =>
  Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [
      `e2e/relleno-${String(i)}.spec.ts`,
      "await page.goto('/agenda')",
    ]),
  )

describe('e2e-afectados › semilla y valores por defecto', () => {
  it('un origen menos en la semilla lleva el spec que cuenta «1 origen» (T843)', () => {
    const seed = ['insert into public.origenes (nombre) values', "  ('China');"].join('\n')
    const r = elegir({
      archivos: ['supabase/seed.sql'],
      cambios: { 'supabase/seed.sql': { agregadas: ["  ('China');"], quitadas: ["  ('Corea'),"] } },
      specs: {
        ...relleno(),
        'e2e/configuracion-cotizacion-niveles.spec.ts':
          "await expect(page.getByText('1 origen')).toBeVisible()",
      },
      soportes: { 'supabase/seed.sql': seed },
    })
    expect(r.specs).toContain('e2e/configuracion-cotizacion-niveles.spec.ts')
    expect(r.razones['e2e/configuracion-cotizacion-niveles.spec.ts']?.join()).toContain('semilla')
    expect(r.specs).not.toContain('e2e/relleno-0.spec.ts')
  })

  it('un literal de la semilla que un spec escribe lo lleva', () => {
    const r = elegir({
      archivos: ['scripts/semilla-cotizador.mjs'],
      cambios: {
        'scripts/semilla-cotizador.mjs': {
          agregadas: ["  nombre: 'Nivel Platino',"],
          quitadas: [],
        },
      },
      specs: { ...relleno(), 'e2e/niveles.spec.ts': "getByText('Nivel Platino')" },
      soportes: { 'scripts/semilla-cotizador.mjs': "  nombre: 'Nivel Platino'," },
    })
    expect(r.specs).toContain('e2e/niveles.spec.ts')
  })

  it('el editor que abre en «Laptop» lleva el spec de su pantalla que lo escribe (T782)', () => {
    const editor = 'src/modules/artes/features/editor/components/editor.tsx'
    const r = elegir({
      archivos: [editor],
      cambios: {
        [editor]: {
          agregadas: ["const [vista, setVista] = useState('Laptop')"],
          quitadas: ["const [vista, setVista] = useState('Celular')"],
        },
      },
      specs: {
        ...relleno(),
        'e2e/flotantes-sin-tapar.spec.ts':
          "await page.goto('/artes/x')\nawait page.getByRole('tab', { name: 'Laptop' }).click()",
      },
      fuentes: {
        [editor]: "const x = 'Laptop'",
        'src/app/(app)/artes/[id]/page.tsx':
          "import '@/modules/artes/features/editor/components/editor'",
      },
    })
    expect(r.razones['e2e/flotantes-sin-tapar.spec.ts']?.join() ?? '').toContain(
      'valor por defecto',
    )
  })
})
