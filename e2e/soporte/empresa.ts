// Lo que los e2e de Configuración › Empresa miran y restauran en la base del Supabase LOCAL. La
// empresa es una fila única y los tipos de cambio vienen sembrados: lo que un e2e les cambia se
// deja como en la semilla (`supabase/seed.sql` y `supabase/semillas/`).
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { expect, type Locator, type Page } from '@playwright/test'
import { admin, entorno } from './base'

type AjustesEnLaBase = {
  nombre: string
  zona_horaria: string
  telefono_cc: string | null
  logo_ruta: string | null
  logo_oscuro_ruta: string | null
  iconos: Record<string, string> | null
}

// Los ajustes de la empresa como quedaron en la base.
export async function ajustesGuardados(): Promise<AjustesEnLaBase> {
  const { data, error } = await admin()
    .from('ajustes_empresa')
    .select('nombre, zona_horaria, telefono_cc, logo_ruta, logo_oscuro_ruta, iconos')
    .eq('id', 1)
    .single<AjustesEnLaBase>()
  if (error) {
    throw new Error(`No se pudo leer los ajustes: ${error.message}`)
  }
  return data
}

type CambioEnLaBase = { valor_anterior: number | null; valor_nuevo: number }

// El último cambio de valor de un tipo de cambio, leído del historial que escribe el trigger.
export async function ultimoCambioDe(clave: string): Promise<CambioEnLaBase | null> {
  const { data, error } = await admin()
    .from('tipos_cambio_historial')
    .select('valor_anterior, valor_nuevo, tipos_cambio!inner(clave)')
    .eq('tipos_cambio.clave', clave)
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle<CambioEnLaBase>()
  if (error) {
    throw new Error(`No se pudo leer el historial de ${clave}: ${error.message}`)
  }
  return data
}

// Si apibara quedó con su secreto guardado y activa.
export async function estadoDeApibara(): Promise<{ activa: boolean; conSecreto: boolean }> {
  const { data, error } = await admin()
    .from('integraciones')
    .select('activa, secreto_guardado_en')
    .eq('clave', 'apibara')
    .single<{ activa: boolean; secreto_guardado_en: string | null }>()
  if (error) {
    throw new Error(`No se pudo leer la integración: ${error.message}`)
  }
  return { activa: data.activa, conSecreto: data.secreto_guardado_en !== null }
}

function exigir(error: { message: string } | null, que: string): void {
  if (error) {
    throw new Error(`No se pudo restaurar ${que}: ${error.message}`)
  }
}

type Fila = Record<string, unknown>

// Cómo estaba la empresa antes de que un e2e la tocara: sus ajustes, los tipos de cambio, dónde
// terminaba el historial y la integración de apibara (sin su clave: no se lee nunca). Con ella, al
// terminar se deja todo como estaba, para el spec que sigue en la misma corrida.
export type InstantaneaDeEmpresa = {
  ajustes: Fila
  tiposDeCambio: Fila[]
  ultimoHistorial: number
  // Las variantes del logo (`logos_empresa`).
  logos: Fila[]
  apibara: { activa: boolean; config: unknown; secretoGuardadoEn: string | null }
}

export async function tomarInstantaneaDeEmpresa(): Promise<InstantaneaDeEmpresa> {
  const cliente = admin()
  const ajustes = await cliente.from('ajustes_empresa').select('*').eq('id', 1).single<Fila>()
  exigir(ajustes.error, 'los ajustes')
  const tipos = await cliente.from('tipos_cambio').select('*').returns<Fila[]>()
  exigir(tipos.error, 'los tipos de cambio')
  const historial = await cliente
    .from('tipos_cambio_historial')
    .select('id')
    .order('id', { ascending: false })
    .limit(1)
  exigir(historial.error, 'el historial')
  const integracion = await cliente
    .from('integraciones')
    .select('activa, config, secreto_guardado_en')
    .eq('clave', 'apibara')
    .single<{ activa: boolean; config: unknown; secreto_guardado_en: string | null }>()
  exigir(integracion.error, 'la integración')
  const logos = await cliente.from('logos_empresa').select('*').returns<Fila[]>()
  exigir(logos.error, 'las variantes del logo')
  return {
    ajustes: ajustes.data as Fila,
    logos: logos.data ?? [],
    tiposDeCambio: tipos.data ?? [],
    ultimoHistorial: Number((historial.data?.[0] as { id?: number } | undefined)?.id ?? 0),
    apibara: {
      activa: integracion.data?.activa ?? false,
      config: integracion.data?.config ?? {},
      secretoGuardadoEn: integracion.data?.secreto_guardado_en ?? null,
    },
  }
}

