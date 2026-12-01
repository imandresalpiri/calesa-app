// Por qué un acomodo de «Nuevo lead» no se puede guardar: `validarElAcomodo()` de `@/shared/lib/acomodo/validar` con los obligatorios de leads,
// espejo de `_alta_acomodo_motivo()` (su test los compara en PGlite). Pura.
import { z } from 'zod'
import {
  acomodoDesde as acomodoDesdeCon,
  validarElAcomodo as validarCon,
  type ValidacionDelAcomodo,
} from '@/shared/lib/acomodo/validar'
import {
  OBLIGATORIOS_DE_LEADS,
  type AcomodoDelAlta,
  type LecturaDelAcomodo,
} from './acomodo-del-alta'

export type { ValidacionDelAcomodo }

export const validarElAcomodo = (acomodo: AcomodoDelAlta): ValidacionDelAcomodo =>
  validarCon(acomodo, OBLIGATORIOS_DE_LEADS)

// Lo guardado, leído con tolerancia: nulo es el de fábrica; lo que no tiene la forma o no pasa la validación es ilegible (el alta usa el de fábrica y
// la página ofrece «Restablecer»). Nunca tumba los ajustes ni el alta.
export const acomodoDesde = (crudo: unknown): LecturaDelAcomodo =>
  acomodoDesdeCon(crudo, OBLIGATORIOS_DE_LEADS)

// El acomodo dentro de la respuesta de `lead_alta_contexto()` (`{ …, acomodo }`), leído aparte: el contexto del alta no cambia de forma.
export const acomodoDelContexto = (crudo: unknown): LecturaDelAcomodo =>
  acomodoDesde(z.object({ acomodo: z.unknown() }).safeParse(crudo).data?.acomodo)
