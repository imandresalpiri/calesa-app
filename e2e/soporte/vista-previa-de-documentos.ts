import { expect, type Locator, type Page } from '@playwright/test'

// El modal «Vista previa» de un documento: cómo encontrarlo, qué nombre muestra y cuánto mide.
export const vista = (page: Page) => page.getByRole('dialog', { name: 'Vista previa' })
export const nombreMostrado = (modal: Locator) =>
  modal.locator('[data-vista-previa-del-documento] [title]').first()

// El alto y el ancho del modal: no cambian entre una imagen, un PDF y un aviso.
export async function cajaDe(modal: Locator): Promise<{ width: number; height: number }> {
  // Se mide con la animación de apertura terminada: a medio abrir el modal es más chico.
  await modal.evaluate((el) =>
    Promise.all(el.getAnimations().map((animacion) => animacion.finished)),
  )
  const caja = await modal.boundingBox()
  if (!caja) throw new Error('El modal no tiene caja.')
  return { width: Math.round(caja.width), height: Math.round(caja.height) }
}

async function medidaDe(locator: Locator) {
  const medida = await locator.boundingBox()
  if (!medida) throw new Error('Sin caja.')
  return medida
}

// La franja bajo el visor de un documento aprobado: el interruptor en la fila del estado (en el celular, justo debajo) y el visor hasta cerca del borde de abajo del modal.
export async function exigirLaFranja(modal: Locator, enCelular: boolean): Promise<void> {
  const estado = await medidaDe(modal.getByText('Aprobado', { exact: true }))
  const interruptor = await medidaDe(modal.getByRole('switch', { name: 'Visible en el portal' }))
  const centro = interruptor.y + interruptor.height / 2
  if (enCelular) {
    expect(centro).toBeGreaterThan(estado.y + estado.height)
    expect(centro - (estado.y + estado.height)).toBeLessThan(44)
  } else {
    expect(centro).toBeGreaterThan(estado.y)
    expect(centro).toBeLessThan(estado.y + estado.height)
    expect(interruptor.x).toBeGreaterThan(estado.x + estado.width)
  }
  const visor = await medidaDe(modal.locator('[data-caja-del-archivo]'))
  const caja = await medidaDe(modal)
  expect(caja.y + caja.height - (visor.y + visor.height)).toBeLessThan(120)
}
