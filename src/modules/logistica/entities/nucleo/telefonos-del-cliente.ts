import { z } from 'zod'
import { fallo, MENSAJE_INESPERADO, ok, type Resultado } from '@/shared/lib/errores'

// Los teléfonos del cliente (docs/GLOSARIO.md › «Teléfonos del cliente»): el nombre y los teléfonos sin enmascarar del lead vinculado a un
// vehículo en logística, para quien tiene `logistica.cliente_telefonos.ver` o `logistica.cliente.ver` en su origen. Los lee sólo `logistica_cliente_telefonos()`;
// `null` dice «nada que mostrar» (sin la clave, fuera de logística o no visible: la base no distingue).
const esquemaDelTelefono = z.object({
  // Dígitos con el código de país, como los guarda la base (`leads_telefono_principal_check`, `leads_telefonos_formato`).
  numero: z.string().regex(/^[0-9]{7,15}$/),
  etiqueta: z.string().nullable(),
  principal: z.boolean(),
})

export const esquemaDeTelefonosDelCliente = z
  .discriminatedUnion('estado', [
    z.object({ estado: z.literal('sin_cliente') }),
    z.object({ estado: z.literal('no_disponible') }),
    z.object({
      estado: z.literal('cliente'),
      nombre: z.string(),
      telefonos: z.array(esquemaDelTelefono).min(1),
      // A qué ficha ir: llega sólo con `logistica.cliente.ver` en el origen del vehículo.
      lead_id: z.guid().optional(),
    }),
  ])
  .nullable()

export type TelefonoDelCliente = z.infer<typeof esquemaDelTelefono>
export type TelefonosDelCliente = NonNullable<z.infer<typeof esquemaDeTelefonosDelCliente>>

/** La respuesta de `logistica_cliente_telefonos()`, validada. Una forma que no se reconoce es un fallo inesperado, nunca un «sin cliente». */
export function telefonosDelClienteDesde(data: unknown): Resultado<TelefonosDelCliente | null> {
  const leido = esquemaDeTelefonosDelCliente.safeParse(data)
  return leido.success ? ok(leido.data) : fallo('inesperado', MENSAJE_INESPERADO)
}

/** Escribirle por WhatsApp: el número ya trae su código de país. */
export const enlaceDeWhatsApp = (numero: string) => `https://wa.me/${numero}`

/** El número en formato internacional (`+59171234567`): lo que se copia, que se pega igual en el marcador y en WhatsApp. */
export const numeroInternacional = (numero: string) => `+${numero}`

/** Llamarlo: el número en formato internacional. */
export const enlaceDeLlamada = (numero: string) => `tel:${numeroInternacional(numero)}`
