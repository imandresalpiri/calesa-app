// Lo que repiten los e2e del alta rápida («Nuevo lead»): las personas con sus permisos, cómo se abre
// el modal y un teclado que cuenta lo que se pulsa.
import { expect, type Locator, type Page } from '@playwright/test'
import {
  PREFIJO_ROL_E2E,
  borrarPersonasDePrueba,
  borrarRolesDePrueba,
  correoDePrueba,
  crearDuenaDePrueba,
  crearPersona,
  darRolDePrueba,
} from './base'
import { CLAVE } from './inventario'
import { borrarCamposDeLeadDePrueba } from './leads'
import { fijarCatalogosDeLead } from './leads-alta'
import { entrarConSesion } from './pasos'

export const CONTRASENA = CLAVE

export type PersonasDelAlta = {
  // Todo lo ve y lo crea (el rol de dueño).
  duena: string
  // Dos asesoras: crean leads y ven sólo los suyos.
  berta: string
  carlos: string
  // Ve leads de todos pero no crea ninguno, ni tiene cartera.
  sinCrear: string
  // Ve los leads «todos» y puede crear: no es de la cartera de lo ajeno.
  veTodos: string
  nombres: { berta: string; carlos: string }
}

const ASESORA = [
  'leads.crear',
  { clave: 'leads.ver', alcance: 'propios' as const },
  { clave: 'leads.editar', alcance: 'propios' as const },
  { clave: 'leads.telefonos_extra.editar', alcance: 'propios' as const },
  // Mover quién tiene el lead (y enviarlo a la papelera): los de su cartera como dueña.
  { clave: 'leads.compartir', alcance: 'propios' as const },
  { clave: 'leads.transferir', alcance: 'propios' as const },
  { clave: 'leads.eliminar', alcance: 'propios' as const },
]

// Crea la dueña, dos asesoras y dos personas más, y deja los orígenes y tipos de seguimiento que el
// modal ofrece. Devuelve cómo restaurar los catálogos.
export async function prepararAlta(proyecto: string) {
  await borrarCamposDeLeadDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  const nombres = { berta: 'Berta Alta Prueba', carlos: 'Carlos Alta Prueba' }
  const personas: PersonasDelAlta = {
    duena: correoDePrueba(`duena-alta-${proyecto}`),
    berta: correoDePrueba(`berta-alta-${proyecto}`),
    carlos: correoDePrueba(`carlos-alta-${proyecto}`),
    sinCrear: correoDePrueba(`sincrear-alta-${proyecto}`),
    veTodos: correoDePrueba(`vetodos-alta-${proyecto}`),
    nombres,
  }
  await crearDuenaDePrueba({ email: personas.duena, contrasena: CONTRASENA, nombre: 'Dalia Alta' })
  const otras = [
    { email: personas.berta, nombre: nombres.berta, rol: 'berta', permisos: ASESORA },
    { email: personas.carlos, nombre: nombres.carlos, rol: 'carlos', permisos: ASESORA },
    {
      email: personas.sinCrear,
      nombre: 'Sin Crear Alta',
      rol: 'sincrear',
      permisos: [{ clave: 'leads.ver', alcance: 'todos' as const }],
    },
    {
      email: personas.veTodos,
      nombre: 'Ve Todos Alta',
      rol: 'vetodos',
      permisos: ['leads.crear', { clave: 'leads.ver', alcance: 'todos' as const }],
    },
  ]
  // La dueña va primero y sola (la primera persona nace dueña); las demás, a la vez: cada `createUser` tarda ~80 ms (bcrypt) y eran
  // cuatro en fila en cada `beforeAll`. `docs/RENDIMIENTO.md`.
  await Promise.all(
    otras.map(async (persona) => {
      await crearPersona({
        email: persona.email,
        contrasena: CONTRASENA,
        nombre: persona.nombre,
        invitada: true,
      })
      await darRolDePrueba({
        email: persona.email,
        rol: {
          nombre: `${PREFIJO_ROL_E2E}Alta ${persona.rol} ${proyecto}`,
          clave: `e2e_alta_${persona.rol}_${proyecto.replaceAll(/[^a-z0-9]/g, '_')}`,
        },
        permisos: persona.permisos,
      })
    }),
  )
  return { personas, restaurarCatalogos: await fijarCatalogosDeLead() }
}

