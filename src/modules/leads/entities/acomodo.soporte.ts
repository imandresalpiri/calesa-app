// Lo que comparten las pruebas del acomodo de «Nuevo lead»: un campo de prueba y el layout de fábrica.
import type { CampoDeLead } from './campo'

export function campoDePrueba(
  cambios: Partial<CampoDeLead> & Pick<CampoDeLead, 'clave'>,
): CampoDeLead {
  return {
    id: `id-${cambios.clave}`,
    etiqueta: cambios.clave,
    tipo: 'texto',
    opciones: [],
    requerido: false,
    valorDefecto: null,
    minimo: null,
    maximo: null,
    valorDefectoEmpresa: null,
    grupoId: null,
    grupo: null,
    ordenDelGrupo: null,
    orden: 0,
    enTabla: false,
    filtrable: false,
    soloCartera: false,
    privacidadPendiente: null,
    esSistema: false,
    activo: true,
    actualizadoEn: '2026-12-01T10:00:00Z',
    ...cambios,
  }
}

export const enGrupo = (grupo: string, ordenDelGrupo: number) => ({
  grupo,
  grupoId: `g-${grupo
    .toLowerCase()
    .replaceAll(' ', '-')
    .normalize('NFD')
    .replace(/[^a-z-]/g, '')}`,
  ordenDelGrupo,
})

// El de fábrica: «Datos personales» (edad, género), «Ubicación» (ciudad, país, dirección) y «Notas» (el campo de sistema).
export const DE_FABRICA: CampoDeLead[] = [
  campoDePrueba({ clave: 'edad', etiqueta: 'Edad', ...enGrupo('Datos personales', 1) }),
  campoDePrueba({ clave: 'genero', etiqueta: 'Género', ...enGrupo('Datos personales', 1) }),
  campoDePrueba({ clave: 'ciudad', etiqueta: 'Ciudad', ...enGrupo('Ubicación', 2) }),
  campoDePrueba({ clave: 'pais', etiqueta: 'País', ...enGrupo('Ubicación', 2) }),
  campoDePrueba({ clave: 'direccion', etiqueta: 'Dirección', ...enGrupo('Ubicación', 2) }),
  campoDePrueba({
    clave: 'notas',
    etiqueta: 'Notas',
    tipo: 'texto_largo',
    esSistema: true,
    ...enGrupo('Notas', 3),
  }),
]
