// La ficha del cliente por trabajo (docs/GLOSARIO.md): lo que `lead_ficha_por_trabajo()` entrega del lead de un vehículo en logística, o de un
// proyecto de repuestos abierto, a quien lo trabaja y tiene la clave. Sólo lectura: los teléfonos llegan completos y los campos «solo la cartera»
// no llegan. Quién la lee, y hasta cuándo, lo decide la base en cada llamada. Nada de React.
import { z } from 'zod'
import { CAMPOS_DE_NUMEROS, numerosDesde, type NumerosDeLead } from '@/shared/lib/numeros-de-lead'
import { puede, type Permisos } from '@/shared/lib/permisos'
import type { TelefonoExtra } from './ficha'

// Por qué la ve (con las dos razones, la base dice logística).
export type RazonDelTrabajo = 'logistica' | 'repuestos'

export type ClientePorTrabajo = {
  estado: 'lead'
  razon: RazonDelTrabajo
  id: string
  nombre: string
  // El propio, sólo si quien mira creó el lead o tiene el permiso de verlo (lo decide la base); el global no viaja.
  numeros: NumerosDeLead
  // Sin enmascarar: es lo que este acceso da.
  telefono: string
  telefonoCc: string | null
  telefonos: TelefonoExtra[]
  tipoLeadId: string
  origenId: string | null
  // Sólo los públicos: lo «solo la cartera» ni se lee.
  atributos: Record<string, unknown>
  creadoEn: string
  // El dueño, que lo sigue teniendo.
  tieneNombre: string | null
}

// `no_disponible`: hay una razón, pero el lead está en la papelera o sin dueño.
export type FichaPorTrabajo = ClientePorTrabajo | { estado: 'no_disponible' }

const esquema = z.discriminatedUnion('estado', [
  z.object({ estado: z.literal('no_disponible') }),
  z.object({
    estado: z.literal('lead'),
    razon: z.enum(['logistica', 'repuestos']),
    id: z.guid(),
    nombre: z.string(),
    numero_propio: CAMPOS_DE_NUMEROS.numero_propio,
    numero_propio_creador: CAMPOS_DE_NUMEROS.numero_propio_creador,
    telefono: z.string(),
    telefono_cc: z.string().nullable(),
    tipo_lead_id: z.guid(),
    origen_lead_id: z.guid().nullable(),
    atributos: z.record(z.string(), z.unknown()),
    creado_en: z.string(),
    tiene_nombre: z.string().nullable(),
    telefonos: z.array(
      z.object({ id: z.guid(), telefono: z.string(), etiqueta: z.string().nullable() }),
    ),
  }),
])

/** El `jsonb` de `lead_ficha_por_trabajo()`; nulo si no tiene la forma esperada: quien llama lo trata como un error, no como «no se ve». */
export function fichaPorTrabajoDesde(crudo: unknown): FichaPorTrabajo | null {
  const leido = esquema.safeParse(crudo)
  if (!leido.success) {
    return null
  }
  const f = leido.data
  return f.estado === 'no_disponible'
    ? { estado: 'no_disponible' }
    : {
        estado: 'lead',
        razon: f.razon,
        id: f.id,
        nombre: f.nombre,
        numeros: numerosDesde(f),
        telefono: f.telefono,
        telefonoCc: f.telefono_cc,
        telefonos: f.telefonos,
        tipoLeadId: f.tipo_lead_id,
        origenId: f.origen_lead_id,
        atributos: f.atributos,
        creadoEn: f.creado_en,
        tieneNombre: f.tiene_nombre,
      }
}

// La línea de arriba de la ficha: por qué la ve quien no tiene el lead en su cartera.
const LINEAS: Record<RazonDelTrabajo, string> = {
  logistica: 'Lo ves porque trabajas su vehículo en logística',
  repuestos: 'Lo ves porque trabajas su proyecto de repuestos',
}

export const lineaDeLaRazon = (razon: RazonDelTrabajo): string => LINEAS[razon]

// Lo que ve quien no tiene `leads.ver` cuando la razón se terminó (o nunca la hubo, o el lead no existe): no dice por qué.
export const MENSAJE_DE_LEAD_YA_NO_DISPONIBLE = 'Este lead ya no está disponible'

/** ¿Vale la pena preguntarle a la base? Con cualquiera de las dos claves; la razón la comprueba ella. */
export const puedeAbrirPorTrabajo = (permisos: Permisos): boolean =>
  puede(permisos, 'logistica.cliente.ver') || puede(permisos, 'repuestos.cliente.ver')
