'use client'

import { MasAcciones } from '@/shared/ui/lista/mas-acciones'
import type { AccionDeMenu } from '@/shared/ui/lista/acciones'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import {
  lineasDelMenuDelEditor,
  type ClaveDelMenuDelEditor,
  type DeLaPlantillaDelMenu,
} from '../../../../entities/editor/menu-del-editor'
import type { QuienMira } from '../../../../entities/permisos-de-artes'

type Props = {
  nombre: string
  plantilla: DeLaPlantillaDelMenu
  quien: QuienMira
  hacer: Readonly<Record<ClaveDelMenuDelEditor, () => void>>
}

// Lo que abre algo encima espera a que el menú se cierre: si no, el foco que vuelve al «⋯» lo cierra.
const ABRE_ENCIMA: ReadonlySet<ClaveDelMenuDelEditor> = new Set([
  'otro-formato',
  'atajos',
  'nueva-plantilla',
  'reemplazar',
  'eliminar',
])

// El «⋯» de la barra del editor: lo de hoy («Exportar PNG», «Duplicar en otro formato», «Atajos de teclado») y, separado, empezar otra plantilla,
// vaciar o eliminar la de ahora (`lineasDelMenuDelEditor()`, con su motivo cuando va apagado).
export function MenuDelEditor({ nombre, plantilla, quien, hacer }: Props) {
  const enLinea = useEnLinea()
  const acciones: AccionDeMenu[] = lineasDelMenuDelEditor({ plantilla, quien, enLinea }).map(
    (linea) =>
      linea.tipo === 'accion'
        ? {
            ...linea,
            alElegir: hacer[linea.clave],
            despuesDeCerrar: ABRE_ENCIMA.has(linea.clave),
          }
        : linea,
  )
  return <MasAcciones nombre={nombre} acciones={acciones} />
}