export async function limpiarAlta(restaurarCatalogos: () => Promise<void>): Promise<void> {
  await borrarCamposDeLeadDePrueba()
  await borrarPersonasDePrueba()
  await borrarRolesDePrueba()
  await restaurarCatalogos()
}

// Reusa la sesión de la cuenta dentro del spec (ver `entrarConSesion`).
export async function entrar(
  page: Page,
  correo: string,
  opciones?: { fresco?: boolean },
): Promise<void> {
  await entrarConSesion(page, correo, CONTRASENA, opciones)
}

export const dialogo = (page: Page): Locator => page.getByRole('dialog', { name: 'Nuevo lead' })

// «Lead creado · <nombre>» (o «Lead tomado · …»): el modal de qué sigue tras «Crear lead».
export const dialogoDeLeadCreado = (page: Page): Locator =>
  page.getByRole('dialog', { name: /^Lead (creado|tomado) · / })

// «Crear lead», el único botón del pie del alta.
export async function crearElLead(page: Page): Promise<void> {
  await dialogo(page).getByRole('button', { name: 'Crear lead' }).click()
}

// Crea el lead y cierra «Lead creado»: la persona queda donde estaba.
export async function crearYCerrar(page: Page): Promise<void> {
  await crearElLead(page)
  await cerrarLeadCreado(page)
}

export async function cerrarLeadCreado(page: Page): Promise<void> {
  const creado = dialogoDeLeadCreado(page)
  await expect(creado).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(creado).toBeHidden()
}

// El origen del lead, en chips (radios del grupo «Origen del lead»).
export const origenDelAlta = (page: Page, nombre: string): Locator =>
  dialogo(page)
    .getByRole('group', { name: 'Origen del lead' })
    .getByRole('radio', { name: nombre, exact: true })

// Elige una opción de `<Opciones>` (chips o segmentos): el radio es `sr-only` y el clic va a su etiqueta, como el de una persona
// (`check()` choca con la etiqueta, que lo tapa).
export async function elegirOpcion(radio: Locator): Promise<void> {
  await radio.locator('..').click()
  await expect(radio).toBeChecked()
}

export async function elegirOrigen(page: Page, nombre: string): Promise<void> {
  await elegirOpcion(origenDelAlta(page, nombre))
}

// El tipo de lead, en segmentos (radios del grupo «Tipo»).
export const tipoDelAlta = (page: Page, nombre: string): Locator =>
  dialogo(page)
    .getByRole('group', { name: 'Tipo', exact: true })
    .getByRole('radio', { name: nombre, exact: true })

// «Nuevo» de la barra superior: ya no tiene botón (sólo su atajo `Shift+N`) y su modal es el mismo de siempre.
export const botonNuevoDeLaBarra = (page: Page): Locator =>
  page.locator('header').getByRole('button', { name: 'Nuevo', exact: true })
export const modalDeNuevo = (page: Page): Locator =>
  page.getByRole('dialog', { name: 'Nuevo', exact: true })

// Quita el foco de lo que lo tenga (un campo no deja pasar la tecla) y pulsa `Shift+N`.
async function pulsarShiftN(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.keyboard.press('Shift+N')
}

// Abre «Nuevo» con `Shift+N`. Se insiste mientras la página no hidrató: antes, la tecla no abre nada.
export async function abrirNuevo(page: Page): Promise<void> {
  await expect(async () => {
    await pulsarShiftN(page)
    await expect(modalDeNuevo(page)).toBeVisible({ timeout: 1000 })
  }).toPass()
}

// Dos `Shift+N` seguidos: el modal queda abierto (el segundo no lo cierra ni lo abre otra vez). Se insiste mientras la página no hidrató.
export async function abrirNuevoDosVeces(page: Page): Promise<void> {
  await expect(async () => {
    await pulsarShiftN(page)
    await pulsarShiftN(page)
    await expect(modalDeNuevo(page)).toBeVisible({ timeout: 1000 })
  }).toPass()
}

