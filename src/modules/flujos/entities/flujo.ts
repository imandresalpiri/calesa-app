// El flujo entero (la logística o los repuestos de un origen, o el de los proyectos sin vehículo) tal como lo configura su dueña: fases con todos sus atributos, transiciones, requisitos y
// roles. Sólo lectura (5.02); las escrituras llegan con 5.04 y siguientes, cada una por su RPC. Las filas de la base se validan con Zod en
// el borde (ids con `z.guid()`) y salen en camelCase. La `version` es `flujos.actualizado_en`, un texto ISO: nunca un `Date` (D1).
import { z } from 'zod'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { porOrdenYNombre } from './fase'
import {
  esquemaDeFase,
  faseParaConfigurarDesde,
  type FaseParaConfigurar,
} from './fase-para-configurar'

export {
  esquemaDeFase,
  type FaseParaConfigurar,
  type PosicionDeLaFase,
} from './fase-para-configurar'

// Topes de lo que se lee y se dibuja (`.claude/rules/escala.md`): cada tabla se pide con `tope + 1` y, si llega, su bandera de `truncado` va en true.
export const TOPE_DE_FASES = 200
export const TOPE_DE_TRANSICIONES = 500
export const TOPE_DE_REQUISITOS = 500
export const TOPE_DE_ROLES_DE_FLUJO = 500
export const TOPE_DE_REGLAS = 50
// Dos por origen (logística y repuestos), hasta cien orígenes, y el de los proyectos sin vehículo.
export const TOPE_DE_FLUJOS = 201

export const AMBITOS_DE_FLUJO = ['vehiculos', 'repuestos'] as const
export type AmbitoDeFlujo = (typeof AMBITOS_DE_FLUJO)[number]

const id = z.guid()
const textoONulo = z.string().nullable()
const numeroONulo = z.number().nullable()

export const esquemaDeTransicion = z.object({
  id,
  de_fase_id: id,
  a_fase_id: id,
  accion: textoONulo,
  nota_obligatoria: z.boolean(),
})

export const esquemaDeRequisito = z.object({
  id,
  fase_id: id,
  tipo: z.enum(['documento', 'dato', 'espera']),
  bloqueante: z.boolean(),
  orden: z.number(),
  clave_dato: textoONulo,
  config: z.json(),
  espera_ambito: z.enum(['padre', 'hijos']).nullable(),
  espera_fase_id: id.nullable(),
  formatos: z.array(z.string()).nullable(),
  max_archivos: numeroONulo,
  min_archivos: numeroONulo,
  notas: textoONulo,
  tipo_documento_id: id.nullable(),
})

const esquemaDeRolDeFase = z.object({ fase_id: id, rol_id: id })
const esquemaDeRolDeTransicion = z.object({ transicion_id: id, rol_id: id })
const esquemaDeRegla = z.object({ regla: z.string(), activa: z.boolean() })
const esquemaDeEncabezado = z.object({
  id,
  ambito: z.enum(AMBITOS_DE_FLUJO),
  origen_id: id.nullable(),
  origen_repuestos_id: id.nullable(),
  nombre: z.string(),
  activo: z.boolean(),
  actualizado_en: z.string(),
  // El tipo del origen de la logística embebido (nulo en repuestos): sólo en uno de subasta una fase puede ser la subasta.
  origen: z.object({ tipo: z.string() }).nullable(),
})

export type TransicionParaConfigurar = {
  id: string
  deFaseId: string
  aFaseId: string
  accion: string | null
  notaObligatoria: boolean
}

export type RequisitoParaConfigurar = {
  id: string
  faseId: string
  tipo: 'documento' | 'dato' | 'espera'
  bloqueante: boolean
  orden: number
  claveDato: string | null
  config: z.infer<typeof z.json>
  esperaAmbito: 'padre' | 'hijos' | null
  esperaFaseId: string | null
  formatos: string[] | null
  maxArchivos: number | null
  minArchivos: number | null
  notas: string | null
  tipoDocumentoId: string | null
}

export type FlujoParaConfigurar = {
  id: string
  ambito: AmbitoDeFlujo
  // El origen del flujo, sea el de logística o el de repuestos (los distingue `ambito`); nulo en el de los proyectos sin vehículo.
  origenId: string | null
  nombre: string
  activo: boolean
  // `flujos.actualizado_en` tal cual, texto ISO: lo que cada escritura devuelve para detectar que otra persona cambió el flujo (D1).
  version: string
  // El flujo es el de un origen de tipo subasta: sólo ahí una fase puede ser «la subasta» (`fases.es_subasta`).
  origenEsSubasta: boolean
  reglas: { regla: string; activa: boolean }[]
  fases: FaseParaConfigurar[]
  transiciones: TransicionParaConfigurar[]
  rolesPorFase: { faseId: string; rolId: string }[]
  rolesPorTransicion: { transicionId: string; rolId: string }[]
  requisitos: RequisitoParaConfigurar[]
  // Una tabla llegó a su tope: se dibujan las primeras y la pantalla lo dice.
  truncado: { fases: boolean; transiciones: boolean; requisitos: boolean; roles: boolean }
}

// Lo que leen las seis consultas de un flujo, sin validar (ya cortadas al tope por quien las leyó).
export type FilasDeFlujo = {
  encabezado: unknown
  reglas: unknown
  fases: unknown
  transiciones: unknown
  requisitos: unknown
  rolesPorFase: unknown
  rolesPorTransicion: unknown
  truncado: FlujoParaConfigurar['truncado']
}

