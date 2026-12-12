// Lo que comparten los e2e de los teléfonos de la ficha: un lead de Berta con el código de país
// guardado (como lo deja el alta) y su ficha abierta, y los números que no se repiten.
import { expect, type Page } from '@playwright/test'
import { entrar } from './alta'
import {
  elegirEnElMenuDeLaFicha,
  fijarCodigoDePais,
  irAFicha,
  nuevoLead,
  tituloDeLaFicha,
  type LeadDePrueba,
} from './leads-ficha'
import { telefonoAlAzar } from './leads-alta'
import type { TerrenoDelListado } from './leads-listado'

// Un número nacional que no se repite: la base lo guarda con el código de la empresa.
export const nacional = () => telefonoAlAzar()
export const completoCon = (t: TerrenoDelListado, nac: string) => `${t.codigo}${nac}`

export async function fichaDeBerta(
  t: TerrenoDelListado,
  page: Page,
  corto: string,
): Promise<LeadDePrueba & { nac: string }> {
  const nac = nacional()
  const lead = await nuevoLead({
    corto,
    telefono: completoCon(t, nac),
    deQuien: t.personas.berta,
  })
  await fijarCodigoDePais(lead.id, t.codigo)
  await entrar(page, t.personas.berta)
  await irAFicha(page, lead.id)
  await expect(tituloDeLaFicha(page, lead.nombre)).toBeVisible()
  return { ...lead, nac }
}

// «Agregar teléfono» tiene su URL (`?panel=editar-lead&extra=nuevo`): en «Editar lead» se escribe en su tarjeta; en el drawer de los
// teléfonos es un modal. La ficha muestra los teléfonos sólo para leer.
export const modalDeExtra = (page: Page) =>
  page
    .getByRole('group', { name: 'Agregar teléfono' })
    .or(page.getByRole('dialog', { name: 'Agregar teléfono' }))

// La lectura que `router.refresh()` pide tras agregar o quitar un extra (la petición RSC de la ficha, sin las de precarga). Un cambio de URL con
// ella en vuelo la pierde: se registra antes de enviar y se espera antes de cerrar el panel. Devuelve la espera.
export function lecturaTrasElExtra(page: Page, leadId: string) {
  return page
    .waitForResponse((respuesta) => {
      const pedido = respuesta.request()
      const cabeceras = pedido.headers()
      return (
        cabeceras['rsc'] === '1' &&
        cabeceras['next-router-prefetch'] === undefined &&
        new URL(pedido.url()).pathname === `/leads/${leadId}`
      )
    })
    .then((respuesta) => respuesta.finished())
}

// Donde se administran los teléfonos: el modal de edición («Editar lead · …») o, sin `leads.editar`, el drawer («Teléfonos de …»).
export const panelConTelefonos = (page: Page) =>
  page.getByRole('dialog', { name: /^(Editar|Teléfonos de) / })

export const botonAgregarTelefono = (page: Page) =>
  panelConTelefonos(page).getByRole('button', { name: 'Agregar teléfono' })

// Abre el panel con «Editar» de la cabecera o, sin él, con «Editar teléfonos» (la página hidrata antes de que el clic valga).
export async function abrirPanelConTelefonos(page: Page) {
  const panel = panelConTelefonos(page)
  // «Editar lead» del «⋯» de la cabecera; con sólo los teléfonos, «Editar teléfonos». Tras guardar el panel se vuelve a dibujar: si ya
  // está, no se toca nada.
  await elegirEnElMenuDeLaFicha(page, /^Editar (lead|teléfonos)$/, panel)
  return panel
}

export async function abrirAgregarTelefono(page: Page) {
  await abrirPanelConTelefonos(page)
  await botonAgregarTelefono(page).click()
  await expect(modalDeExtra(page).getByLabel('Teléfono extra')).toBeFocused()
  return modalDeExtra(page)
}

// En el celular el modal entra entero en la pantalla (va arriba y su cuerpo se desplaza).
export async function cabeEnLaPantalla(page: Page, dialogo: ReturnType<Page['getByRole']>) {
  const caja = await dialogo.boundingBox()
  const pantalla = page.viewportSize()
  expect(caja).not.toBeNull()
  expect(pantalla).not.toBeNull()
  if (caja && pantalla) {
    expect(caja.y).toBeGreaterThanOrEqual(0)
    expect(caja.x).toBeGreaterThanOrEqual(0)
    expect(caja.y + caja.height).toBeLessThanOrEqual(pantalla.height + 1)
    expect(caja.x + caja.width).toBeLessThanOrEqual(pantalla.width + 1)
  }
}
