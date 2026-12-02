// El modelo del acomodo del alta de vehículo de un origen (`ModeloDelAcomodo` de `@/shared/lib/acomodo/modelo`): los campos del layout del origen,
// los datos comunes de su tipo y, en uno de subasta, el bloque «Traer de la subasta» como controles fijos; el título como obligatorio; el acomodo
// de fábrica, los títulos y las notas automáticas. Las claves del acomodo son las de la base: la columna de un común (`categoria_id`), la clave
// de un campo del layout y `traer_de_la_subasta`. Nada de React.
import { agruparCampos } from '@/shared/lib/campos'
import {
  ALTO_MAXIMO_DEL_ACOMODO,
  TITULO_DE_TARJETA_NUEVA,
  idDeLaTarjetaDelGrupo,
  type AcomodoDelAlta,
  type AnchoDelCampo,
  type CampoDelAcomodo,
  type TarjetaDelAcomodo,
} from '@/shared/lib/acomodo/forma'
import type { ControlColocado, ModeloDelAcomodo } from '@/shared/lib/acomodo/modelo'
import { OBLIGATORIOS_DEL_ALTA_DE_VEHICULO } from './alta-por-origen'
import type { CampoDeVehiculo } from './campo'
import { camposComunes, type CampoComun, type ClaveComun } from './comunes'

// El control del bloque que trae la ficha de la subasta (apibara): una clave reservada (`_origen_clave_reservada()`).
export const TRAER_DE_LA_SUBASTA = 'traer_de_la_subasta'

// Un campo del layout como lo usa el acomodo: con su grupo (id y orden), como lo trae `origenes`.
export type CampoDelAlta = CampoDeVehiculo & {
  grupoId: string | null
  ordenDelGrupo: number | null
}

export type TipoDeOrigenDelAlta = 'subasta' | 'manual'

export const TARJETA_DEL_ALTA_DE_VEHICULO = {
  subasta: 'subasta',
  principales: 'principales',
  precio: 'precio',
  otros: 'otros',
} as const

export const TITULO_DE_SUBASTA = 'Traer de la subasta'
export const TITULO_DE_PRINCIPALES = 'Datos principales'
export const TITULO_DE_PRECIO = 'Precio'
export const TITULO_SIN_GRUPO = 'Otros datos'
export const NOTA_DE_SUBASTA =
  'Llena la ficha y las fotos desde el enlace, el VIN o el lote. También puedes cargarla a mano.'