const requisito = (r: z.infer<typeof esquemaDeRequisito>): RequisitoParaConfigurar => ({
  id: r.id,
  faseId: r.fase_id,
  tipo: r.tipo,
  bloqueante: r.bloqueante,
  orden: r.orden,
  claveDato: r.clave_dato,
  config: r.config,
  esperaAmbito: r.espera_ambito,
  esperaFaseId: r.espera_fase_id,
  formatos: r.formatos,
  maxArchivos: r.max_archivos,
  minArchivos: r.min_archivos,
  notas: r.notas,
  tipoDocumentoId: r.tipo_documento_id,
})

// El flujo validado y en camelCase, con las fases en el orden de la base y los requisitos por fase y `orden`.
export function flujoParaConfigurarDesde(filas: FilasDeFlujo): FlujoParaConfigurar {
  const encabezado = esquemaDeEncabezado.parse(filas.encabezado)
  return {
    id: encabezado.id,
    ambito: encabezado.ambito,
    origenId: encabezado.origen_id ?? encabezado.origen_repuestos_id,
    nombre: encabezado.nombre,
    activo: encabezado.activo,
    version: encabezado.actualizado_en,
    origenEsSubasta: encabezado.ambito === 'vehiculos' && encabezado.origen?.tipo === 'subasta',
    reglas: z.array(esquemaDeRegla).parse(filas.reglas),
    fases: z
      .array(esquemaDeFase)
      .parse(filas.fases)
      .map(faseParaConfigurarDesde)
      .sort(porOrdenYNombre),
    transiciones: z
      .array(esquemaDeTransicion)
      .parse(filas.transiciones)
      .map((t) => ({
        id: t.id,
        deFaseId: t.de_fase_id,
        aFaseId: t.a_fase_id,
        accion: t.accion,
        notaObligatoria: t.nota_obligatoria,
      })),
    rolesPorFase: z
      .array(esquemaDeRolDeFase)
      .parse(filas.rolesPorFase)
      .map((r) => ({
        faseId: r.fase_id,
        rolId: r.rol_id,
      })),
    rolesPorTransicion: z
      .array(esquemaDeRolDeTransicion)
      .parse(filas.rolesPorTransicion)
      .map((r) => ({
        transicionId: r.transicion_id,
        rolId: r.rol_id,
      })),
    requisitos: z
      .array(esquemaDeRequisito)
      .parse(filas.requisitos)
      .map(requisito)
      .sort((a, b) => a.faseId.localeCompare(b.faseId) || a.orden - b.orden),
    truncado: filas.truncado,
  }
}

// Un flujo del selector: lo mínimo para elegirlo (la pestaña lleva el nombre y el color del origen, que pone `src/app`).
export type FlujoConfigurable = {
  id: string
  ambito: AmbitoDeFlujo
  origenId: string | null
  nombre: string
  activo: boolean
}

export const COLUMNAS_DE_FLUJO_CONFIGURABLE =
  'id, ambito, origen_id, origen_repuestos_id, nombre, activo'

const esquemaDeFlujosConfigurables = z.array(
  z.object({
    id,
    ambito: z.enum(AMBITOS_DE_FLUJO),
    origen_id: id.nullable(),
    origen_repuestos_id: id.nullable(),
    nombre: z.string(),
    activo: z.boolean(),
  }),
)

export function flujosDesde(filas: unknown): FlujoConfigurable[] {
  return esquemaDeFlujosConfigurables.parse(filas).map((f) => ({
    id: f.id,
    ambito: f.ambito,
    origenId: f.origen_id ?? f.origen_repuestos_id,
    nombre: f.nombre,
    activo: f.activo,
  }))
}

// Un flujo que quien mira abre: lo configura (`soloLectura` falso) o, los dos de un origen, sólo gestiona ahí los catálogos de logística (los configura en
// la pestaña Fases, arriba del diagrama) y los ve en sólo lectura. El de los proyectos sin vehículo nunca va en lectura: lo abre quien lo configura.
export type FlujoVisible = FlujoConfigurable & { soloLectura: boolean }

export function flujosVisibles(
  flujos: readonly FlujoConfigurable[],
  permisos: Permisos,
): FlujoVisible[] {
  const configurables = new Set(flujosConfigurables(flujos, permisos).map((f) => f.id))
  return flujos.flatMap((f): FlujoVisible[] => {
    if (configurables.has(f.id)) {
      return [{ ...f, soloLectura: false }]
    }
    return f.origenId !== null && puede(permisos, 'logistica.catalogos.gestionar', f.origenId)
      ? [{ ...f, soloLectura: true }]
      : []
  })
}

// Quién configura un flujo: los dos de un origen, quien tiene `flujos.configurar` ahí; el de los proyectos sin vehículo, quien tiene `repuestos.configurar`. Es
// comodidad de la pantalla y la primera llave de las actions: cada escritura la decide la base (`puede_configurar_flujo`, 5.01).
export function puedeConfigurarElFlujo(
  permisos: Permisos,
  flujo: Pick<FlujoConfigurable, 'ambito' | 'origenId'>,
): boolean {
  return flujo.ambito === 'repuestos' && flujo.origenId === null
    ? puede(permisos, 'repuestos.configurar')
    : puede(permisos, 'flujos.configurar', flujo.origenId)
}

// La primera llave de una action que no trae el origen del flujo, sólo su ámbito: el de repuestos puede ser el de un origen o el de los proyectos sin vehículo.
export function puedeConfigurarAlgunFlujo(permisos: Permisos, ambito: AmbitoDeFlujo): boolean {
  return (
    puede(permisos, 'flujos.configurar') ||
    (ambito === 'repuestos' && puede(permisos, 'repuestos.configurar'))
  )
}

// Los flujos que estos permisos pueden configurar, también los inactivos.
export function flujosConfigurables(
  flujos: readonly FlujoConfigurable[],
  permisos: Permisos,
): FlujoConfigurable[] {
  return flujos.filter((f) => puedeConfigurarElFlujo(permisos, f))
}
