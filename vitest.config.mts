import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import { ReporterDeSalida } from './scripts/reporter-de-salida'
import { CARPETA_DE_SALIDAS, nombreDeCorrida } from './scripts/salida-de-test'

// `pnpm test` corre esto y después las pruebas del kit con `node --test` (`pnpm test:kit`).
// Cada corrida guarda su salida y su JSON en `test-salidas/<corrida>/` (ignorada por git; quedan las cinco últimas).
// Al fijar `reporters` Vitest ya no elige solo entre `agent` y `default`: se repite su elección (con su `std-env`).
const { isAgent } = createRequire(createRequire(import.meta.url).resolve('vitest/package.json'))(
  'std-env',
) as { isAgent: boolean }
const corrida = nombreDeCorrida(new Date(), process.pid)

// En un worktree del orquestador corren `PARALELO` carriles a la vez: cada Vitest usa su parte de los núcleos para no ahogar a los otros
// (con carga ≈ 22–40 en 8 núcleos `pnpm test` tardaba 11–35 min). Fuera de él (o con un solo carril) Vitest usa los núcleos de siempre.
function trabajadoresDelCarril(): number | undefined {
  if (!process.cwd().includes('/.orquestador/worktrees/')) return undefined
  let paralelo = Number(process.env['PARALELO'])
  if (!Number.isInteger(paralelo) || paralelo < 1) {
    const config = readFileSync('./scripts/orquestador/config.env', 'utf8')
    paralelo = Number(/^PARALELO=(\d+)/m.exec(config)?.[1])
  }
  if (!Number.isInteger(paralelo) || paralelo <= 1) return undefined
  return Math.max(1, Math.floor(availableParallelism() / paralelo))
}
const maxWorkers = trabajadoresDelCarril()

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: [
      'src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
      'supabase/tests/**/*.test.ts',
      'design/**/*.test.ts',
    ],
    // Vitest NO puede testear Server Components async. Esos van a Playwright (e2e/).
    exclude: [
      '**/node_modules/**',
      '**/e2e/**',
      '**/.next*/**',
      '.claude/worktrees/**',
      '.orquestador/**',
    ],
    passWithNoTests: true,
    ...(maxWorkers ? { maxWorkers } : {}),
    // En el runner de CI (2 vCPU) una prueba de componente con jsdom rozaba los 5 s de fábrica (en calesa-app cayó seis veces con
    // 5,3–5,6 s), y cada rojo de main contagia a los PR que salen de él. En local pasa igual con tres carriles a la vez (carga ≈ 25):
    // un tope, el mismo en los dos lados.
    testTimeout: 15_000,
    // Los `beforeAll` que levantan un PGlite con funciones de la base pasaban los 10 s de fábrica con la máquina cargada.
    hookTimeout: 30_000,
    reporters: [
      isAgent ? 'agent' : 'default',
      ['json', { outputFile: `${CARPETA_DE_SALIDAS}/${corrida}/resultado.json` }],
      new ReporterDeSalida(corrida),
    ],
    coverage: { include: ['src/modules/*/entities/**'] },
  },
})
