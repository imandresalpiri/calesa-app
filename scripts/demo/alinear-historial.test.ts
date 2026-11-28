import { execFileSync, spawnSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

// `alinear-historial.sh` marca como revertidas las versiones que el proyecto enlazado tiene y el repo ya no (las que reemplaza la base
// aplastada). Se prueba en un repo git de mentira con un `pnpm` falso que hace de `supabase`: `migration list` devuelve la tabla que
// arma cada caso y `migration repair` sólo anota lo que le piden.
const GUION = resolve('scripts/demo/alinear-historial.sh')
const dirs: string[] = []
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

const git = (cwd: string, ...args: string[]) =>
  execFileSync(
    'git',
    ['-c', 'user.name=t', '-c', 'user.email=t@t.test', '-c', 'commit.gpgsign=false', ...args],
    { cwd, encoding: 'utf8' },
  )

type Caso = {
  /** Migraciones de `main` antes del aplastado (la última es la que la base reemplaza). */
  antes: string[]
  /** Versión de la base nueva: una de `antes`, o una que nació en el mismo PR. */
  base: string
  /** Lo que el proyecto tiene aplicado. */
  remoto: string[]
  /** Sin la historia anterior al commit de la base (checkout superficial). */
  superficial?: boolean
}

function correr({ antes, base, remoto, superficial }: Caso) {
  const repo = mkdtempSync(join(tmpdir(), 'alinear-'))
  dirs.push(repo)
  const migraciones = join(repo, 'supabase/migrations')
  mkdirSync(migraciones, { recursive: true })
  mkdirSync(join(repo, 'scripts/demo'), { recursive: true })
  copyFileSync(GUION, join(repo, 'scripts/demo/alinear-historial.sh'))
  git(repo, 'init', '-q', '-b', 'main')
  if (!superficial) {
    for (const v of antes) writeFileSync(join(migraciones, `${v}_cambio.sql`), `-- ${v}\n`)
    git(repo, 'add', '-A')
    git(repo, 'commit', '-q', '-m', 'antes del aplastado')
    for (const v of antes) rmSync(join(migraciones, `${v}_cambio.sql`))
  }
  writeFileSync(join(migraciones, `${base}_base.sql`), '-- la base\n')
  git(repo, 'add', '-A')
  git(repo, 'commit', '-q', '-m', 'aplastar')

  const tabla = [...new Set([...remoto, base])]
    .sort()
    .map((v) => `   ${v === base ? v : ''} | ${remoto.includes(v) ? v : ''} | 2026-11-28`)
    .join('\n')
  const bin = join(repo, 'bin')
  mkdirSync(bin)
  writeFileSync(
    join(repo, 'tabla.txt'),
    `   Local          | Remote         | Time (UTC)\n${tabla}\n`,
  )
  writeFileSync(
    join(bin, 'pnpm'),
    `#!/usr/bin/env bash
# pnpm exec supabase <orden...>
shift 2
if [ "$1 $2" = "migration list" ]; then cat "${join(repo, 'tabla.txt')}"; exit 0; fi
echo "$*" >> "${join(repo, 'repairs.log')}"
`,
  )
  chmodSync(join(bin, 'pnpm'), 0o755)
  const r = spawnSync('bash', ['scripts/demo/alinear-historial.sh'], {
    cwd: repo,
    env: {
      NODE_ENV: 'test',
      PATH: `${bin}:${process.env['PATH'] ?? ''}`,
      HOME: process.env['HOME'] ?? '',
    },
    encoding: 'utf8',
  })
  let repairs: string[] = []
  try {
    repairs = readFileSync(join(repo, 'repairs.log'), 'utf8').trim().split('\n')
  } catch {
    // sin repairs
  }
  return { estado: r.status, salida: r.stdout, error: r.stderr, repairs }
}

const ANTES = ['20261101100000', '20261110100000', '20261120100000']

describe('alinear-historial.sh', () => {
  it('base con la versión de la última reemplazada: revierte las viejas y deja la base como está', () => {
    const r = correr({ antes: ANTES, base: '20261120100000', remoto: ANTES })
    expect(r.estado).toBe(0)
    expect(r.repairs).toEqual([
      'migration repair --linked --status reverted 20261101100000 20261110100000',
    ])
  })

  it('base nacida en el mismo PR (caso #652): el proyecto tiene todas las reemplazadas, se revierten y la base queda aplicada', () => {
    const r = correr({ antes: ANTES, base: '20261128195547', remoto: ANTES })
    expect(r.estado).toBe(0)
    expect(r.repairs).toEqual([
      `migration repair --linked --status reverted ${ANTES.join(' ')}`,
      'migration repair --linked --status applied 20261128195547',
    ])
  })

  it('base nacida en el mismo PR y al proyecto le falta una migración real: se niega y no toca nada', () => {
    const r = correr({
      antes: ANTES,
      base: '20261128195547',
      remoto: ['20261101100000', '20261120100000'],
    })
    expect(r.estado).toBe(1)
    expect(r.error).toContain('20261110100000')
    expect(r.repairs).toEqual([])
  })

  it('sin la historia de git de lo que reemplaza la base (checkout superficial): se niega y lo dice', () => {
    const r = correr({ antes: ANTES, base: '20261128195547', remoto: ANTES, superficial: true })
    expect(r.estado).toBe(1)
    expect(r.error).toContain('fetch-depth')
    expect(r.repairs).toEqual([])
  })

  it('una versión posterior a la base que el repo no tiene no es de un aplastado: se niega', () => {
    const r = correr({ antes: ANTES, base: '20261120100000', remoto: [...ANTES, '20261201100000'] })
    expect(r.estado).toBe(1)
    expect(r.error).toContain('posterior a la base')
    expect(r.repairs).toEqual([])
  })

  it('sin versiones de más no hace nada', () => {
    const r = correr({ antes: ANTES, base: '20261120100000', remoto: ['20261120100000'] })
    expect(r.estado).toBe(0)
    expect(r.salida).toContain('ya está alineado')
    expect(r.repairs).toEqual([])
  })
})
