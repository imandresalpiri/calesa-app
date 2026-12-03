import { appendFileSync } from 'node:fs'
import { relative } from 'node:path'
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'
import { avisoDeRepeticiones, type Repeticion } from '../../scripts/e2e-fallos'

// Nombra en qué repetición cayó un spec que el PR agrega o cambia (`--repeat-each=3 --retries=0`, el paso «repetir» del job `e2e` de
// `ci.yml`). El reporter `list` no dice la repetición; éste la anota en el PR y en el resumen de la corrida.
export default class ReporterDeRepeticiones implements Reporter {
  private readonly repeticiones: Repeticion[] = []
  private total = 1

  onBegin(config: { projects: readonly { repeatEach: number }[] }): void {
    this.total = Math.max(1, ...config.projects.map((p) => p.repeatEach))
  }

  onTestEnd(test: TestCase, resultado: TestResult): void {
    // Contra lo esperado, no contra «passed»: una prueba con `test.fail()` que cae es lo esperado, y si pasa es una caída.
    const estado =
      resultado.status === 'skipped'
        ? 'saltada'
        : resultado.status === test.expectedStatus
          ? 'pasó'
          : 'cayó'
    this.repeticiones.push({
      archivo: relative(process.cwd(), test.location.file),
      linea: test.location.line,
      titulo: test.title,
      proyecto: test.parent.project()?.name ?? '',
      repeticion: test.repeatEachIndex + 1,
      estado,
      ...(estado === 'saltada'
        ? { motivo: test.annotations.find((a) => a.type === 'skip')?.description ?? '' }
        : {}),
    })
  }

  onEnd(): void {
    const { anotaciones, resumen } = avisoDeRepeticiones(this.repeticiones, this.total)
    // Las órdenes de GitHub (`::error …`) se leen de la salida estándar.
    for (const a of anotaciones) process.stdout.write(`${a}\n`)
    const archivo = process.env['GITHUB_STEP_SUMMARY']
    if (archivo) appendFileSync(archivo, `### e2e repetidos\n\n${resumen}`)
  }
}