// Lo que un e2e subió al bucket `marca` ya no lo referencia nadie, salvo lo que la empresa real usa (ajustes, íconos y variantes que acaban de volver).
async function descartarLoSubidoALaMarca(
  instantanea: InstantaneaDeEmpresa | undefined,
): Promise<void> {
  const cliente = admin()
  const enUso = new Set(
    [
      instantanea?.ajustes['logo_ruta'],
      instantanea?.ajustes['logo_oscuro_ruta'],
      ...(instantanea?.logos ?? []).map((fila) => fila['ruta']),
      ...Object.values(instantanea?.ajustes['iconos'] ?? {}),
    ].filter((ruta): ruta is string => typeof ruta === 'string'),
  )
  for (const carpeta of ['logos', 'iconos']) {
    const { data: objetos, error } = await cliente.storage.from('marca').list(carpeta)
    exigir(error, `la carpeta ${carpeta}`)
    const rutas = (objetos ?? [])
      .map((objeto) => `${carpeta}/${objeto.name}`)
      .filter((ruta) => !enUso.has(ruta))
    if (rutas.length > 0) {
      exigir((await cliente.storage.from('marca').remove(rutas)).error, `los objetos de ${carpeta}`)
    }
  }
}

// Las variantes del logo como estaban (ninguna, como en el seed, sin instantánea).
async function dejarLasVariantesDelLogo(filas: Fila[]): Promise<void> {
  const cliente = admin()
  exigir(
    (await cliente.from('logos_empresa').delete().not('id', 'is', null)).error,
    'las variantes del logo',
  )
  if (filas.length > 0) {
    exigir((await cliente.from('logos_empresa').insert(filas)).error, 'las variantes del logo')
  }
}

// Deja la empresa como en `supabase/seed.sql` (para que el e2e arranque igual en cualquier base), o,
// con una instantánea, como estaba antes. Lo que un e2e subió al bucket `marca` se descarta.
export async function restaurarEmpresa(instantanea?: InstantaneaDeEmpresa): Promise<void> {
  const cliente = admin()
  const ajustes = await cliente
    .from('ajustes_empresa')
    .update(
      instantanea
        ? (({ id: _id, ...resto }) => resto)(instantanea.ajustes as Fila & { id: unknown })
        : {
            nombre: 'Mi importadora',
            razon_social: null,
            color_acento: null,
            logo_ruta: null,
            logo_oscuro_ruta: null,
            iconos: null,
            locale: 'es-BO',
            zona_horaria: 'America/La_Paz',
            registro_abierto: false,
            papelera_dias: 30,
            actividad_dias: 14,
            limpieza_automatica: true,
            limpieza_dias_gracia: 7,
            leyenda_tipos_cambio: null,
            compartir_vista: 'imagen',
            menu_logo: null,
            menu_mostrar: 'logo_y_nombre',
          },
    )
    .eq('id', 1)
  exigir(ajustes.error, 'los ajustes')
  if (instantanea) {
    await restaurarTiposDeCambio(instantanea)
  } else {
    await dejarTiposDeCambioComoElSeed()
  }
  const integracion = instantanea
    ? {
        activa: instantanea.apibara.activa,
        config: instantanea.apibara.config,
        secreto_guardado_en: instantanea.apibara.secretoGuardadoEn,
      }
    : {
        activa: false,
        secreto_guardado_en: null,
        config: {
          plataformas: ['copart', 'iaai'],
          endpoint: 'https://apibara.tech/api/v1/vehicle-auction',
        },
      }
  const apibara = await cliente.from('integraciones').update(integracion).eq('clave', 'apibara')
  exigir(apibara.error, 'la integración')
  // Lo que un e2e subió al bucket `marca` ya no lo referencia nadie... salvo lo que la empresa
  // real usa: lo que referencian los ajustes que acaban de volver se queda.
  await dejarLasVariantesDelLogo(instantanea?.logos ?? [])
  await descartarLoSubidoALaMarca(instantanea)
}

// Los de la semilla del cotizador (`supabase/semillas/cotizador-comun.sql`, que sale de la demo con `pnpm semilla:cotizador`), leídos del archivo:
// si la demo cambia un valor o el por defecto, la semilla regenerada lo trae y esto también. Va al final el por defecto: entre dos monedas
// sólo cabe uno.
type TipoDeCambioSembrado = {
  clave: string
  nombre: string
  moneda_de: string
  moneda_a: string
  valor: number
  es_default: boolean
  activo: boolean
  orden: number
  en_la_barra: boolean
}
function tiposDeCambioDelSeed(): TipoDeCambioSembrado[] {
  const archivo = readFileSync('supabase/semillas/cotizador-comun.sql', 'utf8')
  const bloque = /v_tipos_cambio := \$j\$([\s\S]*?)\$j\$;/.exec(archivo)?.[1]
  if (bloque === undefined) throw new Error('cotizador-comun.sql: no hay «v_tipos_cambio»')
  return (JSON.parse(bloque) as (TipoDeCambioSembrado & { id: string })[])
    .map(({ id: _id, ...t }) => t)
    .sort((a, b) => Number(a.es_default) - Number(b.es_default))
}

