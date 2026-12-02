// El acomodo de fábrica de «Nuevo lead»: el que se usa sin uno guardado (nulo) o con uno que no se pudo leer. Se calcula del layout de hoy, nunca se
// congela: un grupo nuevo aparece solo. A la izquierda Contacto y Notas; a la derecha un grupo por fila, «Otros datos» y Clasificación. Nada de React.
import { agruparCampos } from '@/shared/lib/campos'
import {
  ALTO_MAXIMO_DEL_ACOMODO,
  CONTROL_DEL_ALTA,
  TARJETA_DEL_ALTA,
  TITULO_DE_TARJETA_NUEVA,
  idDeLaTarjetaDelGrupo,
  type AcomodoDelAlta,
  type CampoDelAcomodo,
  type TarjetaDelAcomodo,
} from './acomodo-del-alta'
import type { CampoDeLead } from './campo'
import { campoDeNotas } from './datos-clave-del-lead'

export const TITULO_DE_CONTACTO = 'Contacto'
export const TITULO_DE_NOTAS = 'Notas'
export const TITULO_DE_CLASIFICACION = 'Clasificación'
// Los campos activos sin grupo (y una tarjeta de un grupo que ya no está).
export const TITULO_SIN_GRUPO = 'Otros datos'
// La que se agrega en el editor (la de todas las altas, en `@/shared/lib/acomodo/forma`).
export { TITULO_DE_TARJETA_NUEVA }

// La mitad de la rejilla: la izquierda empieza en la 1 y la derecha en la 7.
const MEDIA = 6
const COLUMNA_DE_LA_DERECHA = MEDIA + 1

const entera = (clave: string): CampoDelAcomodo => ({ clave, ancho: 'entera' })

const tarjeta = (
  id: string,
  lugar: Pick<TarjetaDelAcomodo, 'columna' | 'fila' | 'alto'>,
  claves: readonly string[],
): TarjetaDelAcomodo => ({
  id,
  titulo: null,
  nota: null,
  ...lugar,
  ancho: MEDIA,
  campos: claves.map(entera),
})

// El id de la tarjeta de un grupo: la de su grupo o, sin grupo, «Otros datos».
export const idDeLaTarjetaDeFabrica = (grupoId: string | null): string =>
  grupoId === null ? TARJETA_DEL_ALTA.otros : idDeLaTarjetaDelGrupo(grupoId)

// Contacto (teléfono, nombre y extras) en la columna 1, fila 1. Notas (el campo de notas, si está activo, fuera de su grupo) debajo, alto hasta la
// última fila de la derecha (de 1 a 6). A la derecha, desde la columna 7, una tarjeta por fila: cada grupo activo en el orden del catálogo, los sin
// grupo en «Otros datos» y Clasificación (tipo y origen). Títulos y notas, los automáticos (nulos). Todo control a lo ancho de su tarjeta.
export function acomodoDeFabrica(layout: readonly CampoDeLead[]): AcomodoDelAlta {
  const notas = campoDeNotas(layout)
  const grupos = agruparCampos(layout.filter((campo) => campo.clave !== notas?.clave))
  const derecha: { id: string; claves: string[] }[] = [
    ...grupos.map((grupo) => ({
      id: idDeLaTarjetaDeFabrica(grupo.nombre === null ? null : (grupo.campos[0]?.grupoId ?? null)),
      claves: grupo.campos.map((campo) => campo.clave),
    })),
    {
      id: TARJETA_DEL_ALTA.clasificacion,
      claves: [CONTROL_DEL_ALTA.tipo, CONTROL_DEL_ALTA.origen],
    },
  ]
  const tarjetas = [
    tarjeta(TARJETA_DEL_ALTA.contacto, { columna: 1, fila: 1, alto: 1 }, [
      CONTROL_DEL_ALTA.telefono,
      CONTROL_DEL_ALTA.nombre,
      CONTROL_DEL_ALTA.extras,
    ]),
    ...(notas
      ? [
          tarjeta(
            TARJETA_DEL_ALTA.notas,
            {
              columna: 1,
              fila: 2,
              alto: Math.min(Math.max(derecha.length - 1, 1), ALTO_MAXIMO_DEL_ACOMODO),
            },
            [notas.clave],
          ),
        ]
      : []),
    ...derecha.map((t, i) =>
      tarjeta(t.id, { columna: COLUMNA_DE_LA_DERECHA, fila: i + 1, alto: 1 }, t.claves),
    ),
  ]
  return { version: 1, tarjetas }
}

// El título automático de una tarjeta, por su id: el de fábrica, el nombre de su grupo o el de una tarjeta nueva.
export function tituloAutomatico(id: string, layout: readonly CampoDeLead[]): string {
  switch (id) {
    case TARJETA_DEL_ALTA.contacto:
      return TITULO_DE_CONTACTO
    case TARJETA_DEL_ALTA.notas:
      return TITULO_DE_NOTAS
    case TARJETA_DEL_ALTA.clasificacion:
      return TITULO_DE_CLASIFICACION
    case TARJETA_DEL_ALTA.otros:
      return TITULO_SIN_GRUPO
    default:
      if (id.startsWith('grupo-')) {
        const grupoId = id.slice('grupo-'.length)
        return layout.find((campo) => campo.grupoId === grupoId)?.grupo ?? TITULO_SIN_GRUPO
      }
      return TITULO_DE_TARJETA_NUEVA
  }
}
