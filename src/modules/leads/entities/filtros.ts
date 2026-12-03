// Los filtros del listado de leads, en dos secciones: «Tus marcas» (tachados, favoritos y
// etiquetas: `filtros-de-marcas.ts`) y «Datos del lead» (tipo y origen del lead, y uno por cada
// campo «filtrable» del layout), más la búsqueda por nombre o número. De acá salen el esquema que
// dibuja `FilterShell` y las condiciones que `infra/` le pasa a la base. Lo que decide qué filas hay
// es la RLS: filtrar por un privado ajeno no encuentra nada, y la pantalla lo dice.
import {
  camposFiltrables,
  condicionDeCampo,
  filtroDeCampo,
  type CondicionDeAtributo,
  type DefFiltro,
  type EsquemaDeFiltros,
  type ValoresDeFiltros,
} from '@/shared/lib/filtros'
import type { OrigenDeLead } from './alta'
import {
  MINIMO_DE_BUSQUEDA,
  MINIMO_DEL_TEXTO_DE_UN_CAMPO,
  interpretarBusqueda,
} from './busqueda-de-leads'
import { idsDeLasClaves, opcionesDeTipo, type TipoDeLeadEnCatalogo } from './catalogos'
import { columnaParaFiltrar, type CampoDeLead, type ColumnaDeAtributos } from './campo'
import type { Etiqueta } from './etiqueta'
import {
  DEF_SIN_SEGUIMIENTO,
  condicionesDeSeguimiento,
  type CondicionDeSeguimiento,
} from './filtro-sin-seguimiento'
import {
  DEF_ULTIMO_SEGUIMIENTO,
  condicionesDeUltimoSeguimiento,
  type CondicionDeUltimoSeguimiento,
} from './filtro-ultimo-seguimiento'
import {
  SECCIONES_DEL_LISTADO,
  SECCION_DATOS,
  condicionesDeMarcas,
  filtrosDeMarcas,
  type CondicionDeMarca,
} from './filtros-de-marcas'

export { MINIMO_DE_BUSQUEDA, MINIMO_DEL_TEXTO_DE_UN_CAMPO, interpretarBusqueda }
export { FILTRO_SIN_SEGUIMIENTO } from './filtro-sin-seguimiento'

export const FILTRO_TIPO = 'tipo'
export const FILTRO_ORIGEN = 'origen'
// Las claves de los campos del layout llevan este prefijo en la URL: una clave de campo no lleva
// punto, así que nunca choca con `tipo`, `origen`, `alcance`, `cursor` ni `lead`.
export const PREFIJO_DE_FILTRO = 'a.'

const BUSQUEDA = {
  clave: 'q',
  etiqueta: 'Buscar por nombre o número',
  marcador: 'Nombre o número',
  minimo: MINIMO_DE_BUSQUEDA,
}

// Quien ve «todos» filtra sólo entre sus leads cuando el campo es privado.
const AYUDA_DE_PRIVADO = 'Solo busca en tus leads: de los demás no recibes este dato.'

type Fuentes = {
  campos: readonly CampoDeLead[]
  // Todos, también los desactivados (un lead puede conservar uno apagado); sin `activo` cuenta como activo.
  origenes: readonly (OrigenDeLead & { activo?: boolean })[]
  // Los tipos de lead, también los desactivados: son las opciones del filtro de tipo (sus nombres salen de la base).
  tipos: readonly TipoDeLeadEnCatalogo[]
  // Tiene el alcance «todos»: para él un filtro privado necesita su aclaración.
  verTodos: boolean
  // Las de quien mira: las opciones del filtro de etiquetas.
  etiquetas: readonly Etiqueta[]
}

// Las opciones del filtro de origen: primero los activos, en el orden de la configuración, y después
// los desactivados marcados «(inactivo)» (hay leads que todavía los tienen, y se filtran igual).
export function opcionesDeOrigen(
  origenes: readonly (OrigenDeLead & { activo?: boolean })[],
): { valor: string; etiqueta: string }[] {
  const activos = origenes.filter((origen) => origen.activo !== false)
  const apagados = origenes.filter((origen) => origen.activo === false)
  return [
    ...activos.map((origen) => ({ valor: origen.id, etiqueta: origen.nombre })),
    ...apagados.map((origen) => ({ valor: origen.id, etiqueta: `${origen.nombre} (inactivo)` })),
  ]
}

