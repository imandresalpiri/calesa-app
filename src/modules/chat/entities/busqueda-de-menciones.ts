// Lo que el selector «#» ofrece de la agenda y de repuestos: las filas de `chat_menciones_buscar` (con la sesión de quien escribe) agrupadas por clase.
// Puro, sin I/O.
import { z } from 'zod'
import { etiquetaDeMencion, type ClaseDeMencion, type OpcionDeMencion } from './menciones'
import { CLASES_CON_BORRADO_OCULTO, type ClaseConBorradoOculto } from './referencias-de-agenda'

// Cuántas opciones se ofrecen por clase (la base acota con `_acotar_pagina(p_tamano, 5, 20)`).
export const POR_CLASE_DE_MENCION = 5

export type GrupoDeOpciones = { clase: ClaseDeMencion; titulo: string; opciones: OpcionDeMencion[] }

// El título de cada grupo, en el orden en que se ven: lo de hoy y después lo de la agenda y repuestos.
export const TITULOS_DE_GRUPO: Record<ClaseDeMencion, string> = {
  lead: 'Leads',
  vehiculo: 'Vehículos',
  cotizacion: 'Cotizaciones',
  usuario: 'Personas',
  recordatorio: 'Recordatorios',
  evento: 'Eventos',
  tarea: 'Tareas',
  proyecto_repuestos: 'Proyectos de repuestos',
}

// Una fila de `chat_menciones_buscar`: la base puede dar nulo en todo lo que no es la clase y el id.
const esquemaDeFila = z.object({
  clase: z.enum(CLASES_CON_BORRADO_OCULTO),
  id: z.guid(),
  titulo: z.string().nullable(),
  fecha: z.string().nullable(),
  estado: z.string().nullable(),
  numero: z.number().int().nullable(),
  detalle: z.string().nullable(),
})
export const esquemaDeMencionesDeAgenda = z.array(esquemaDeFila)
export type FilaDeMencionDeAgenda = z.infer<typeof esquemaDeFila>

type Etiquetado = { etiqueta: string; detalle: string | null }

// La etiqueta (con el `#`, tal como queda en el campo) y el detalle que distingue, por clase. `fecha` ya viene escrita en la zona de la empresa.
const ETIQUETAR: Record<
  ClaseConBorradoOculto,
  (fila: FilaDeMencionDeAgenda, fecha: string | null) => Etiquetado
> = {
  // «<lead> · <fecha>», o lo que haya de los dos.
  recordatorio: (fila, fecha) => ({
    etiqueta: etiquetaDeMencion(fila.titulo ?? '', 'Recordatorio'),
    detalle: [fila.detalle, fecha].filter((t) => t !== null).join(' · ') || null,
  }),
  evento: (fila, fecha) => ({
    etiqueta: etiquetaDeMencion(fila.titulo ?? '', 'Evento'),
    detalle: fecha,
  }),
  tarea: (fila, fecha) => ({
    etiqueta: etiquetaDeMencion(fila.titulo ?? '', 'Tarea'),
    detalle: fecha ?? 'Sin fecha',
  }),
  proyecto_repuestos: (fila) => {
    const numero = fila.numero === null ? '' : String(fila.numero)
    return {
      etiqueta: etiquetaDeMencion(`${numero} ${fila.titulo ?? ''}`, `Proyecto ${numero}`.trim()),
      detalle: fila.detalle,
    }
  },
}

function opcionDe(
  fila: FilaDeMencionDeAgenda,
  fechaConHora: (iso: string) => string,
): OpcionDeMencion {
  const fecha = fila.fecha === null ? null : fechaConHora(fila.fecha)
  return { clase: fila.clase, id: fila.id.toLowerCase(), ...ETIQUETAR[fila.clase](fila, fecha) }
}

// Las filas a grupos: Recordatorios, Eventos, Tareas y Proyectos de repuestos, en el orden de la base y hasta 5 por grupo; un grupo vacío no sale.
export function gruposDeAgenda(
  filas: readonly FilaDeMencionDeAgenda[],
  fechaConHora: (iso: string) => string,
): GrupoDeOpciones[] {
  return CLASES_CON_BORRADO_OCULTO.flatMap((clase: ClaseConBorradoOculto) => {
    const opciones = filas
      .filter((f) => f.clase === clase)
      .slice(0, POR_CLASE_DE_MENCION)
      .map((f) => opcionDe(f, fechaConHora))
    return opciones.length === 0 ? [] : [{ clase, titulo: TITULOS_DE_GRUPO[clase], opciones }]
  })
}
