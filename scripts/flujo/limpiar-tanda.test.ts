import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { escenario, TIEMPO } from '../orquestador/prueba/escenario'

// limpiar-tanda.sh en el repo de juguete de scripts/orquestador/prueba/ (con su origin local, un `gh` y un `pnpm` falsos): borra lo
// integrado y lo que se recupera con un comando, deja lo vivo y lo sucio, y `--en-seco` no toca nada.

const git = (cwd: string, ...args: string[]) =>
  execFileSync(
    'git',
    ['-C', cwd, '-c', 'user.name=prueba', '-c', 'user.email=prueba@ejemplo.test', ...args],
    { encoding: 'utf8' },
  )
const DEMO = 'demoref1234567890ab'

/** Tres worktrees (T20 integrado, T21 vivo, T22 integrado pero sucio), dos directorios sueltos, artefactos, 4 respaldos y estado de dos tandas. */
function ponerCosas(t: ReturnType<typeof escenario>) {
  const { repo, datos } = t
  const wts = join(datos, 'worktrees')
  mkdirSync(wts, { recursive: true })
  for (const [id, estado] of [
    ['T20', 'integrado'],
    ['T21', 'corriendo'],
    ['T22', 'integrado'],
  ] as const) {
    git(repo, 'worktree', 'add', '-q', '-b', `feat/${id}`, join(wts, id), 'main')
    t.ponerEst(id, 'estado', estado)
  }
  writeFileSync(join(wts, 'T22/sin-commit.txt'), 'trabajo sin guardar\n')
  mkdirSync(join(wts, 'T23'))
  t.ponerEst('T23', 'estado', 'omitida') // un directorio suelto de una tarea omitida
  mkdirSync(join(wts, 'T24'))
  t.ponerEst('T24', 'estado', 'corriendo') // uno suelto de una tarea viva: se queda

  for (const d of ['e2e-fallos/2026-11-27', 'test-results', '.next/cache', 'coverage'])
    mkdirSync(join(repo, d), { recursive: true })
  writeFileSync(join(repo, 'e2e-fallos/2026-11-27/traza.zip'), 'x'.repeat(4096))
  writeFileSync(join(repo, '.env.local'), 'SECRETO=1\n')
  for (const r of [
    '2026-01-01_000000',
    '2026-02-01_000000',
    '2026-03-01_000000',
    '2026-04-01_000000',
  ])
    mkdirSync(join(repo, 'respaldos', r), { recursive: true })

  // T5 es de una tanda anterior; T6, de la que se cierra (integrada después de `--antes`).
  for (const [id, cuando] of [
    ['T5', '2000-01-01 10:00:00'],
    ['T6', '2099-01-01 10:00:00'],
  ] as const) {
    t.ponerEst(id, 'estado', 'integrado')
    t.ponerEst(id, 'integrado_en', cuando)
    t.ponerEst(id, 'pr', '7')
    t.ponerEst(id, 'sesion-1.log', 'x'.repeat(2048))
    t.ponerEst(id, 'prompt-1-tarea.md', 'el prompt')
  }
  return wts
}

