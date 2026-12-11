import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

// Los e2e que la rama agrega o cambia se repiten en local como en el CI (`e2e-afectados --correr`): `--repeat-each=3 --retries=0`,
// escritorio, en un solo candado y con una sola compilación. Un spec intermitente de la rama cae aquí y no en el CI (T835, T777).
import { resumen } from './e2e-afectados.mjs'
import {
  CODIGO_AMBOS,
  CODIGO_REPETIDO,
  CODIGO_RESTO,
  comandoDeCorrida,
  GUION_DE_CORRIDA,
  planDeCorrida,
  repetidosDeLaRama,
} from './e2e-afectados/repeticion.mjs'

const EXISTENTES = [
  'e2e/nuevo.spec.ts',
  'e2e/cambiado.spec.ts',
  'e2e/igual.spec.ts',
  'e2e/soporte/x.ts',
]

describe('e2e-afectados › lo que la rama agrega o cambia', () => {
  it('repite los specs agregados (A) y modificados (M) que existen; un borrado (D) no entra', () => {
    const estado = [
      'A\te2e/nuevo.spec.ts',
      'M\te2e/cambiado.spec.ts',
      'D\te2e/borrado.spec.ts',
    ].join('\n')
    expect(repetidosDeLaRama(estado, EXISTENTES)).toEqual([
      'e2e/cambiado.spec.ts',
      'e2e/nuevo.spec.ts',
    ])
  })

  it('un ayudante de e2e/soporte cambiado no se repite: sólo los specs', () => {
    expect(repetidosDeLaRama('M\te2e/soporte/x.ts', EXISTENTES)).toEqual([])
  })

  it('una rama que no toca e2e/ no repite nada', () => {
    expect(repetidosDeLaRama('', EXISTENTES)).toEqual([])
  })

  it('un spec renombrado cuenta por su nombre nuevo', () => {
    expect(repetidosDeLaRama('R100\te2e/viejo.spec.ts\te2e/nuevo.spec.ts', EXISTENTES)).toEqual([
      'e2e/nuevo.spec.ts',
    ])
  })
})

describe('e2e-afectados › el reparto entre repetir y el resto', () => {
  it('un spec de la rama elegido va sólo a repetir, y cada spec cuenta una vez', () => {
    const plan = planDeCorrida(['e2e/a.spec.ts', 'e2e/nuevo.spec.ts'], ['e2e/nuevo.spec.ts'])
    expect(plan.repetir).toEqual(['e2e/nuevo.spec.ts'])
    expect(plan.resto).toEqual(['e2e/a.spec.ts'])
    expect(plan.fueraDelTope).toEqual([])
  })

  it('un spec de la rama que el tope dejó fuera entra igual a repetir y se dice', () => {
    const plan = planDeCorrida(['e2e/a.spec.ts'], ['e2e/nuevo.spec.ts'])
    expect(plan.repetir).toEqual(['e2e/nuevo.spec.ts'])
    expect(plan.fueraDelTope).toEqual(['e2e/nuevo.spec.ts'])
    expect(plan.resto).toEqual(['e2e/a.spec.ts'])
  })

  it('sin specs de la rama, todo va al resto (como antes)', () => {
    const plan = planDeCorrida(['e2e/a.spec.ts', 'e2e/b.spec.ts'], [])
    expect(plan.repetir).toEqual([])
    expect(plan.resto).toEqual(['e2e/a.spec.ts', 'e2e/b.spec.ts'])
  })
})

describe('e2e-afectados › la corrida: un candado, escritorio, movil sólo si toca interfaz', () => {
  it('el comando va por el candado de test:e2e con la app compilada para e2e y las listas en el entorno', () => {
    const { args, env } = comandoDeCorrida({
      repetir: ['e2e/n.spec.ts'],
      resto: ['e2e/a.spec.ts'],
      interfaz: true,
    })
    expect(args.slice(0, 4)).toEqual(['scripts/candado.sh', 'test:e2e', '--', 'bash'])
    expect(env).toMatchObject({
      E2E_PROD: '1',
      E2E_REPETIR: 'e2e/n.spec.ts',
      E2E_RESTO: 'e2e/a.spec.ts',
      E2E_PROYECTOS: 'escritorio movil',
    })
  })

  it('sin interfaz, sólo escritorio', () => {
    const { env } = comandoDeCorrida({ repetir: [], resto: ['e2e/a.spec.ts'], interfaz: false })
    expect(env.E2E_PROYECTOS).toBe('escritorio')
    expect(env.E2E_REPETIR).toBe('')
  })
})

const carpeta = mkdtempSync(join(tmpdir(), 'e2e-repeticion-'))
afterAll(() => rmSync(carpeta, { recursive: true, force: true }))
const log = join(carpeta, 'llamadas.txt')
// Un pnpm que anota sus argumentos y sale con 1 sólo en la corrida que le toca (`FAKE_REP` o `FAKE_RESTO`).
writeFileSync(
  join(carpeta, 'pnpm'),
  `#!/bin/sh\necho "$*" >> "${log}"\ncase "$*" in *--repeat-each*) exit "\${FAKE_REP:-0}";; *) exit "\${FAKE_RESTO:-0}";; esac\n`,
)
chmodSync(join(carpeta, 'pnpm'), 0o755)

