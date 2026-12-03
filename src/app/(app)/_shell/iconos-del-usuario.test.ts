import { describe, expect, it, vi } from 'vitest'
import { ICONO_DE_ENTRADA_DEL_USUARIO } from './iconos-del-usuario'
import { NAVEGACION } from './navegacion'

// `navegacion.ts` importa `equipo/shell.client`, cuyas Server Actions importan `server-only`: en Vitest cae.
vi.mock('server-only', () => ({}))

describe('ICONO_DE_ENTRADA_DEL_USUARIO', () => {
  it('tiene ícono para toda entrada de la zona «usuario» y ninguno de más', () => {
    const claves = NAVEGACION.filter((entrada) => entrada.zona === 'usuario').map(
      (entrada) => entrada.clave,
    )
    expect(Object.keys(ICONO_DE_ENTRADA_DEL_USUARIO).sort()).toEqual([...claves].sort())
  })
})
