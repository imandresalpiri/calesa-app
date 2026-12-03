import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REM_PARA_EL_PANEL_AL_COSTADO } from './use-panel-al-costado'

const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), 'utf8')

describe('el corte del panel de filtros', () => {
  it('es el mismo número en la constante y en las clases del CSS (Tailwind sólo lee clases literales)', () => {
    for (const ruta of [
      'src/shared/ui/filtros/cuerpo-de-la-lista.tsx',
      'src/shared/ui/esqueletos/esqueleto-listado.tsx',
    ]) {
      const clases = [...leer(ruta).matchAll(/@min-\[(\d+(?:\.\d+)?)rem\]:/g)].map((m) =>
        Number(m[1]),
      )
      // La grilla del cuerpo y el `block` del panel (y lo que digan los comentarios).
      expect(clases.length, ruta).toBeGreaterThanOrEqual(2)
      expect(new Set(clases), ruta).toEqual(new Set([REM_PARA_EL_PANEL_AL_COSTADO]))
    }
  })
})