/** Un repo con origin, tres worktrees (T20 integrado, T21 vivo, T22 integrado pero sucio), artefactos, 4 respaldos y estado viejo. */
function preparar() {
  const t = escenario('', { conOrigen: true })
  const { repo, datos } = t
  for (const f of ['limpiar-tanda.sh', 'limpiar-ramas.mjs'])
    cpSync(resolve('scripts/flujo', f), join(repo, 'scripts/flujo', f), { recursive: true })
  mkdirSync(join(repo, 'scripts/demo'), { recursive: true })
  writeFileSync(
    join(repo, 'scripts/demo/alinear-historial.sh'),
    `echo alinear >>"${repo}/llamadas.txt"\necho '✓ el historial ya está alineado con el repo.'\n`,
  )
  writeFileSync(
    join(repo, '.gitignore'),
    '.orquestador/\n.gh-falso/\nnode_modules\nllamadas.txt\nsupabase/.temp/\ne2e-fallos/\ntest-results/\n.next/\ncoverage/\nrespaldos/\n.env.local\n',
  )
  git(repo, 'add', '-A')
  git(repo, 'commit', '-q', '-m', 'guiones')
  const origen = join(mkdtempSync(join(tmpdir(), 'limpiar-origen-')), 'origin.git')
  execFileSync('git', ['clone', '-q', '--bare', repo, origen])
  git(repo, 'remote', 'set-url', 'origin', origen)
  git(repo, 'fetch', '-q', 'origin')

  const wts = ponerCosas(t)
  mkdirSync(join(repo, 'supabase/.temp'), { recursive: true })
  writeFileSync(join(repo, 'supabase/.temp/project-ref'), DEMO)
  const tienda = join(datos, 'tienda-pnpm')
  mkdirSync(tienda)
  writeFileSync(join(tienda, 'paquete'), 'x'.repeat(8192))
  const bin = join(datos, 'bin')
  mkdirSync(bin)
  writeFileSync(
    join(bin, 'gh'),
    `#!/usr/bin/env bash\ncase "$1 $2" in\n  "pr list") echo '[]' ;;\n  "variable get") echo "$DEMO_REF_FALSO" ;;\nesac\n`,
    { mode: 0o755 },
  )
  writeFileSync(
    join(bin, 'pnpm'),
    `#!/usr/bin/env bash\necho "pnpm $*" >>"${repo}/llamadas.txt"\ncase "$1 $2" in\n  "store path") echo "${tienda}" ;;\n  "store prune") rm -f "${tienda}/paquete" ;;\n  "exec supabase") echo 'Remote database is up to date.' ;;\nesac\n`,
    { mode: 0o755 },
  )
  const correr = (...args: string[]) => {
    const r = spawnSync('bash', [join(repo, 'scripts/flujo/limpiar-tanda.sh'), ...args], {
      encoding: 'utf8',
      cwd: repo,
      env: {
        NODE_ENV: 'test',
        PATH: `${bin}:${process.env['PATH'] ?? ''}`,
        HOME: datos,
        DEMO_REF_FALSO: DEMO,
        SUPABASE_ACCESS_TOKEN: 'token',
        SUPABASE_DB_PASSWORD: 'clave',
      },
    })
    return { estado: r.status, salida: r.stdout + r.stderr }
  }
  const ramas = () =>
    git(repo, 'for-each-ref', 'refs/heads', '--format=%(refname:short)').split('\n')
  const llamadas = () =>
    existsSync(join(repo, 'llamadas.txt')) ? readFileSync(join(repo, 'llamadas.txt'), 'utf8') : ''
  return { ...t, wts, correr, ramas, llamadas, tienda }
}

it(
  'borra el worktree integrado, sus ramas, los artefactos, los respaldos viejos y el estado de tandas anteriores; deja lo vivo, lo sucio y lo que no es suyo',
  () => {
    const t = preparar()
    const { estado, salida } = t.correr('--antes', String(Math.floor(Date.now() / 1000)))
    expect(estado, salida).toBe(0)
    // Worktrees: el integrado y el suelto de una tarea omitida se van; el vivo y el sucio, no.
    expect(existsSync(join(t.wts, 'T20'))).toBe(false)
    expect(existsSync(join(t.wts, 'T23'))).toBe(false)
    expect(existsSync(join(t.wts, 'T21'))).toBe(true)
    expect(existsSync(join(t.wts, 'T24'))).toBe(true)
    expect(existsSync(join(t.wts, 'T22/sin-commit.txt'))).toBe(true)
    expect(salida).toContain('dejo el worktree de T22 (integrado): tiene cambios sin commit')
    // Ramas: la integrada de un worktree que ya no está se va; las de worktrees que quedan, no.
    expect(t.ramas()).toEqual(expect.arrayContaining(['main', 'feat/T21', 'feat/T22']))
    expect(t.ramas()).not.toContain('feat/T20')
    // Artefactos y respaldos: quedan los 2 más nuevos; `.env.local` y `node_modules` no se tocan.
    for (const d of ['e2e-fallos', 'test-results', '.next', 'coverage'])
      expect(existsSync(join(t.repo, d)), d).toBe(false)
    expect(existsSync(join(t.repo, 'respaldos/2026-01-01_000000'))).toBe(false)
    expect(existsSync(join(t.repo, 'respaldos/2026-02-01_000000'))).toBe(false)
    expect(existsSync(join(t.repo, 'respaldos/2026-03-01_000000'))).toBe(true)
    expect(existsSync(join(t.repo, 'respaldos/2026-04-01_000000'))).toBe(true)
    expect(existsSync(join(t.repo, '.env.local'))).toBe(true)
    expect(existsSync(join(t.repo, 'node_modules'))).toBe(true)
    // Estado: de la tanda anterior queda sólo cómo terminó; la cerrada queda entera.
    expect(existsSync(join(t.datos, 'estado/T5/sesion-1.log'))).toBe(false)
    expect(existsSync(join(t.datos, 'estado/T5/prompt-1-tarea.md'))).toBe(false)
    for (const f of ['estado', 'pr', 'integrado_en'])
      expect(existsSync(join(t.datos, 'estado/T5', f)), f).toBe(true)
    expect(existsSync(join(t.datos, 'estado/T6/sesion-1.log'))).toBe(true)
    // pnpm: el store se poda y la demo se alinea y se mira contra el dry-run.
    expect(existsSync(join(t.tienda, 'paquete'))).toBe(false)
    expect(t.llamadas()).toContain('pnpm store prune')
    expect(t.llamadas()).toContain('alinear')
    expect(t.llamadas()).toContain('pnpm exec supabase db push --dry-run')
    expect(salida).toContain('la demo no tiene migraciones pendientes')
    expect(salida.trim().split('\n').at(-1)).toMatch(
      /^limpiar-tanda: liberé [\d.]+\S*B en \d+ cosas$/,
    )
    // Idempotente: la segunda vez no hay nada más que borrar.
    const otra = t.correr('--antes', String(Math.floor(Date.now() / 1000)))
    expect(otra.estado).toBe(0)
    expect(otra.salida).not.toContain('✓ borrado')
  },
  TIEMPO,
)