const correr = (env: Record<string, string>) => {
  const r = spawnSync('bash', ['-c', GUION_DE_CORRIDA], {
    env: {
      ...process.env,
      PATH: `${carpeta}:${process.env['PATH'] ?? ''}`,
      E2E_PROYECTOS: 'escritorio',
      E2E_REPETIR: '',
      E2E_RESTO: '',
      E2E_SOLO_ESCRITORIO: '',
      ...env,
    },
    encoding: 'utf8',
  })
  return { codigo: r.status, llamadas: leerLlamadas() }
}
const leerLlamadas = () => {
  try {
    return readFileSync(log, 'utf8').trim().split('\n').filter(Boolean)
  } catch {
    return []
  }
}

describe('e2e-afectados › el guion de la corrida (con un pnpm falso)', () => {
  it('repite el grupo de la rama con --repeat-each=3 --retries=0 y el resto como siempre', () => {
    rmSync(log, { force: true })
    const { codigo, llamadas } = correr({
      E2E_REPETIR: 'e2e/nuevo.spec.ts',
      E2E_RESTO: 'e2e/a.spec.ts',
      E2E_PROYECTOS: 'escritorio movil',
    })
    expect(codigo).toBe(0)
    expect(llamadas).toEqual([
      'exec playwright test e2e/nuevo.spec.ts --project=escritorio --repeat-each=3 --retries=0',
      'exec playwright test e2e/a.spec.ts --project=escritorio --project=movil',
    ])
  })

  it('si cae un repetido sale con el código del grupo repetido, y el resto corre igual', () => {
    rmSync(log, { force: true })
    const { codigo, llamadas } = correr({
      E2E_REPETIR: 'e2e/nuevo.spec.ts',
      E2E_RESTO: 'e2e/a.spec.ts',
      FAKE_REP: '1',
    })
    expect(codigo).toBe(CODIGO_REPETIDO)
    expect(llamadas).toHaveLength(2)
  })

  it('si cae el resto, sale con su código', () => {
    const { codigo } = correr({
      E2E_REPETIR: 'e2e/nuevo.spec.ts',
      E2E_RESTO: 'e2e/a.spec.ts',
      FAKE_RESTO: '1',
    })
    expect(codigo).toBe(CODIGO_RESTO)
  })

  it('si caen los dos, sale con el código de ambos', () => {
    const { codigo } = correr({
      E2E_REPETIR: 'e2e/nuevo.spec.ts',
      E2E_RESTO: 'e2e/a.spec.ts',
      FAKE_REP: '1',
      FAKE_RESTO: '1',
    })
    expect(codigo).toBe(CODIGO_AMBOS)
  })

  it('los de sólo escritorio corren en un comando aparte, sin movil, y su caída cuenta como la del resto', () => {
    rmSync(log, { force: true })
    const { codigo, llamadas } = correr({
      E2E_RESTO: 'e2e/a.spec.ts',
      E2E_SOLO_ESCRITORIO: 'e2e/texto.spec.ts',
      E2E_PROYECTOS: 'escritorio movil',
      FAKE_RESTO: '1',
    })
    expect(codigo).toBe(CODIGO_RESTO)
    expect(llamadas).toEqual([
      'exec playwright test e2e/a.spec.ts --project=escritorio --project=movil',
      'exec playwright test e2e/texto.spec.ts --project=escritorio',
    ])
  })

  it('sin grupo de la rama, no repite nada', () => {
    rmSync(log, { force: true })
    const { codigo, llamadas } = correr({ E2E_RESTO: 'e2e/a.spec.ts' })
    expect(codigo).toBe(0)
    expect(llamadas).toEqual(['exec playwright test e2e/a.spec.ts --project=escritorio'])
  })
})

describe('e2e-afectados › el resumen dice lo que se repite', () => {
  const vacio = {
    specs: [] as string[],
    fuera: [] as string[],
    dirigidos: [],
    textos: [],
    ignorados: [],
    pantallas: [],
    urls: [],
    migraciones: [],
    sinNombres: [],
    delDb: [],
    listas: [],
    presupuestos: [],
    huerfanos: [],
    interfaz: false,
    ci: { modo: 'dirigidos', motivo: '' },
    porRegla: { texto: 0, presupuesto: 0, puntos: 0 },
    reservadas: 0,
    porClase: { url: 0, migración: 0, lista: 0, semilla: 0, defecto: 0 },
  } as unknown as Parameters<typeof resumen>[0]

  it('nombra los specs que se repiten, con las veces y sin reintento', () => {
    const plan = {
      repetir: ['e2e/nuevo.spec.ts'],
      resto: ['e2e/a.spec.ts'],
      fueraDelTope: [] as string[],
    }
    const lineas = resumen(
      { ...vacio, specs: ['e2e/nuevo.spec.ts', 'e2e/a.spec.ts'] },
      'abcdef1234567',
      40,
      plan,
    )
    const texto = lineas.join('\n')
    expect(texto).toContain('2 specs')
    expect(texto).toContain('se repiten 3 veces, sin reintento')
    expect(texto).toContain('--repeat-each=3 --retries=0')
    expect(texto).toContain('pnpm test:e2e e2e/a.spec.ts --project escritorio')
  })

  it('sin specs de la rama no dice nada de repetir', () => {
    const lineas = resumen({ ...vacio, specs: ['e2e/a.spec.ts'] }, 'abcdef1234567', 40, {
      repetir: [],
      resto: ['e2e/a.spec.ts'],
      fueraDelTope: [] as string[],
    })
    expect(lineas.join('\n')).not.toContain('se repiten')
  })

  it('sin ningún e2e que correr lo dice', () => {
    const lineas = resumen(vacio, 'abcdef1234567', 40, {
      repetir: [] as string[],
      resto: [] as string[],
      fueraDelTope: [] as string[],
    })
    expect(lineas).toContain('ningún e2e que correr')
  })
})
