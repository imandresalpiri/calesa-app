// El layout de campos de los leads: qué datos tiene un lead además de nombre, teléfono, tipo y
// origen, y quién los ve. Esos cuatro son columnas y no se configuran; lo demás vive en
// `leads.atributos` y se describe acá. Un solo layout para todos los leads, prospectos y clientes.
import { z } from 'zod'
import {
  TIPOS_DE_CAMPO_DE_LEAD,
  claveDeCampo,
  type CampoBase,
  type TipoDeCampoDeLead,
  type ValorDefecto,
} from '@/shared/lib/campos'

// Son columnas de `leads` o datos fijos: un campo propio con esa clave se prestaría a confusión.
// Espejo de `_lead_clave_reservada()`; la base lo vuelve a comprobar.
export const CLAVES_RESERVADAS_DE_LEAD: readonly string[] = [
  'id',
  'numero',
  'nombre',
  'telefono',
  'telefonos',
  'telefono_cc',
  'telefono_principal',
  'telefonos_extra',
  'tipo',
  'origen',
  'origen_lead_id',
  'atributos',
  'cartera',
  'dueno',
  'creado_por',
  'creado_en',
  'actualizado_en',
  'eliminado_en',
  'eliminado_por',
  'ultimo_seguimiento_en',
  'lote_papelera_id',
]

// Qué dato de la empresa puede ser el valor por defecto de un campo de texto.
export const DATOS_DE_LA_EMPRESA = ['ciudad', 'pais'] as const
export type DatoDeLaEmpresa = (typeof DATOS_DE_LA_EMPRESA)[number]

export type PrivacidadPendiente = 'a_privado' | 'a_publico'

export type CampoDeLead = CampoBase<TipoDeCampoDeLead> & {
  // Es una columna del listado de leads.
  enTabla: boolean
  // Entra al panel de filtros del listado.
  filtrable: boolean
  // Sólo lo recibe quien tiene el lead en su cartera (como el teléfono): se recorta en la base. Es lo **pedido**: un campo
  // que está pasando a privado ya dice `true`, aunque la base lo siga entregando hasta terminar (`privacidadPendiente`).
  soloCartera: boolean
  // Un cambio de privacidad que la base todavía aplica por lotes (9h): `a_privado` mientras quita la clave de los atributos
  // públicos de cada lead (hasta terminar el campo sigue llegando a quien ve el lead), `a_publico` mientras los completa
  // (ya llega, y los filtros lo encuentran en todos al terminar). `null`: nada pendiente.
  privacidadPendiente: PrivacidadPendiente | null
  // «La de la empresa»: en vez de un valor fijo, trae la ciudad o el país de Configuración › Empresa.
  valorDefectoEmpresa: DatoDeLaEmpresa | null
}

const esquemaOpciones = z.array(z.object({ clave: z.string(), etiqueta: z.string() })).catch([])

const esquemaValorDefecto = z
  .union([z.string(), z.number(), z.boolean(), z.array(z.string())])
  .nullable()
  .catch(null)

const esquemaCampos = z.array(
  z.object({
    id: z.guid(),
    clave: z.string(),
    etiqueta: z.string(),
    tipo: z.enum(TIPOS_DE_CAMPO_DE_LEAD),
    opciones: esquemaOpciones,
    requerido: z.boolean(),
    valor_defecto: esquemaValorDefecto,
    valor_defecto_empresa: z.enum(DATOS_DE_LA_EMPRESA).nullable(),
    minimo: z.number().nullable().catch(null),
    maximo: z.number().nullable().catch(null),
    // El grupo de campos, por embed (`COLUMNAS_DE_CAMPO_DE_LEAD`).
    grupo: z.object({ id: z.guid(), nombre: z.string(), orden: z.number() }).nullable(),
    orden: z.number(),
    en_tabla: z.boolean(),
    filtrable: z.boolean(),
    solo_cartera: z.boolean(),
    solo_cartera_pendiente: z.boolean().nullable().catch(null),
    es_sistema: z.boolean(),
    activo: z.boolean(),
    actualizado_en: z.string(),
  }),
)

// `leads_campos.solo_cartera_pendiente`: true va a privado, false va a público, nulo no hay nada.
function privacidadPendienteDe(pendiente: boolean | null): PrivacidadPendiente | null {
  if (pendiente === null) return null
  return pendiente ? 'a_privado' : 'a_publico'
}