it(
  '--en-seco cuenta lo que borraría y no borra nada',
  () => {
    const t = preparar()
    const antes = t.ramas()
    const { estado, salida } = t.correr(
      '--en-seco',
      '--antes',
      String(Math.floor(Date.now() / 1000)),
    )
    expect(estado, salida).toBe(0)
    expect(salida).toContain('se borraría')
    expect(salida).toMatch(/limpiar-tanda: se liberarían /)
    for (const p of ['worktrees/T20', 'worktrees/T23'])
      expect(existsSync(join(t.datos, p)), p).toBe(true)
    for (const d of [
      'e2e-fallos',
      'test-results',
      '.next',
      'coverage',
      'respaldos/2026-01-01_000000',
    ])
      expect(existsSync(join(t.repo, d)), d).toBe(true)
    expect(existsSync(join(t.datos, 'estado/T5/sesion-1.log'))).toBe(true)
    expect(existsSync(join(t.tienda, 'paquete'))).toBe(true)
    expect(t.ramas()).toEqual(antes)
    expect(t.llamadas()).toBe('')
  },
  TIEMPO,
)

it(
  'el checkout principal fuera de main no se toca, y un proyecto enlazado que no es la demo tampoco',
  () => {
    const t = preparar()
    git(t.repo, 'checkout', '-q', '-b', 'otra')
    writeFileSync(join(t.repo, 'supabase/.temp/project-ref'), 'produccion0000000000')
    const { estado, salida } = t.correr()
    expect(estado, salida).toBe(0)
    expect(salida).toContain('el checkout principal está en otra, no en main: no lo toco')
    expect(salida).toContain('el proyecto enlazado no es la demo: no lo toco')
    expect(git(t.repo, 'branch', '--show-current').trim()).toBe('otra')
    expect(t.llamadas()).not.toContain('alinear')
    expect(t.llamadas()).not.toContain('db push')
  },
  TIEMPO,
)

it(
  'sin red salta lo remoto y lo dice; sin credenciales salta la base; lo local se limpia igual',
  () => {
    const t = preparar()
    git(t.repo, 'remote', 'set-url', 'origin', join(t.repo, 'no-existe.git'))
    const { estado, salida } = t.correr()
    expect(estado, salida).toBe(0)
    expect(salida).toContain('sin red (o sin origin): salto main, las ramas y la base de la demo')
    expect(existsSync(join(t.repo, 'e2e-fallos'))).toBe(false)
    expect(existsSync(join(t.wts, 'T20'))).toBe(false)
    expect(t.llamadas()).not.toContain('alinear')
  },
  TIEMPO,
)