// La columna de un común (`categoriaId` → `categoria_id`): su clave en el acomodo.
export const columnaDeComun = (clave: ClaveComun): string =>
  clave.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`)

// El común de una clave del acomodo, si lo es.
export const comunDeLaColumna = (
  columna: string,
  tipo: TipoDeOrigenDelAlta,
): CampoComun | undefined => camposComunes(tipo).find((c) => columnaDeComun(c.clave) === columna)

// Los controles fijos de un alta de ese tipo, en el orden del formulario de siempre.
export function controlesFijos(tipo: TipoDeOrigenDelAlta): string[] {
  const comunes = camposComunes(tipo).map((c) => columnaDeComun(c.clave))
  return tipo === 'subasta' ? [TRAER_DE_LA_SUBASTA, ...comunes] : comunes
}

// Lo ancho de un común en su tarjeta de fábrica: el título y el enlace, enteros; lo demás, a la mitad.
const anchoDelComun = (c: CampoComun): AnchoDelCampo =>
  c.clave === 'titulo' || c.clave === 'urlOrigen' ? 'entera' : 'mitad'

const MEDIA = 6
const COLUMNA_DE_LA_DERECHA = MEDIA + 1

const tarjeta = (
  id: string,
  lugar: Pick<TarjetaDelAcomodo, 'columna' | 'fila' | 'ancho' | 'alto'>,
  campos: CampoDelAcomodo[],
): TarjetaDelAcomodo => ({ id, titulo: null, nota: null, ...lugar, campos })

export const idDeLaTarjetaDeFabrica = (grupoId: string | null): string =>
  grupoId === null ? TARJETA_DEL_ALTA_DE_VEHICULO.otros : idDeLaTarjetaDelGrupo(grupoId)

// En uno de subasta, «Traer de la subasta» arriba, a lo ancho. Debajo, a la izquierda, «Datos principales» (alto hasta la última fila de la derecha,
// de 1 a 6); a la derecha, desde la columna 7, una tarjeta por fila: «Precio», cada grupo activo en el orden del catálogo y los sin grupo en «Otros
// datos». Títulos y notas, los automáticos (nulos). Se calcula del layout de hoy: un grupo nuevo aparece solo.
export function acomodoDeFabrica(
  tipo: TipoDeOrigenDelAlta,
  campos: readonly CampoDelAlta[],
): AcomodoDelAlta {
  const comunes = camposComunes(tipo)
  const delBloque = (bloque: CampoComun['bloque']) =>
    comunes
      .filter((c) => c.bloque === bloque)
      .map((c) => ({ clave: columnaDeComun(c.clave), ancho: anchoDelComun(c) }))
  const derecha = [
    { id: TARJETA_DEL_ALTA_DE_VEHICULO.precio, campos: delBloque('precio') },
    ...agruparCampos(campos).map((grupo) => ({
      id: idDeLaTarjetaDeFabrica(grupo.nombre === null ? null : (grupo.campos[0]?.grupoId ?? null)),
      campos: grupo.campos.map((c): CampoDelAcomodo => ({ clave: c.clave, ancho: 'entera' })),
    })),
  ]
  const arriba = tipo === 'subasta' ? 1 : 0
  const tarjetas = [
    ...(tipo === 'subasta'
      ? [
          tarjeta(
            TARJETA_DEL_ALTA_DE_VEHICULO.subasta,
            { columna: 1, fila: 1, ancho: 12, alto: 1 },
            [{ clave: TRAER_DE_LA_SUBASTA, ancho: 'entera' }],
          ),
        ]
      : []),
    tarjeta(
      TARJETA_DEL_ALTA_DE_VEHICULO.principales,
      {
        columna: 1,
        fila: arriba + 1,
        ancho: MEDIA,
        alto: Math.min(derecha.length, ALTO_MAXIMO_DEL_ACOMODO),
      },
      delBloque('principales'),
    ),
    ...derecha.map((t, i) =>
      tarjeta(
        t.id,
        { columna: COLUMNA_DE_LA_DERECHA, fila: arriba + i + 1, ancho: MEDIA, alto: 1 },
        t.campos,
      ),
    ),
  ]
  return { version: 1, tarjetas }
}

// El título automático de una tarjeta, por su id: el de fábrica, el nombre de su grupo o el de una tarjeta nueva.
export function tituloAutomatico(id: string, campos: readonly CampoDelAlta[]): string {
  switch (id) {
    case TARJETA_DEL_ALTA_DE_VEHICULO.subasta:
      return TITULO_DE_SUBASTA
    case TARJETA_DEL_ALTA_DE_VEHICULO.principales:
      return TITULO_DE_PRINCIPALES
    case TARJETA_DEL_ALTA_DE_VEHICULO.precio:
      return TITULO_DE_PRECIO
    case TARJETA_DEL_ALTA_DE_VEHICULO.otros:
      return TITULO_SIN_GRUPO
    default:
      if (id.startsWith('grupo-')) {
        const grupoId = id.slice('grupo-'.length)
        return campos.find((c) => c.grupoId === grupoId)?.grupo ?? TITULO_SIN_GRUPO
      }
      return TITULO_DE_TARJETA_NUEVA
  }
}

export type DatosDelModelo = {
  tipo: TipoDeOrigenDelAlta
  // Si la consulta de subastas está encendida: sin ella, el bloque dice que está apagada y no lleva nota.
  apibara: boolean
  // Los campos del layout del origen, activos o no.
  campos: readonly CampoDelAlta[]
}

export function modeloDelAlta({
  tipo,
  apibara,
  campos,
}: DatosDelModelo): ModeloDelAcomodo<CampoDelAlta> {
  const fijos = controlesFijos(tipo)
  return {
    campos,
    fijos,
    obligatorios: OBLIGATORIOS_DEL_ALTA_DE_VEHICULO,
    fabrica: acomodoDeFabrica(tipo, campos),
    tituloAutomatico: (id) => tituloAutomatico(id, campos),
    // Sólo el bloque de la subasta lleva la suya (con la consulta encendida); el título dice «(obligatorio)» en su etiqueta.
    notaAutomatica: (controles: readonly ControlColocado<CampoDelAlta>[]) =>
      apibara && controles.some((c) => c.clave === TRAER_DE_LA_SUBASTA) ? NOTA_DE_SUBASTA : null,
    nombreDelFijo: (clave) =>
      clave === TRAER_DE_LA_SUBASTA ? TITULO_DE_SUBASTA : comunDeLaColumna(clave, tipo)?.etiqueta,
  }
}