// Abre «Nuevo» y elige una opción (su nombre empieza con `opcion`).
export async function elegirEnNuevo(page: Page, opcion: string): Promise<void> {
  await abrirNuevo(page)
  await modalDeNuevo(page)
    .getByRole('button', { name: new RegExp(`^${opcion}`) })
    .click()
}

// «Nuevo» › «Lead»: el mismo modal que la tecla N.
export const abrirNuevoLeadDeLaBarra = (page: Page): Promise<void> => elegirEnNuevo(page, 'Lead')

// La tecla N abre «Nuevo lead» recién cuando la página terminó de hidratar: se insiste hasta que
// abre. Con el panel ya pedido (la URL lo dice) no se vuelve a pulsar: la segunda «n» caería en el
// campo que abre activo, que toma el foco. Con `teclado`, cuenta sólo la pulsación que abrió y devuelve el
// instante en que se hizo. `campo`: el campo que abre activo que se espera (de fábrica, «Teléfono principal»).
export async function abrirConN(
  page: Page,
  teclado?: Teclado,
  { campo = 'Teléfono principal' }: { campo?: string } = {},
): Promise<{ inicio: number }> {
  let inicio = 0
  await expect(async () => {
    if (!page.url().includes('panel=nuevo-lead')) {
      teclado?.reiniciar()
      inicio = performance.now()
      await (teclado ? teclado.pulsar('n') : page.keyboard.press('n'))
    }
    await expect(dialogo(page)).toBeVisible({ timeout: 1000 })
  }).toPass()
  // El modal se abre al instante con su esqueleto mientras lee lo que necesita; las teclas siguientes son para el formulario. El campo
  // que abre activo con el foco es lo que promete `docs/UX.md` (de fábrica, «Teléfono principal»).
  await expect(dialogo(page).getByRole('textbox', { name: campo, exact: true })).toBeFocused({
    timeout: 10_000,
  })
  return { inicio }
}

// El teclado de la persona: lo que se pulsa y lo que se tipea, para medir sin un solo clic.
export class Teclado {
  pulsaciones = 0
  caracteres = 0

  constructor(private readonly page: Page) {}

  reiniciar(): void {
    this.pulsaciones = 0
    this.caracteres = 0
  }

  async pulsar(tecla: string): Promise<void> {
    this.pulsaciones += 1
    await this.page.keyboard.press(tecla)
  }

  async escribir(texto: string): Promise<void> {
    this.caracteres += texto.length
    await this.page.keyboard.type(texto)
  }

  // Tab hasta que el foco llega a `destino` (cada Tab cuenta como una tecla de control): lo que hace quien no usa el ratón. Falla si
  // pasa de `maximo` sin llegar.
  async tabularHasta(destino: Locator, maximo = 40): Promise<void> {
    for (let n = 0; n < maximo; n += 1) {
      await this.pulsar('Tab')
      const llego = await destino.evaluate((e) => e === document.activeElement).catch(() => false)
      if (llego) return
    }
    throw new Error(`Con ${String(maximo)} Tab el foco no llegó a ${destino.toString()}`)
  }

  // La estimación de una persona (KLM): 0,28 s por tecla pulsada o tipeada y 1,35 s por cada decisión.
  klm(decisiones: number): number {
    return (this.caracteres + this.pulsaciones) * 0.28 + decisiones * 1.35
  }
}

// El teléfono nacional como se escribiría pegado de distintas maneras.
export function variantesDe(nacional: string, codigoDePais: string): string[] {
  return [
    `${nacional.slice(0, 3)} ${nacional.slice(3, 6)}-${nacional.slice(6)}`,
    `(${nacional.slice(0, 3)}) ${nacional.slice(3)}`,
    `0${nacional}`,
    `+${codigoDePais} ${nacional}`,
    `00${codigoDePais}${nacional}`,
  ]
}
