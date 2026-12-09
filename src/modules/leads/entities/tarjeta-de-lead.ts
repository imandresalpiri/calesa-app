// Lo que la tarjeta de un lead dice (`/leads` en tarjetas, docs/UX.md › «Leads: listado»): cuánto hace que no se le contacta, cuántas oportunidades
// abiertas tiene, de quién es, qué tan urgente se ve y su pista de etapas. La base trae el último seguimiento (`leads_vista`) y, por una llamada con los
// ids de la página, las oportunidades, el nombre del dueño y la pista (`leads_de_la_pagina()`); acá sólo se leen y se dicen en palabras. Cero I/O.
import { z } from 'zod'
import { fechaRelativa } from '@/shared/lib/fechas'
import type { PistaDeLaTarjeta } from './pista-de-etapas'

// Lo que `leads_de_la_pagina()` trae de cada lead de la página.
export type DatosDeTarjeta = {
  // Las abiertas y vivas de quien mira, ya acotadas: la base cuenta hasta `TOPE_DE_OPORTUNIDADES + 1`.
  oportunidadesAbiertas: number
  // Quien tiene el lead como dueño hoy; nulo si no tiene (en baja o sin dueño).
  duenoNombre: string | null
  // La pista de etapas (`entities/pista-de-etapas.ts`): la abierta del embudo por defecto o la más reciente; nula sin abiertas.
  pista: PistaDeLaTarjeta | null
  // En cuántos embudos tiene una abierta (de las mismas ≤ 10 que se leen): dice «+N embudos».
  embudosConAbierta: number
}

// Hasta cuántas se dicen: pasado esto la tarjeta escribe «9+» (un número que se muestra nunca es un total exacto).
export const TOPE_DE_OPORTUNIDADES = 9

const MS_POR_DIA = 86_400_000

// Los días completos desde el último seguimiento. Nulo = nunca se le contactó. Un seguimiento «en el futuro» (relojes) es 0.
export function diasSinContacto(ultimoSeguimientoEn: string | null, ahora: Date): number | null {
  if (ultimoSeguimientoEn === null) {
    return null
  }
  const en = Date.parse(ultimoSeguimientoEn)
  if (Number.isNaN(en)) {
    return null
  }
  return Math.max(0, Math.floor((ahora.getTime() - en) / MS_POR_DIA))
}

// Qué tan urgente se ve el lado derecho: muchos días o nunca contactado, rojizo; una semana o más, de aviso; reciente, neutro. Siempre va con texto.
export type UrgenciaDeContacto = 'alta' | 'media' | 'baja'
export const DIAS_DE_URGENCIA_ALTA = 14
export const DIAS_DE_URGENCIA_MEDIA = 7

export function urgenciaDeContacto(dias: number | null): UrgenciaDeContacto {
  if (dias === null || dias >= DIAS_DE_URGENCIA_ALTA) {
    return 'alta'
  }
  return dias >= DIAS_DE_URGENCIA_MEDIA ? 'media' : 'baja'
}

// El lado derecho: el número grande y lo que dice debajo («21» y «días sin contacto»; «Nunca contactado» sin número; «hoy» si fue hace menos de un día).
export function resumenDeContacto(dias: number | null): { numero: string | null; texto: string } {
  if (dias === null) {
    return { numero: null, texto: 'Nunca contactado' }
  }
  if (dias === 0) {
    return { numero: '0', texto: 'días sin contacto' }
  }
  return { numero: String(dias), texto: dias === 1 ? 'día sin contacto' : 'días sin contacto' }
}

// «Hace 21 días», «hace 1 día»; menos de un día, lo relativo de siempre («hace 3 horas»).
export function haceCuantoSeLeContacto(
  ultimoSeguimientoEn: string,
  contexto: { ahora: Date; zona: string },
): string {
  const dias = diasSinContacto(ultimoSeguimientoEn, contexto.ahora)
  if (dias !== null && dias >= 1) {
    return `hace ${String(dias)} ${dias === 1 ? 'día' : 'días'}`
  }
  return fechaRelativa(ultimoSeguimientoEn, { ...contexto, numerico: true })
}