export function esquemaDeFiltrosDeLeads(fuentes: Fuentes): EsquemaDeFiltros {
  const { campos, origenes, tipos, verTodos } = fuentes
  const fijos: EsquemaDeFiltros['filtros'][number][] = [DEF_SIN_SEGUIMIENTO, DEF_ULTIMO_SEGUIMIENTO]
  if (tipos.length > 0) {
    fijos.push({
      tipo: 'opciones',
      clave: FILTRO_TIPO,
      etiqueta: 'Tipo',
      seccion: SECCION_DATOS,
      opciones: opcionesDeTipo(tipos),
    })
  }
  if (origenes.length > 0) {
    fijos.push({
      tipo: 'opciones',
      clave: FILTRO_ORIGEN,
      etiqueta: 'Origen del lead',
      seccion: SECCION_DATOS,
      opciones: opcionesDeOrigen(origenes),
    })
  }
  const delLayout = camposFiltrables(campos).flatMap((campo): DefFiltro[] => {
    const filtro = filtroDeCampo(
      campo,
      PREFIJO_DE_FILTRO,
      campo.soloCartera && verTodos ? AYUDA_DE_PRIVADO : undefined,
    )
    if (!filtro) {
      return []
    }
    // El texto de un campo pide 3 letras (4.03, 5a-9); uno de opciones, de número o de fecha no tiene mínimo.
    return filtro.tipo === 'texto'
      ? [{ ...filtro, minimo: MINIMO_DEL_TEXTO_DE_UN_CAMPO, seccion: SECCION_DATOS }]
      : [{ ...filtro, seccion: SECCION_DATOS }]
  })
  return {
    ordenable: true,
    busqueda: BUSQUEDA,
    secciones: SECCIONES_DEL_LISTADO,
    filtros: [...filtrosDeMarcas(fuentes.etiquetas), ...fijos, ...delLayout],
  }
}

// Lo que se le pide a la base, sin decir cómo: `infra/queries/condiciones.ts` lo traduce. `no_cumple`: los que no cumplen alguna de ésas (también los que no
// tienen el dato), el resto de un listado que ordena por sus filtros (`condiciones-por-grupo.ts`).
export type CondicionDeLead =
  CondicionSimpleDeLead | { tipo: 'no_cumple'; condiciones: readonly CondicionDeFiltro[] }

// Lo que puede filtrar u ordenar: la búsqueda filtra siempre.
export type CondicionDeFiltro = Exclude<CondicionSimpleDeLead, { tipo: 'busqueda' }>

export type CondicionSimpleDeLead =
  // Contiene el texto en el nombre o, si el texto es un número, es el lead con ese número. `idsDelNumero`: los leads con
  // ese número que la persona ve, que resolvió quien arma la consulta (vacío si ninguno). `soloNumero`: se escribió «#124»,
  // que busca únicamente por número.
  | {
      tipo: 'busqueda'
      texto: string
      numero: number | null
      soloNumero: boolean
      idsDelNumero: readonly string[]
    }
  | { tipo: 'columna_en'; columna: 'tipo_lead_id' | 'origen_lead_id'; valores: string[] }
  // «Míos»: el lead está en la cartera de quien mira. `desdeLaCartera`: se lee de `leads_cartera_vista` (5a-fix-1a). Lo pide
  // sólo quien tiene `leads.ver` «propios»: su cartera es lo único que ve, así que la base la camina en el orden del listado y
  // cuesta lo que pesa. Quien ve «todos» sigue leyendo `leads_vista`: su cartera es grande y la vista por la cartera no la mejora
  // (medido con 212.000 leads: su campo privado sin resultados pasaba de 5.318 a 5.871 ms de un techo de 6.000).
  | { tipo: 'en_cartera'; desdeLaCartera: boolean }
  | (CondicionDeAtributo & { columna: ColumnaDeAtributos })
  | CondicionDeMarca
  // Sin ningún seguimiento y creado hace más de 24 h (o lo contrario): columnas de la fila, sin candidatos.
  | CondicionDeSeguimiento
  | CondicionDeUltimoSeguimiento

