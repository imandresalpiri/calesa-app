// El campo que abre activo en «Nuevo lead» (docs/GLOSARIO.md): qué control recibe el foco al abrir el alta y al dejarla vacía tras
// guardar. Es una clave del formulario: el teléfono principal, el nombre o la clave de un campo del layout. Tipo, origen y teléfonos
// extra no se ofrecen: ya tienen un valor, no son algo que se empieza a tipear. Nada de React.
import { CAMPO_ACTIVO_DE_FABRICA } from '@/shared/lib/campo-activo-del-alta'
import { CLAVE_DEL_ALTA, claveDeAtributoDeAlta } from './alta'
import type { CampoActivoDelPerfil } from './campo-activo-del-perfil'
import type { CampoDeLead } from './campo'
import { camposEnOrdenDeTarjetas } from './aplicar-el-acomodo'

// Los dos fijos, en su orden en «Contacto». Espejo de `v_fijos` en `alta_de_lead_guardar()`.
export const CAMPOS_FIJOS_DEL_ALTA = [
  { valor: CLAVE_DEL_ALTA.telefono, etiqueta: 'Teléfono principal' },
  { valor: CLAVE_DEL_ALTA.nombre, etiqueta: 'Nombre' },
] as const

export type OpcionDelCampoActivo = { valor: string; etiqueta: string }

type Layout = readonly CampoDeLead[]

// Lo que se puede elegir: los dos fijos y los campos activos, en el orden en que se ven las tarjetas.
export function opcionesDelCampoActivo(layout: Layout): OpcionDelCampoActivo[] {
  return [
    ...CAMPOS_FIJOS_DEL_ALTA,
    ...camposEnOrdenDeTarjetas(layout).map((campo) => ({
      valor: campo.clave,
      etiqueta: campo.etiqueta,
    })),
  ]
}

// Sigue en el alta: un fijo o un campo activo del layout de ahora.
export function estaEnElAlta(clave: string | null, layout: Layout): clave is string {
  return (
    clave !== null &&
    (CAMPOS_FIJOS_DEL_ALTA.some((fijo) => fijo.valor === clave) ||
      layout.some((campo) => campo.activo && campo.clave === clave))
  )
}

// La etiqueta de una clave tal como se ve en el alta; una que ya no está, nula.
export function etiquetaDelCampoActivo(clave: string, layout: Layout): string | null {
  return opcionesDelCampoActivo(layout).find((opcion) => opcion.valor === clave)?.etiqueta ?? null
}

// Lo de la persona → lo de la empresa → el teléfono principal, saltando lo que ya no está en el alta (un campo borrado o apagado).
export function campoQueAbreActivo(entrada: {
  propio: string | null
  deLaEmpresa: string | null
  layout: Layout
}): string {
  if (estaEnElAlta(entrada.propio, entrada.layout)) {
    return entrada.propio
  }
  if (estaEnElAlta(entrada.deLaEmpresa, entrada.layout)) {
    return entrada.deLaEmpresa
  }
  return CAMPO_ACTIVO_DE_FABRICA
}

// Lo que dice el perfil (/perfil › Preferencias): lo propio con su etiqueta y lo de la empresa, para «Lo de la empresa (X)». Una clave que ya
// no está en el alta se dice como lo que pasa al abrir.
export function campoActivoDelPerfil(entrada: {
  propio: string | null
  deLaEmpresa: string | null
  layout: Layout
}): CampoActivoDelPerfil {
  const opciones = opcionesDelCampoActivo(entrada.layout)
  const nombrar = (clave: string | null) =>
    opciones.find((opcion) => opcion.valor === clave) ?? null
  return {
    elegido: nombrar(entrada.propio),
    deLaEmpresa: nombrar(entrada.deLaEmpresa) ?? CAMPOS_FIJOS_DEL_ALTA[0],
  }
}

// El id del control en el DOM, el mismo que pone el formulario: `lead-<clave>` para los fijos y el nombre del campo del layout
// (`atributos.<clave>`) para los demás. Un control sin ese id (una lista de casillas) se encuentra por su `name`.
export function idDelControl(clave: string): string {
  return CAMPOS_FIJOS_DEL_ALTA.some((fijo) => fijo.valor === clave)
    ? `lead-${clave}`
    : claveDeAtributoDeAlta(clave)
}
