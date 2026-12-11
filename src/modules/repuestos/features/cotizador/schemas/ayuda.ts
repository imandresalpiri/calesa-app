import { z } from 'zod'
import {
  LARGO_DEL_TEXTO_DE_AYUDA,
  LARGO_DEL_TITULO_DE_AYUDA,
  TOPE_DE_FILAS_DE_AYUDA,
} from '../../../entities/cotizador/ayuda'
import { decimalCanonico } from '../../../entities/cotizador/configuracion'
import { validarTablaDeAyuda } from '../../../entities/cotizador/formulario-de-ayuda'

// Lo que cruza al servidor al guardar o mover una tabla de ayuda al cotizar. Los montos viajan como **texto canónico** (`'150.00'`) y la action vuelve
// a pasar la tabla por `validarTablaDeAyuda` con `decimalCanonico`; la base lo revisa otra vez (topes, rango, título repetido, versión).
const sinNulos = (texto: string) => !texto.includes('\u0000')
const decimal = z.string().max(40)

const esquemaDeFila = z.strictObject({
  texto: z
    .string()
    .max(LARGO_DEL_TEXTO_DE_AYUDA * 2)
    .refine(sinNulos),
  monto: decimal,
  hasta: decimal.nullable(),
})

export const esquemaGuardarTablaDeAyuda = z
  .strictObject({
    id: z.guid(),
    moneda: z.string().length(3),
    titulo: z
      .string()
      .min(1)
      .max(LARGO_DEL_TITULO_DE_AYUDA * 2)
      .refine(sinNulos),
    activa: z.boolean(),
    filas: z.array(esquemaDeFila).max(TOPE_DE_FILAS_DE_AYUDA),
    /** La versión que vio la persona; nula, crear. */
    actualizadoEn: z.string().min(1).nullable(),
  })
  .transform((v, ctx) => {
    const leida = validarTablaDeAyuda(
      {
        titulo: v.titulo,
        moneda: v.moneda,
        activa: v.activa,
        filas: v.filas.map((f, i) => ({ clave: `f${i}`, ...f, hasta: f.hasta ?? '' })),
      },
      decimalCanonico,
    )
    if (!leida.ok) {
      for (const [campo, mensaje] of Object.entries(leida.errores)) {
        ctx.addIssue({ code: 'custom', message: mensaje, path: [campo] })
      }
      return z.NEVER
    }
    return { ...leida.datos, id: v.id, actualizadoEn: v.actualizadoEn }
  })

export const esquemaMoverTablaDeAyuda = z.strictObject({
  id: z.guid(),
  hacia: z.enum(['arriba', 'abajo']),
  actualizadoEn: z.string().min(1),
})

export type EntradaDeTablaDeAyuda = z.input<typeof esquemaGuardarTablaDeAyuda>
export type EntradaDeMoverTablaDeAyuda = z.input<typeof esquemaMoverTablaDeAyuda>
