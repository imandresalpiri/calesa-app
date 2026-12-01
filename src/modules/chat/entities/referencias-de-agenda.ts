// Lo que se lee de un recordatorio, un evento, una tarea o un proyecto de repuestos mencionado en el chat, con la sesión de quien mira. La RLS de esas
// cuatro tablas esconde lo eliminado: lo que no llega puede no verse o estar eliminado, y eso lo dice aparte `chat_menciones_eliminadas`. Nunca el
// teléfono ni las notas del proyecto. Puro, sin I/O.
import { z } from 'zod'
import { claveDeReferencia } from './menciones'

export const CLASES_CON_BORRADO_OCULTO = [
  'recordatorio',
  'evento',
  'tarea',
  'proyecto_repuestos',
] as const
export type ClaseConBorradoOculto = (typeof CLASES_CON_BORRADO_OCULTO)[number]

export function esClaseConBorradoOculto(clase: string): clase is ClaseConBorradoOculto {
  return (CLASES_CON_BORRADO_OCULTO as readonly string[]).includes(clase)
}

export type DatosDeAgenda =
  | { clase: 'recordatorio'; titulo: string; recordarEn: string; completado: boolean }
  | { clase: 'evento'; titulo: string; iniciaEn: string; estado: string }
  | { clase: 'tarea'; titulo: string; venceEn: string | null; estado: string }
  | {
      clase: 'proyecto_repuestos'
      numero: number
      // El título del vehículo vinculado si quien mira lo ve; si no, la etiqueta escrita en el proyecto.
      vehiculo: string | null
      cliente: string | null
    }

export function esDatoDeAgenda(datos: { clase: string }): datos is DatosDeAgenda {
  return esClaseConBorradoOculto(datos.clase)
}

// Lo que dice el chip: «#Llamar a Zoila», «#12 Toyota Hilux» (el número y el vehículo o, sin vehículo, el cliente).
export function etiquetaDeAgenda(datos: DatosDeAgenda): string {
  return datos.clase === 'proyecto_repuestos'
    ? `#${String(datos.numero)} ${datos.vehiculo ?? datos.cliente ?? ''}`.trim()
    : `#${datos.titulo}`
}

// El nombre accesible del chip: qué abre tocarlo.
export function nombreAccesibleDeAgenda(datos: DatosDeAgenda): string {
  switch (datos.clase) {
    case 'recordatorio':
      return `Abrir recordatorio ${datos.titulo}`
    case 'evento':
      return `Abrir evento ${datos.titulo}`
    case 'tarea':
      return `Abrir tarea ${datos.titulo}`
    case 'proyecto_repuestos':
      return `Abrir proyecto de repuestos ${String(datos.numero)}`
  }
}

// Lo que se pide a cada fuente: `recordatorios_vista` (sólo los propios), `eventos`, `tareas` y `repuestos_proyectos` con el título del vehículo
// vinculado bajo la RLS de `vehiculos`.
export const COLUMNAS_DE_AGENDA = {
  recordatorio: 'id, titulo, recordar_en, completado_en',
  evento: 'id, titulo, inicia_en, estado',
  tarea: 'id, titulo, vence_en, estado',
  proyecto_repuestos: 'id, numero, vehiculo_etiqueta, cliente_nombre, vehiculo:vehiculos(titulo)',
} as const satisfies Record<ClaseConBorradoOculto, string>

const esquemas = {
  recordatorio: z.array(
    z.object({
      id: z.guid(),
      titulo: z.string(),
      recordar_en: z.string(),
      completado_en: z.string().nullable(),
    }),
  ),
  evento: z.array(
    z.object({ id: z.guid(), titulo: z.string(), inicia_en: z.string(), estado: z.string() }),
  ),
  tarea: z.array(
    z.object({
      id: z.guid(),
      titulo: z.string(),
      vence_en: z.string().nullable(),
      estado: z.string(),
    }),
  ),
  proyecto_repuestos: z.array(
    z.object({
      id: z.guid(),
      numero: z.number().int(),
      vehiculo_etiqueta: z.string().nullable(),
      cliente_nombre: z.string().nullable(),
      vehiculo: z.object({ titulo: z.string() }).nullable(),
    }),
  ),
}

export type FilaDeAgenda = { id: string; datos: DatosDeAgenda }

// De las filas crudas de UNA clase a sus datos; nulo si alguna no cumple el esquema (lo decide quien llama: un valor de error).
export function filasDeAgenda(
  clase: ClaseConBorradoOculto,
  crudas: unknown,
): FilaDeAgenda[] | null {
  switch (clase) {
    case 'recordatorio': {
      const leidas = esquemas.recordatorio.safeParse(crudas)
      return leidas.success
        ? leidas.data.map((f) => ({
            id: f.id.toLowerCase(),
            datos: {
              clase,
              titulo: f.titulo,
              recordarEn: f.recordar_en,
              completado: f.completado_en !== null,
            },
          }))
        : null
    }
    case 'evento': {
      const leidas = esquemas.evento.safeParse(crudas)
      return leidas.success
        ? leidas.data.map((f) => ({
            id: f.id.toLowerCase(),
            datos: { clase, titulo: f.titulo, iniciaEn: f.inicia_en, estado: f.estado },
          }))
        : null
    }
    case 'tarea': {
      const leidas = esquemas.tarea.safeParse(crudas)
      return leidas.success
        ? leidas.data.map((f) => ({
            id: f.id.toLowerCase(),
            datos: { clase, titulo: f.titulo, venceEn: f.vence_en, estado: f.estado },
          }))
        : null
    }
    case 'proyecto_repuestos': {
      const leidas = esquemas.proyecto_repuestos.safeParse(crudas)
      return leidas.success
        ? leidas.data.map((f) => ({
            id: f.id.toLowerCase(),
            datos: {
              clase,
              numero: f.numero,
              vehiculo: f.vehiculo?.titulo ?? f.vehiculo_etiqueta,
              cliente: f.cliente_nombre,
            },
          }))
        : null
    }
  }
}

// Lo que pide `chat_menciones_eliminadas`: las referencias de estas clases que no llegaron, de a 100.
export function pedidoDeEliminadas(
  referencias: readonly { clase: ClaseConBorradoOculto; id: string }[],
): { tipo: ClaseConBorradoOculto; id: string }[] {
  return referencias.map((r) => ({ tipo: r.clase, id: r.id }))
}

const esquemaDeEliminadas = z.array(
  z.object({ tipo: z.enum(CLASES_CON_BORRADO_OCULTO), referencia_id: z.guid() }),
)

// La respuesta de `chat_menciones_eliminadas` como claves `<clase>:<id>` (las que `resolverClase` dice «eliminado»); nulo si no cumple el esquema.
export function clavesEliminadas(crudas: unknown): Set<string> | null {
  const leidas = esquemaDeEliminadas.safeParse(crudas)
  return leidas.success
    ? new Set(
        leidas.data.map((f) =>
          claveDeReferencia({ clase: f.tipo, id: f.referencia_id.toLowerCase() }),
        ),
      )
    : null
}
