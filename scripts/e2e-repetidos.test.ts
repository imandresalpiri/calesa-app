import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

import {
  cambiosDeGit,
  e2eDelCambio,
  salidaDeGithub,
  specsARepetir,
  TOPE_DE_REPETIDOS,
} from './e2e-dirigidos.mjs'

const elegir = (archivos: string[]) => e2eDelCambio(archivos, [], () => null, [])

describe('e2e-dirigidos › specs que un PR repite tres veces', () => {
  const spec = (n: number | string) => `e2e/s${String(n).padStart(2, '0')}.spec.ts`
  const cambio = (estado: string, archivo: string, lineas = 1) => ({ estado, archivo, lineas })
  const existen = (...n: (number | string)[]) => n.map(spec)

  it('agregado y modificado entran, ordenados', () => {
    expect(specsARepetir([cambio('M', spec(2)), cambio('A', spec(1))], existen(1, 2))).toEqual({
      specs: [spec(1), spec(2)],
      fuera: [],
    })
  })

  it('borrado no entra, ni uno que ya no existe en la cabeza', () => {
    expect(specsARepetir([cambio('D', spec(1)), cambio('M', spec(2))], existen(2))).toEqual({
      specs: [spec(2)],
      fuera: [],
    })
    expect(specsARepetir([cambio('M', spec(3))], existen(2)).specs).toEqual([])
  })

  it('renombrado no entra: ni el viejo ni el nuevo', () => {
    const cambios = cambiosDeGit(
      `R092\t${spec(1)}\t${spec(2)}\nD\t${spec(3)}\n`,
      `4\t1\t${spec(1)} => ${spec(2)}\n0\t9\t${spec(3)}\n`,
    )
    expect(specsARepetir(cambios, existen(2))).toEqual({ specs: [], fuera: [] })
  })

  it('sólo specs: un ayudante, un test de Vitest o un spec en una subcarpeta no entran', () => {
    expect(
      specsARepetir(
        [
          cambio('M', 'e2e/soporte/base.ts'),
          cambio('M', 'src/x.test.ts'),
          cambio('M', 'e2e/fixtures/a.spec.ts'),
          cambio('A', 'docs/x.md'),
        ],
        ['e2e/soporte/base.ts', 'e2e/fixtures/a.spec.ts'],
      ).specs,
    ).toEqual([])
  })

  it('un PR sin specs nuevos ni cambiados no repite nada', () => {
    expect(specsARepetir([cambio('M', 'src/modules/leads/x.ts')], existen(1))).toEqual({
      specs: [],
      fuera: [],
    })
    expect(salidaDeGithub(elegir(['docs/PLAN.md']), { specs: [], fuera: [] })).toContain(
      'e2e_repetir=\ne2e_repetir_fuera=',
    )
  })

  it('con más de 10, los 10 con más líneas cambiadas y el resto, fuera (a igual cantidad, por nombre)', () => {
    const cambios = Array.from({ length: 13 }, (_, i) => cambio('M', spec(i), i < 3 ? 1 : 50))
    const { specs, fuera } = specsARepetir(
      cambios,
      cambios.map((c) => c.archivo),
    )
    expect(TOPE_DE_REPETIDOS).toBe(10)
    expect(specs).toHaveLength(10)
    // Los 10 de 50 líneas entran; los tres de 1 línea quedan fuera.
    expect(specs).toEqual(Array.from({ length: 10 }, (_, i) => spec(i + 3)))
    expect(fuera).toEqual([spec(0), spec(1), spec(2)])
  })
})

describe('e2e-dirigidos › repetidos: la salida y el diff', () => {
  const spec = (n: number) => `e2e/s${String(n).padStart(2, '0')}.spec.ts`

  it('cambiosDeGit une el estado con las líneas agregadas y quitadas; un binario cuenta 0', () => {
    expect(
      cambiosDeGit(
        `A\t${spec(1)}\nM\te2e/img.spec.ts\n`,
        `10\t5\t${spec(1)}\n-\t-\te2e/img.spec.ts\n`,
      ),
    ).toEqual([
      { estado: 'A', archivo: spec(1), lineas: 15 },
      { estado: 'M', archivo: 'e2e/img.spec.ts', lineas: 0 },
    ])
  })

  it('la salida de GitHub lleva la lista y los que quedaron fuera', () => {
    expect(
      salidaDeGithub(elegir(['e2e/empresa.spec.ts']), {
        specs: [spec(1), spec(2)],
        fuera: [spec(3)],
      }).split('\n'),
    ).toEqual(
      expect.arrayContaining([`e2e_repetir=${spec(1)} ${spec(2)}`, `e2e_repetir_fuera=${spec(3)}`]),
    )
  })

  it('el CLI sobre el repo real: un rango que no se puede calcular cae con el motivo, no pasa en verde', () => {
    expect(() =>
      execFileSync(
        'node',
        ['scripts/e2e-dirigidos.mjs', '--rango', 'no-existe-1...HEAD', '--github'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      ),
    ).toThrow()
  })
})