// Lo que la fila del campo dice mientras su privacidad se aplica.
export const INSIGNIA_DE_PRIVACIDAD: Record<PrivacidadPendiente, string> = {
  a_privado: 'Pasando a privado',
  a_publico: 'Pasando a público',
}

// Lo que explica el panel del campo.
export const AVISO_DE_PRIVACIDAD: Record<PrivacidadPendiente, string> = {
  a_privado:
    'Se está quitando de los leads, en unos minutos. Mientras tanto, quien ve el lead sin tenerlo en su cartera todavía lo recibe.',
  a_publico:
    'Ya lo recibe quien ve el lead. Los filtros lo encuentran en todos los leads en unos minutos.',
}

// La columna de `leads_vista` por la que se filtra un campo (9h). `atributos_publicos` es la copia de lo público, una
// columna de la fila: filtrar no pasa por `atributos_lead()` en cada lead (con 50.000, un filtro sin resultados baja de
// ~4 s a ~20 ms). Un privado, o uno con un cambio de privacidad a medias, va por `atributos` (lo recortado según la
// cartera), que es lo único que lo tiene completo.
export type ColumnaDeAtributos = 'atributos' | 'atributos_publicos'

export function columnaParaFiltrar(campo: CampoDeLead): ColumnaDeAtributos {
  return !campo.soloCartera && campo.privacidadPendiente === null
    ? 'atributos_publicos'
    : 'atributos'
}

// Lo que se lee de `leads_campos`: sus columnas y el nombre y el orden de su grupo de campos (una lectura, sin pedidos de más).
export const COLUMNAS_DE_CAMPO_DE_LEAD =
  'id, clave, etiqueta, tipo, opciones, requerido, valor_defecto, valor_defecto_empresa, minimo, maximo, orden, en_tabla, filtrable, solo_cartera, solo_cartera_pendiente, es_sistema, activo, actualizado_en, grupo:leads_campos_grupos(id, nombre, orden)'

// En el orden del layout: `orden`, y a igualdad la clave (como la base).
export function camposDeLeadDesde(filas: unknown): CampoDeLead[] {
  return esquemaCampos
    .parse(filas)
    .map((fila) => ({
      id: fila.id,
      clave: fila.clave,
      etiqueta: fila.etiqueta,
      tipo: fila.tipo,
      opciones: fila.opciones,
      requerido: fila.requerido,
      valorDefecto: fila.valor_defecto,
      valorDefectoEmpresa: fila.valor_defecto_empresa,
      minimo: fila.minimo,
      maximo: fila.maximo,
      grupoId: fila.grupo?.id ?? null,
      grupo: fila.grupo?.nombre ?? null,
      ordenDelGrupo: fila.grupo?.orden ?? null,
      orden: fila.orden,
      enTabla: fila.en_tabla,
      filtrable: fila.filtrable,
      soloCartera: fila.solo_cartera || fila.solo_cartera_pendiente === true,
      privacidadPendiente: privacidadPendienteDe(fila.solo_cartera_pendiente),
      esSistema: fila.es_sistema,
      activo: fila.activo,
      actualizadoEn: fila.actualizado_en,
    }))
    .sort((a, b) => a.orden - b.orden || a.clave.localeCompare(b.clave))
}

// Así se arma la clave de un campo propio: de su etiqueta, sin chocar con un dato fijo.
export function claveDeCampoDeLead(etiqueta: string, existentes: readonly string[]): string {
  return claveDeCampo(etiqueta, existentes, CLAVES_RESERVADAS_DE_LEAD, {
    prefijo: 'c_',
    vacio: 'campo',
  })
}

// Los tipos que suelen ser sensibles nacen «solo la cartera»; el resto, visibles para quien ve el lead.
export function soloCarteraPorTipo(tipo: TipoDeCampoDeLead): boolean {
  return tipo === 'correo' || tipo === 'documento'
}

export type DatosDeLaEmpresa = { ciudad: string | null; pais: string | null }

// El valor por defecto con el que arranca el formulario de alta: el fijo, o el de la empresa
// resuelto hoy (sigue a la empresa si cambia de ciudad). Sin dato de la empresa, nada.
export function valorDefectoVigente(
  campo: Pick<CampoDeLead, 'valorDefecto' | 'valorDefectoEmpresa'>,
  empresa: DatosDeLaEmpresa,
): ValorDefecto | null {
  if (campo.valorDefectoEmpresa !== null) {
    const dato = empresa[campo.valorDefectoEmpresa]?.trim()
    return dato ? dato : null
  }
  return campo.valorDefecto
}
