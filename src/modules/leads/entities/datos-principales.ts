// Los datos principales de la ficha (`ajustes_leads.datos_principales`): hasta cuatro datos, en orden, que el bloque «Datos» muestra debajo
// de las notas. Los elige la empresa en Configuración › Leads entre los fijos (tipo, origen, país y teléfono principal) y los campos activos
// del layout. Una clave que ya no es elegible (un campo borrado o apagado) se salta al leer: el resto sigue en su orden y el hueco no se
// rellena. Las notas no se eligen: van siempre primero. El tipo y el origen se pueden elegir, pero «Datos» no los repite: van en la
// cabecera de la ficha. Lo comparten la ficha y Configuración. Nada de React.
import type { CampoDeLead } from './campo'
import { campoDeNotas, campoDelPais, datoDelCampo, type DatoDelCampo } from './datos-clave-del-lead'

export const TOPE_DE_DATOS_PRINCIPALES = 4

// Lo que dice el «Agregar» apagado al llegar al tope (visible, con `aria-describedby`).
export const MOTIVO_DEL_TOPE = `Hasta ${String(TOPE_DE_DATOS_PRINCIPALES)}: quita uno para sumar otro.`

// Los que no son un campo del layout. Espejo de `datos_principales_guardar()` (`v_fijas`): una clave nueva va en los dos.
export const DATOS_FIJOS = [
  { clave: 'tipo', etiqueta: 'Tipo' },
  { clave: 'origen', etiqueta: 'Origen del lead' },
  { clave: 'pais', etiqueta: 'País' },
  { clave: 'telefono', etiqueta: 'Teléfono principal' },
] as const

export type ClaveFija = (typeof DATOS_FIJOS)[number]['clave']

// Los fijos que la cabecera de la ficha ya dice: «Datos» no los dibuja, aunque estén elegidos (y su lugar no se rellena).
type ClaveDeLaCabecera = 'tipo' | 'origen'
export type ClaveFijaDeDatos = Exclude<ClaveFija, ClaveDeLaCabecera>

const vaEnLaCabecera = (clave: ClaveFija): clave is ClaveDeLaCabecera =>
  clave === 'tipo' || clave === 'origen'

// Lo que dice Configuración al elegirlos.
export const NOTA_DE_LA_CABECERA = 'El tipo y el origen van en la cabecera de la ficha.'

// Lo único que viaja al navegador en Configuración: la clave y cómo se llama.
export type OpcionDePrincipal = { clave: string; etiqueta: string }

type CampoElegible = Pick<CampoDeLead, 'clave' | 'etiqueta' | 'activo' | 'tipo' | 'soloCartera'>

const CLAVES_FIJAS: ReadonlySet<string> = new Set(DATOS_FIJOS.map((dato) => dato.clave))

function esFija(clave: string): clave is ClaveFija {
  return CLAVES_FIJAS.has(clave)
}

// Lo que se puede elegir: los fijos y los campos activos en el orden del layout. Sin las notas (van siempre primero) ni el campo «País»
// (el fijo `pais` ya lo muestra: el campo, o si no el país del teléfono), ni un campo cuya clave choque con un fijo.
export function opcionesDePrincipales(campos: readonly CampoElegible[]): OpcionDePrincipal[] {
  const notas = campoDeNotas(campos)
  const pais = campoDelPais(campos)
  return [
    ...DATOS_FIJOS.map((dato) => ({ clave: dato.clave, etiqueta: dato.etiqueta })),
    ...campos
      .filter((campo) => campo.activo && campo !== notas && campo !== pais && !esFija(campo.clave))
      .map((campo) => ({ clave: campo.clave, etiqueta: campo.etiqueta })),
  ]
}

// Las guardadas que siguen siendo elegibles, en su orden, sin repetir y hasta el tope. Lo que ya no está se salta: nunca se rellena con otro.
export function principalesVigentes(
  claves: readonly string[],
  opciones: readonly OpcionDePrincipal[],
): string[] {
  const elegibles = new Set(opciones.map((opcion) => opcion.clave))
  const vigentes: string[] = []
  for (const clave of claves) {
    if (vigentes.length === TOPE_DE_DATOS_PRINCIPALES) {
      break
    }
    if (elegibles.has(clave) && !vigentes.includes(clave)) {
      vigentes.push(clave)
    }
  }
  return vigentes
}

// Un dato principal tal como lo dibuja «Datos»: uno fijo (lo dibuja su componente: el país o el teléfono con sus
// reglas) o un campo con lo que quien mira puede saber de él (valor, privado fuera de la cartera o vacío).
export type DatoPrincipal<C extends CampoElegible = CampoDeLead> =
  | { tipo: 'fijo'; clave: ClaveFijaDeDatos; etiqueta: string }
  | { tipo: 'campo'; clave: string; dato: Exclude<DatoDelCampo<C>, { tipo: 'sin_campo' }> }

export function datosPrincipalesDeLaFicha<C extends CampoElegible>({
  claves,
  campos,
  atributos,
  enCartera,
}: {
  claves: readonly string[]
  // Los del layout (los apagados no cuentan).
  campos: readonly C[]
  atributos: Readonly<Record<string, unknown>>
  enCartera: boolean
}): DatoPrincipal<C>[] {
  const datos: DatoPrincipal<C>[] = []
  for (const clave of principalesVigentes(claves, opcionesDePrincipales(campos))) {
    const fijo = DATOS_FIJOS.find((uno) => uno.clave === clave)
    if (fijo) {
      if (!vaEnLaCabecera(fijo.clave)) {
        datos.push({ tipo: 'fijo', clave: fijo.clave, etiqueta: fijo.etiqueta })
      }
      continue
    }
    const dato = datoDelCampo(
      campos.find((campo) => campo.activo && campo.clave === clave) ?? null,
      atributos,
      enCartera,
    )
    if (dato.tipo !== 'sin_campo') {
      datos.push({ tipo: 'campo', clave, dato })
    }
  }
  return datos
}

// --- Elegir en Configuración ---------------------------------------------------------------------------

// Al final, si hay lugar y no estaba.
export function sumarPrincipal(elegidos: readonly string[], clave: string): readonly string[] {
  if (elegidos.length >= TOPE_DE_DATOS_PRINCIPALES || elegidos.includes(clave)) {
    return elegidos
  }
  return [...elegidos, clave]
}

export function quitarPrincipal(elegidos: readonly string[], clave: string): readonly string[] {
  return elegidos.includes(clave) ? elegidos.filter((una) => una !== clave) : elegidos
}

// Un lugar arriba (-1) o abajo (1); en un extremo, nada.
export function moverPrincipal(
  elegidos: readonly string[],
  clave: string,
  direccion: -1 | 1,
): readonly string[] {
  const desde = elegidos.indexOf(clave)
  const hasta = desde + direccion
  if (desde === -1 || hasta < 0 || hasta >= elegidos.length) {
    return elegidos
  }
  const movidos = [...elegidos]
  const otra = movidos[hasta]
  if (otra === undefined) {
    return elegidos
  }
  movidos[hasta] = clave
  movidos[desde] = otra
  return movidos
}

export function mismosPrincipales(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((clave, i) => clave === b[i])
}
