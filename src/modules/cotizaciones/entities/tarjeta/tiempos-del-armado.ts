// Cuánto tarda cada paso de lo que arma el servidor para la tarjeta (la imagen y las rutas de «Compartir la cotización»), para la cabecera
// `Server-Timing` (la pestaña de red y los e2e que miden la vista previa: `docs/RENDIMIENTO.md`). Es una cabecera, no un número que se muestra.
export type AnotarPaso = (paso: string, ms: number) => void

// Corre `hacer` y anota cuánto tardó en `paso` (también si falla). Sin `anotar`, sólo corre.
export async function conTiempo<T>(
  anotar: AnotarPaso | undefined,
  paso: string,
  hacer: () => Promise<T>,
): Promise<T> {
  if (anotar === undefined) {
    return hacer()
  }
  const inicio = performance.now()
  try {
    return await hacer()
  } finally {
    anotar(paso, performance.now() - inicio)
  }
}

// Los pasos en el orden en que se anotaron, en ms enteros: `huella;dur=12, hoja;dur=80`. Un paso repetido suma.
export function cabeceraDeTiempos(pasos: Readonly<Record<string, number>>): string {
  return Object.entries(pasos)
    .map(([paso, ms]) => `${paso};dur=${String(Math.round(ms))}`)
    .join(', ')
}

// Un juego de pasos que se va llenando: `anotar` para pasarlo a quien arma y `cabecera()` al responder.
export function pasosDelArmado(): { pasos: Record<string, number>; anotar: AnotarPaso } {
  const pasos: Record<string, number> = {}
  return {
    pasos,
    anotar: (paso, ms) => {
      pasos[paso] = (pasos[paso] ?? 0) + ms
    },
  }
}