async function dejarTiposDeCambioComoElSeed(): Promise<void> {
  const cliente = admin()
  const sembrados = tiposDeCambioDelSeed()
  const sobrantes = await cliente
    .from('tipos_cambio')
    .delete()
    .not('clave', 'in', `(${sembrados.map((t) => t.clave).join(',')})`)
  exigir(sobrantes.error, 'los tipos de cambio')
  for (const t of sembrados) {
    const fila = await cliente.from('tipos_cambio').upsert(t, { onConflict: 'clave' })
    exigir(fila.error, `el tipo de cambio ${t.clave}`)
  }
  const historial = await cliente
    .from('tipos_cambio_historial')
    .delete()
    .not('valor_anterior', 'is', null)
  exigir(historial.error, 'el historial')
}

async function restaurarTiposDeCambio(instantanea: InstantaneaDeEmpresa): Promise<void> {
  const cliente = admin()
  const claves = instantanea.tiposDeCambio.map((fila) => String(fila['clave']))
  const sobrantes = await cliente
    .from('tipos_cambio')
    .delete()
    .not('clave', 'in', `(${claves.join(',')})`)
  exigir(sobrantes.error, 'los tipos de cambio')
  // Entre dos monedas sólo cabe uno por defecto: primero se desmarcan, después se vuelve a marcar.
  const sinDefecto: Fila[] = instantanea.tiposDeCambio.map((una) => ({ ...una, es_default: false }))
  for (const fila of [...sinDefecto, ...instantanea.tiposDeCambio]) {
    const { error } = await cliente.from('tipos_cambio').upsert(fila, { onConflict: 'clave' })
    exigir(error, `el tipo de cambio ${String(fila['clave'])}`)
  }
  // Lo que escribió el e2e en el historial; lo que ya había se queda.
  const historial = await cliente
    .from('tipos_cambio_historial')
    .delete()
    .gt('id', instantanea.ultimoHistorial)
  exigir(historial.error, 'el historial')
}

// Lo que responde la base cuando alguien que NO es el cliente de servicio pide el secreto de una
// integración: una persona con sesión (aunque sea la dueña) o nadie. Tiene que ser un rechazo. Es
// la prueba contra el Vault y los privilegios reales del Supabase local, no contra un doble.
export async function pedirSecreto(persona?: {
  email: string
  contrasena: string
}): Promise<{ codigo: string | null; dato: unknown }> {
  const cliente = createClient(
    entorno('NEXT_PUBLIC_SUPABASE_URL'),
    entorno('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  if (persona) {
    const { error } = await cliente.auth.signInWithPassword({
      email: persona.email,
      password: persona.contrasena,
    })
    if (error) {
      throw new Error(`No se pudo ingresar como ${persona.email}: ${error.message}`)
    }
  }
  const { data, error } = await cliente.rpc('integracion_secreto', { p_clave: 'apibara' })
  return { codigo: error?.code ?? null, dato: data as unknown }
}

// Abre el modal de una tarjeta de ajustes con su «Editar» y devuelve el diálogo (`?panel=<tarjeta>`).
export async function editarTarjeta(page: Page, titulo: string): Promise<Locator> {
  const tarjeta = page.getByRole('region', { name: titulo, exact: true })
  await tarjeta.getByRole('button', { name: `Editar ${titulo}`, exact: true }).click()
  const dialogo = page.getByRole('dialog', { name: titulo, exact: true })
  await expect(dialogo).toBeVisible()
  return dialogo
}

// Una tarjeta sin permiso para editar: no tiene botón que la abra y su «⋯» ofrece la acción apagada (`etiqueta`, p. ej. «Editar…»).
export async function esperarEdicionApagada(
  page: Page,
  titulo: string,
  etiqueta: string | RegExp = /^Editar/,
): Promise<void> {
  const tarjeta = page.getByRole('region', { name: titulo, exact: true })
  await expect(
    tarjeta.getByRole('button', { name: /^(Editar|Configurar|Cambiar|Gestionar)/ }),
  ).toHaveCount(0)
  await tarjeta.getByRole('button', { name: `Más acciones de ${titulo}`, exact: true }).click()
  // El menú de ESTA tarjeta: mientras el anterior se cierra, el de otra puede estar abriéndose.
  const menu = page.getByRole('menu', { name: `Más acciones de ${titulo}`, exact: true })
  await expect(menu.getByRole('menuitem', { name: etiqueta })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
}
