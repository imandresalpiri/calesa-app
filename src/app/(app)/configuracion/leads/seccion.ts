import { ContactRoundIcon } from 'lucide-react'
import type { ClavePermiso } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import type { SeccionDeConfiguracion, SubseccionDeConfiguracion } from '../secciones'

// La entrada de Configuración › Leads en el registro. La ruta de la sección es una página de ocho tarjetas (tipos de lead, orígenes del lead,
// tipos de seguimiento, embudo, mensaje del portal, teléfonos extra, datos principales de la ficha y alta de lead: `leads.configurar`). Sus sub-rutas:
// «Campos» (`leads.campos.gestionar`; quien sólo gestiona los campos, al abrir la raíz va a ella; sin su permiso se ve apagada con su motivo y su URL
// abre la que sí) y «Formulario de alta» (`leads.configurar`; sin él no aparece: `abrir.ts`). El tipo se trae con `import type`: el ciclo con
// `secciones.ts` se borra al compilar.

export const CAMPOS_DE_LEADS = {
  clave: 'campos',
  titulo: 'Campos',
  descripcion: 'Los datos de cada lead, en qué grupo van y quién los ve.',
  palabras: ['datos del lead', 'grupos', 'quién ve', 'privacidad'],
  ruta: RUTAS.camposDeLeads,
  permisos: ['leads.campos.gestionar'],
  motivoSinPermiso: 'Te falta el permiso «Gestionar los campos de los leads».',
} as const satisfies SubseccionDeConfiguracion

// El acomodo de «Nuevo lead» en su editor. Sin `motivoSinPermiso`: sin `leads.configurar` no está en el menú ni en el buscador.
export const ALTA_DE_LEADS = {
  clave: 'alta',
  titulo: 'Formulario de alta',
  descripcion: 'Qué tarjetas tiene «Nuevo lead», dónde va cada una y qué campos lleva.',
  palabras: [
    'acomodo',
    'acomodar',
    'nuevo lead',
    'alta de lead',
    'tarjetas',
    'columnas',
    'formulario',
    'diseño',
    'orden de los campos',
  ],
  ruta: RUTAS.altaDeLeads,
  permisos: ['leads.configurar'],
} as const satisfies SubseccionDeConfiguracion

export const SUBSECCIONES_DE_LEADS = [
  CAMPOS_DE_LEADS,
  ALTA_DE_LEADS,
] as const satisfies readonly SubseccionDeConfiguracion[]

// Con cualquiera de los dos se entra a Configuración › Leads: las tarjetas piden `leads.configurar`; «Campos», `leads.campos.gestionar`.
export const PERMISO_DE_LAS_TARJETAS = 'leads.configurar' as const satisfies ClavePermiso
export const PERMISOS_DE_LEADS: readonly ClavePermiso[] = [
  ...CAMPOS_DE_LEADS.permisos,
  PERMISO_DE_LAS_TARJETAS,
]

export const SECCION_DE_LEADS = {
  clave: 'leads',
  titulo: 'Leads',
  descripcion:
    'Los tipos y orígenes del lead, los seguimientos, el embudo, el mensaje del portal, los teléfonos extra, los datos principales de la ficha y el alta de lead con su formulario.',
  palabras: [
    'clientes',
    'prospectos',
    'embudo',
    'seguimientos',
    'portal',
    'teléfonos',
    'datos principales',
    'ficha',
    'orígenes',
    'fuente',
    'canal',
    'facebook',
    'por defecto',
    'prospecto',
    'cliente',
    'llamada',
    'visita',
    'mensaje',
    'contacto',
    'etapas',
    'pipeline',
    'fases',
    'whatsapp',
    'código',
    'clave',
    'acceso',
    'enlace',
    'celular',
    'teléfono principal',
    'extra',
    'alta de lead',
    'nuevo lead',
    'campo activo',
    'cursor',
  ],
  ruta: RUTAS.configuracionDeLeads,
  Icono: ContactRoundIcon,
  permisos: PERMISOS_DE_LEADS,
  grupo: 'ventas',
  subsecciones: SUBSECCIONES_DE_LEADS,
} as const satisfies SeccionDeConfiguracion
