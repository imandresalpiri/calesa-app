import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { BLOQUEA_MENSAJE, PASA_MENSAJE } from './bloquear-mensaje.casos'

// La parte del hook de Bash (`bloquear-peligrosos.sh`) que lee el mensaje de un `git commit` y lo pasa por commitlint: el resto del hook
// se prueba en `bloquear-peligrosos.test.ts`. Con el hook de verdad, desde una carpeta cualquiera (leer el mensaje no mira el repo).
const HOOK = resolve('.claude/hooks/bloquear-peligrosos.sh')
const DEL_PRE_COMMIT = ['pnpm', 'npx', 'lefthook', 'eslint', 'prettier', 'tsc']

let raiz = ''
let cwd = ''

// `bin`: una carpeta que va primero en el PATH.
function correr(command: string, opciones: { cwd?: string; hook?: string; bin?: string } = {}) {
  const r = spawnSync('bash', [opciones.hook ?? HOOK], {
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: opciones.cwd ?? cwd }),
    encoding: 'utf8',
    env: {
      NODE_ENV: 'test',
      PATH: [opciones.bin, process.env['PATH']].filter(Boolean).join(delimiter),
    },
  })
  return { estado: r.status, motivo: r.stderr }
}

// Una copia de los hooks (con la raíz del repo que ella calcula, sin `node_modules`).
function copiaDeLosHooks(nombre: string, sin?: string) {
  const dir = join(raiz, nombre, '.claude/hooks')
  mkdirSync(dir, { recursive: true })
  for (const f of readdirSync(resolve('.claude/hooks')))
    if (f !== sin) copyFileSync(resolve('.claude/hooks', f), join(dir, f))
  return join(dir, 'bloquear-peligrosos.sh')
}

// El mensaje de un `git commit` pasa por commitlint antes del pre-commit (bloquear-mensaje.sh): lo que `commit-msg` rechazaría, se
// rechaza antes de format, lint, typecheck y mapa. Lo que no se lee sin ejecutar algo, pasa.
describe('el mensaje del commit', () => {
  let bueno = ''
  let malo = ''
  beforeAll(() => {
    raiz = mkdtempSync(join(tmpdir(), 'bloquear-mensaje-'))
    cwd = join(raiz, 'trabajo')
    mkdirSync(cwd)
    bueno = join(raiz, 'mensaje-bueno.txt')
    malo = join(raiz, 'mensaje-malo.txt')
    writeFileSync(bueno, 'feat(leads): verificar el teléfono\n\ncuerpo\n')
    writeFileSync(malo, 'feat(leads): Verificar el teléfono\n')
  })
  afterAll(() => {
    rmSync(raiz, { recursive: true, force: true })
  })
  const real = (c: string) => c.replaceAll('ARCHIVO_BUENO', bueno).replaceAll('ARCHIVO_MALO', malo)

  it.each(BLOQUEA_MENSAJE)('bloquea: %s', (comando) => {
    const { estado, motivo } = correr(real(comando))
    expect({ estado, motivo: motivo.includes('commitlint') && /\[[a-z-]+\]/.test(motivo) }).toEqual(
      {
        estado: 2,
        motivo: true,
      },
    )
  })

  it.each(PASA_MENSAJE)('deja pasar: %s', (comando) => {
    expect(correr(real(comando)).estado).toBe(0)
  })

  it('el motivo trae lo que commitlint dice de cada problema', () => {
    const { motivo } = correr("git commit -m 'feat(zzz): Mal.'")
    expect(motivo).toContain('[scope-enum]')
    expect(motivo).toContain('[subject-case]')
    expect(motivo).toContain('[subject-full-stop]')
  })

  it('un -F relativo se lee desde el cwd (o el -C)', () => {
    expect(correr('git commit -F mensaje-malo.txt', { cwd: raiz }).estado).toBe(2)
    expect(correr('git commit -F mensaje-bueno.txt', { cwd: raiz }).estado).toBe(0)
    expect(correr('git -C .. commit -F mensaje-malo.txt').estado).toBe(2)
  })

  it('sin commitlint instalado o con otra falla, pasa y lo dice en una línea', () => {
    const hook = copiaDeLosHooks('hook-sin-commitlint')
    const sinBin = join(hook, '../../..')
    const r = correr("git commit -m 'feat(zzz): Mal'", { hook })
    expect(r.estado).toBe(0)
    expect(r.motivo.trim().split('\n')).toHaveLength(1)
    expect(r.motivo).toContain('commitlint no está instalado')
    // sin configuración (salida 9), commitlint no juzga el mensaje
    mkdirSync(join(sinBin, 'node_modules/.bin'), { recursive: true })
    symlinkSync(
      resolve('node_modules/.bin/commitlint'),
      join(sinBin, 'node_modules/.bin/commitlint'),
    )
    const r2 = correr("git commit -m 'feat(zzz): Mal'", { hook })
    expect(r2.estado).toBe(0)
    expect(r2.motivo).toContain('no es el mensaje')
  })

  it('sin mensaje-del-commit.mjs o bloquear-mensaje.sh al lado, el hook bloquea todo', () => {
    for (const falta of ['mensaje-del-commit.mjs', 'bloquear-mensaje.sh']) {
      const { estado, motivo } = correr('git commit -m "docs(docs): x"', {
        hook: copiaDeLosHooks(`hook-sin-${falta}`, falta),
      })
      expect(estado, falta).toBe(2)
      expect(motivo, falta).toContain(falta)
    }
  })

  // Lo que importa es que el hook sólo juzgue el mensaje: el pre-commit lo corre git. Se mira qué se llamó, no el reloj (con la máquina
  // cargada un tope de un segundo caía sin que nada hubiera cambiado).
  it('un commit válido sólo llama a commitlint: no corre el pre-commit', () => {
    const hook = copiaDeLosHooks('hook-con-testigos')
    const repo = join(hook, '../../..')
    const bin = join(repo, 'node_modules/.bin')
    const llamadas = join(repo, 'llamadas.txt')
    mkdirSync(bin, { recursive: true })
    for (const nombre of ['commitlint', ...DEL_PRE_COMMIT])
      writeFileSync(join(bin, nombre), `#!/bin/sh\necho ${nombre} >>'${llamadas}'\n`, {
        mode: 0o755,
      })
    const r = correr("git commit -m 'feat(leads): verificar el teléfono al tipear'", { hook, bin })
    expect(r.estado).toBe(0)
    expect(readFileSync(llamadas, 'utf8')).toBe('commitlint\n')
  })
})
