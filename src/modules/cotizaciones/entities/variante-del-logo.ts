// La variante del logo de una celda de la tarjeta (glosario «Variante del logo»): `oscuro` o el id en minúsculas de una fila de `logos_empresa`; sin ella, el
// Principal. La misma forma que la ventana de cámara (`_preferencia_live_ventana_valida()`) y que `_plantilla_cuadricula_forma()`. Vive en el núcleo porque la
// nombran dos áreas: `plantilla` (la forma y el aviso del editor) y `tarjeta` (lo que se dibuja).

export const VARIANTE_OSCURA = 'oscuro'

// El id de una variante: ASCII, clases enumeradas, sin grupos ni `u`, el espejo exacto de la regex de la base.
export const ES_ID_DE_VARIANTE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export function esVarianteDelLogo(v: unknown): v is string {
  return typeof v === 'string' && (v === VARIANTE_OSCURA || ES_ID_DE_VARIANTE.test(v))
}

// Una variante que la tarjeta puede dibujar: su id (`oscuro` o el de `logos_empresa`) y la URL pública de su archivo. Sólo las que tienen archivo y nunca la
// Principal, que va en `ContextoDeLaCotizacion.logo`.
export type VarianteDelLogoDeLaTarjeta = { readonly id: string; readonly url: string }

// Lo que la celda dibuja: el nombre accesible (el de la empresa) y la URL.
export type LogoDeLaCeldaResuelto = { readonly nombre: string; readonly url: string }

export const LOGO_ELEGIDO_YA_NO_ESTA = 'El logo elegido ya no existe: va el principal.'

// Lo que hace falta del contexto de la cotización para resolver el logo de una celda (`ContextoDeLaCotizacion`, sin importarlo: lo nombra él).
type ContextoDelLogo = {
  readonly empresa: string | null
  readonly logo: { readonly nombre: string; readonly url: string } | null
  // Nulas: no se leyeron (se dibuja el Principal y no se avisa).
  readonly variantesDelLogo: readonly VarianteDelLogoDeLaTarjeta[] | null
}

// El logo de una celda: sin variante, o sin la lista, el Principal; la variante, si está; si ya no está, el Principal y `yaNoEsta`. Nulo: no hay nada que dibujar.
export function logoDeLaCelda(
  contexto: ContextoDelLogo,
  variante: string | undefined,
): { logo: LogoDeLaCeldaResuelto | null; yaNoEsta: boolean } {
  const principal = contexto.logo
  if (variante === undefined || contexto.variantesDelLogo === null)
    return { logo: principal, yaNoEsta: false }
  const elegida = contexto.variantesDelLogo.find((v) => v.id === variante)
  if (elegida === undefined) return { logo: principal, yaNoEsta: true }
  return {
    logo: { nombre: principal?.nombre ?? contexto.empresa ?? 'Logo', url: elegida.url },
    yaNoEsta: false,
  }
}

type CeldasDelLogo = {
  readonly celdas: readonly {
    readonly id: string
    readonly contenido: { readonly tipo: string; readonly variante?: string }
  }[]
}

// Las URL que dibujan las celdas de logo de una plantilla con este contexto, cada una una vez (el aviso del logo que no se dibujó mira sólo éstas).
export function urlsDelLogoEnLasCeldas(
  contexto: ContextoDelLogo,
  plantilla: CeldasDelLogo,
): string[] {
  const urls = new Set<string>()
  for (const c of plantilla.celdas) {
    if (c.contenido.tipo !== 'logo') continue
    const url = logoDeLaCelda(contexto, c.contenido.variante).logo?.url
    if (url !== undefined && url !== '') urls.add(url)
  }
  return [...urls]
}

// Los ids de las celdas de logo cuya variante ya no está (el aviso del editor), en el orden de la plantilla. Sin la lista, ninguna.
export function celdasConElLogoQueYaNoEsta(
  plantilla: CeldasDelLogo,
  variantes: readonly VarianteDelLogoDeLaTarjeta[] | null,
): string[] {
  if (variantes === null) return []
  const ids = new Set(variantes.map((v) => v.id))
  return plantilla.celdas
    .filter((c) => c.contenido.tipo === 'logo' && c.contenido.variante !== undefined)
    .filter((c) => !ids.has(c.contenido.variante ?? ''))
    .map((c) => c.id)
}