// Los filtros por campo del layout, cada uno sobre su columna (`columnaParaFiltrar()`). La clave de un atributo sale
// siempre del layout (nunca de la URL): un filtro de un campo que ya no es filtrable se ignora.
function condicionesDeCampos(
  campos: readonly CampoDeLead[],
  valores: ValoresDeFiltros,
  zona: string | undefined,
): CondicionSimpleDeLead[] {
  const porClave = new Map(
    camposFiltrables(campos).map((campo) => [PREFIJO_DE_FILTRO + campo.clave, campo]),
  )
  return Object.entries(valores.porClave).flatMap(([clave, valor]) => {
    const campo = porClave.get(clave)
    const condicion = campo ? condicionDeCampo(campo, valor, zona) : null
    return campo && condicion ? [{ ...condicion, columna: columnaParaFiltrar(campo) }] : []
  })
}

// Tipo y origen del lead: columnas de la fila. El filtro de tipo lleva claves en la URL (`?tipo=cliente`: no cambian nunca) y la
// base filtra por el id: se traducen con el catálogo.
function condicionesDeColumnas(
  valores: ValoresDeFiltros,
  tipos: readonly TipoDeLeadEnCatalogo[],
): CondicionSimpleDeLead[] {
  return Object.entries(valores.porClave).flatMap(([clave, valor]): CondicionSimpleDeLead[] => {
    if (valor.tipo !== 'opciones') return []
    if (clave === FILTRO_TIPO) {
      return [
        {
          tipo: 'columna_en',
          columna: 'tipo_lead_id',
          valores: idsDeLasClaves(tipos, valor.valores),
        },
      ]
    }
    if (clave === FILTRO_ORIGEN) {
      return [{ tipo: 'columna_en', columna: 'origen_lead_id', valores: valor.valores }]
    }
    return []
  })
}

// Las condiciones de lo que la persona filtró.
export function condicionesDeLeads(
  campos: readonly CampoDeLead[],
  valores: ValoresDeFiltros,
  // `idsDelNumero`: lo que resolvió la base para el número buscado (ver `leerIdsDelNumero`); sin él, ninguno.
  opciones: {
    zona?: string
    soloMios: boolean
    // Quien mira tiene `leads.ver` «propios»: «míos» se lee de su cartera (`fuenteDelListado`). Sin él, de `leads_vista`.
    desdeLaCartera?: boolean
    idsDelNumero?: readonly string[]
    // El catálogo de tipos: traduce las claves de `?tipo=` a ids.
    tipos?: readonly TipoDeLeadEnCatalogo[]
    // El instante del servidor (ISO) desde el que cuentan «Sin seguimiento» y «Último seguimiento»; sin él, el de ahora.
    ahora?: string
  },
): CondicionSimpleDeLead[] {
  const condiciones: CondicionSimpleDeLead[] = []
  const ahora = opciones.ahora ?? new Date().toISOString()
  const busqueda = interpretarBusqueda(valores.busqueda)
  if (busqueda) {
    condiciones.push({ tipo: 'busqueda', ...busqueda, idsDelNumero: opciones.idsDelNumero ?? [] })
  }
  const deCampos = condicionesDeCampos(campos, valores, opciones.zona)
  // Un filtro sobre lo recortado sólo encuentra leads de la cartera (fuera de ella la clave no llega): decirlo deja a la
  // base recorrer sólo la cartera. No cambia qué se encuentra.
  const porUnPrivado = deCampos.some((c) => 'columna' in c && c.columna === 'atributos')
  if (opciones.soloMios || porUnPrivado) {
    condiciones.push({ tipo: 'en_cartera', desdeLaCartera: opciones.desdeLaCartera === true })
  }
  return [
    ...condiciones,
    ...deCampos,
    ...condicionesDeColumnas(valores, opciones.tipos ?? []),
    ...condicionesDeSeguimiento(valores, ahora),
    ...condicionesDeUltimoSeguimiento(valores, ahora),
    ...condicionesDeMarcas(valores),
  ]
}

// Los campos privados por los que se está filtrando: con «todos» el resultado es sólo lo que está
// en la cartera de quien mira, y la pantalla tiene que decirlo.
export function privadosFiltrando(
  campos: readonly CampoDeLead[],
  valores: ValoresDeFiltros,
): string[] {
  return camposFiltrables(campos)
    .filter(
      (campo) =>
        campo.soloCartera && valores.porClave[PREFIJO_DE_FILTRO + campo.clave] !== undefined,
    )
    .map((campo) => campo.etiqueta)
}