// «Sin oportunidades», «1 oportunidad», «3 oportunidades», «9+ oportunidades». Sin dato (la lectura falló) no se dice nada.
export function textoDeOportunidades(abiertas: number | null): string | null {
  if (abiertas === null) {
    return null
  }
  if (abiertas <= 0) {
    return 'Sin oportunidades'
  }
  if (abiertas === 1) {
    return '1 oportunidad'
  }
  return abiertas > TOPE_DE_OPORTUNIDADES
    ? `${String(TOPE_DE_OPORTUNIDADES)}+ oportunidades`
    : `${String(abiertas)} oportunidades`
}

// Las iniciales de un nombre: la primera letra de las dos primeras palabras («Pablo Ríos» → «PR»; «Ana» → «A»), en mayúscula.
export function inicialesDe(nombre: string): string {
  const palabras = nombre.split(/\s+/).filter((palabra) => palabra !== '')
  return palabras
    .slice(0, 2)
    .map((palabra) => (Array.from(palabra)[0] ?? '').toLocaleUpperCase('es'))
    .join('')
}

// El chip de quien tiene el lead: «Yo» si es quien mira, sus iniciales si no; nulo si no se sabe de quién es. `nombre` es lo que lee el lector de pantalla.
export function chipDelDueno({
  duenoId,
  duenoNombre,
  usuarioId,
}: {
  duenoId: string | null
  duenoNombre: string | null
  usuarioId: string
}): { texto: string; nombre: string } | null {
  if (duenoId === null) {
    return null
  }
  if (duenoId === usuarioId) {
    return { texto: 'Yo', nombre: 'Es tuyo' }
  }
  if (duenoNombre === null) {
    return null
  }
  const iniciales = inicialesDe(duenoNombre)
  return iniciales === '' ? null : { texto: iniciales, nombre: `De ${duenoNombre}` }
}

const esquemaDePista = z
  .object({
    id: z.guid(),
    titulo: z.string(),
    embudo_id: z.guid(),
    embudo_nombre: z.string(),
    etapa_id: z.guid(),
    etapa_nombre: z.string(),
  })
  .transform((p): PistaDeLaTarjeta => ({
    id: p.id,
    titulo: p.titulo,
    embudoId: p.embudo_id,
    embudoNombre: p.embudo_nombre,
    etapaId: p.etapa_id,
    etapaNombre: p.etapa_nombre,
  }))

const esquemaDeTarjeta = z.array(
  z.object({
    lead_id: z.guid(),
    oportunidades_abiertas: z.number().int().nonnegative().nullable(),
    dueno_nombre: z.string().nullable(),
    // Una pista rota se pierde sola: la fila se queda con lo demás.
    pista: esquemaDePista.nullable().catch(null),
    embudos_con_abierta: z.number().int().nonnegative().nullable().catch(null),
  }),
)

// Lo que vuelve de `leads_de_la_pagina()`, por id de lead. Una forma rota da un mapa vacío: la tarjeta se dibuja sin eso, no tumba la página.
export function datosDeTarjetaDesde(crudo: unknown): Map<string, DatosDeTarjeta> {
  const leido = esquemaDeTarjeta.safeParse(crudo)
  const mapa = new Map<string, DatosDeTarjeta>()
  if (!leido.success) {
    return mapa
  }
  for (const fila of leido.data) {
    mapa.set(fila.lead_id, {
      oportunidadesAbiertas: fila.oportunidades_abiertas ?? 0,
      duenoNombre: fila.dueno_nombre,
      pista: fila.pista,
      embudosConAbierta: fila.embudos_con_abierta ?? 0,
    })
  }
  return mapa
}
