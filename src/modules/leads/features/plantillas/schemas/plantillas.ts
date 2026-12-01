import { z } from 'zod'
import { FORMA_DE_CLAVE_DE_CAMPO } from '@/shared/lib/campo-activo-del-alta'
import { TOPE_DE_DATOS_PRINCIPALES } from '../../../entities/datos-principales'
import { LARGO_MAXIMO_DE_ETAPA, MAXIMO_DE_ETAPAS, MINIMO_DE_ETAPAS } from '../../../entities/embudo'
import { CLAVES_DE_COLOR } from '../../../entities/etiqueta'
import { LIMITES_DEL_MAXIMO } from '../../../entities/telefonos'

// Lo que cruza el límite de las plantillas: sólo la forma. Las reglas (una inicial, una ganada y una perdida, nombres sin repetir, las
// variables del mensaje) las dice la base con el campo en el `hint`.
const version = z.string().min(1)

export const esquemaGuardarPlantillaDelEmbudo = z.object({
  actualizadoEnEsperado: version,
  // Nulas: vuelven las de fábrica. Sin id: no son etapas de ningún embudo (`z.object` descarta el local de la pantalla).
  etapas: z
    .array(
      z.object({
        nombre: z.string().trim().min(1).max(LARGO_MAXIMO_DE_ETAPA),
        color: z.enum(CLAVES_DE_COLOR),
        esInicial: z.boolean(),
        esGanada: z.boolean(),
        esPerdida: z.boolean(),
      }),
    )
    .min(MINIMO_DE_ETAPAS)
    .max(MAXIMO_DE_ETAPAS)
    .nullable(),
})

export const esquemaGuardarMensajeDelPortal = z.object({
  actualizadoEnEsperado: version,
  // Nulo: vuelve el de fábrica. El largo fino (1000 caracteres) y las variables los dice la base; esto sólo pone un techo.
  texto: z.string().max(4000).nullable(),
})

export const esquemaGuardarTelefonosExtra = z.object({
  actualizadoEnEsperado: version,
  // El rango fino lo dice la base («El máximo va de 0 a 20.»); esto pone el mismo techo.
  maximo: z.int().min(LIMITES_DEL_MAXIMO.minimo).max(LIMITES_DEL_MAXIMO.maximo),
  comoPrincipal: z.boolean(),
})

export const esquemaGuardarDatosPrincipales = z.object({
  actualizadoEnEsperado: version,
  // En su orden. Si cada una existe y está activa lo dice la base («Ese dato ya no está…»); esto pone la forma de una clave (la de
  // `leads_campos_clave_check`, que también cumplen las fijas), el tope y sin repetir.
  claves: z
    .array(z.string().regex(/^[a-z][a-z0-9_]{1,40}$/))
    .max(TOPE_DE_DATOS_PRINCIPALES)
    .refine((claves) => new Set(claves).size === claves.length, {
      error: 'Cada dato va una sola vez.',
    }),
})

export const esquemaGuardarAltaDeLead = z.object({
  actualizadoEnEsperado: version,
  // Si sigue en el alta (un fijo o un campo activo) lo dice la base («Ese campo ya no está en el alta…»); esto pone la forma de una clave.
  campoActivo: z.string().regex(FORMA_DE_CLAVE_DE_CAMPO),
})
