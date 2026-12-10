// Lo que comparten los e2e de «visto» como un correo leído: el peso del nombre de una fila o tarjeta (el `[data-abre-resumen]`) y lo que
// la persona lee de ella. No visto = negrita (700); visto, también el último = peso normal (400), salvo en la tarjeta del lead, cuyo nombre queda
// semibold (600).
import { expect, type Locator } from '@playwright/test'

export const NEGRITA = 700
export const PESO_NORMAL = 400
export const SEMIBOLD = 600

// La marca del último visto: en la tabla, un ojo con tooltip «Último visto» y el texto «, último visto» para el lector, ningún texto a la vista; en la
// tarjeta del celular, el óvalo «Último visto» (`data-visto-marca="ultimo"`).
export function marcaDeUltimoVisto(fila: Locator): Locator {
  return fila
    .getByTitle('Último visto', { exact: true })
    .or(fila.locator('[data-visto-marca="ultimo"]'))
}

export async function pesoDelNombre(fila: Locator): Promise<number> {
  const nombre = fila.locator('[data-abre-resumen]').first()
  return nombre.evaluate((el) => Number(getComputedStyle(el).fontWeight))
}

// La marca de la fila y su peso, juntos: `nuevo` en negrita; `visto` y `ultimo` en peso normal (la tarjeta del lead, semibold).
export async function esperarMarca(
  fila: Locator,
  marca: 'nuevo' | 'visto' | 'ultimo',
): Promise<void> {
  await expect(fila).toHaveAttribute('data-visto', marca)
  const leido = (await fila.locator('[data-encabezado-de-lead]').count()) ? SEMIBOLD : PESO_NORMAL
  await expect.poll(() => pesoDelNombre(fila)).toBe(marca === 'nuevo' ? NEGRITA : leido)
  if (marca === 'ultimo') await expect(marcaDeUltimoVisto(fila)).toBeVisible()
  else await expect(marcaDeUltimoVisto(fila)).toHaveCount(0)
}
