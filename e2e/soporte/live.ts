import { expect, type Locator, type Page } from '@playwright/test'
import { CONTRASENA } from './alta'
import { correoDePrueba, crearPersona } from './base'
import { literal, sql } from './sql'

// El ítem «Modo Live» del menú del perfil (sólo con «Puede encender el Modo Live»): un `menuitemcheckbox` sin ícono. Abre el menú si está cerrado.
export async function itemDelLive(page: Page): Promise<Locator> {
  const item = page.getByRole('menuitemcheckbox', { name: 'Modo Live', exact: true })
  if (!(await item.isVisible())) {
    await page.getByRole('button', { name: /^Menú de / }).click()
    // El menú está abierto cuando sus ítems ya se ven (el de «Ayuda» lo tiene toda persona).
    await expect(page.getByRole('menuitem', { name: 'Ayuda' })).toBeVisible()
  }
  return item
}

// Conmutar el Live desde el menú del perfil: escribe la cookie y el servidor vuelve a dibujar (`main[data-live]` lo dice).
export async function conmutarElLive(page: Page): Promise<void> {
  await (await itemDelLive(page)).click()
}

export async function encenderElLive(page: Page): Promise<void> {
  await conmutarElLive(page)
  await expect(page.locator('html')).toHaveClass(/\blive\b/)
  await expect(page.locator('main[data-live="encendido"]')).toBeVisible()
}

// La ventana de cámara (desde 1024 px) nace arriba a la derecha y, según cómo se acomode la pantalla, tapa un botón de la cabecera: se baja con las flechas
// (Mayús mueve 64 px) hasta dejar libre la cabecera de la pantalla.
export async function apartarLaVentanaDelLive(page: Page): Promise<void> {
  if ((page.viewportSize()?.width ?? 0) < 1024) return
  const ventana = page.locator('[data-ventana-de-camara]')
  await ventana.focus()
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowDown')
}

// Cerrar el menú del perfil y esperar a que salga: con su animación de salida el ítem sigue en el DOM un instante y un clic ahí lo pierde.
export async function cerrarElMenuDelPerfil(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menuitem', { name: 'Ayuda' })).toBeHidden()
}

export async function apagarElLive(page: Page): Promise<void> {
  await conmutarElLive(page)
  await expect(page.locator('html')).not.toHaveClass(/\blive\b/)
  await expect(page.locator('main[data-live="apagado"]')).toBeVisible()
}

// Una persona del equipo con un rol que ya existe, lista para ingresar (invitada y con la invitación aceptada).
export async function personaConRol(
  etiqueta: string,
  nombre: string,
  rolId: string,
): Promise<{ id: string; email: string; nombre: string }> {
  const email = correoDePrueba(etiqueta)
  await crearPersona({ email, contrasena: CONTRASENA, nombre, invitada: true })
  const id = sql(
    `update public.perfiles set invitacion_aceptada_en = now() where email = ${literal(email)} returning id`,
  )
  sql(
    `insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (${literal(id)}::uuid, ${literal(rolId)}::uuid, true)`,
  )
  return { id, email, nombre }
}

// Un rol de prueba («E2E …», lo borra `borrarRolesDePrueba()`) con sus permisos para todos los orígenes.
export function rolDePrueba(nombre: string, clave: string, permisos: readonly string[]): string {
  const id = sql(
    `insert into public.roles (nombre, clave) values (${literal(nombre)}, ${literal(clave)}) returning id`,
  )
  for (const permiso of permisos) {
    sql(
      `insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (${literal(id)}::uuid, ${literal(permiso)}, null, 'todos')`,
    )
  }
  return id
}
