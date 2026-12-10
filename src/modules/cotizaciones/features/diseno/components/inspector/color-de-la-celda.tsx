'use client'

import type { CeldaDeDiseno, ClaveDePieza, SeccionDeDiseno } from '../../../../entities/diseno'
import { errorDe, SelectorDeTono, type ErrorDelAspecto } from '../aspecto'
import { NuevoColorDeLaPieza } from '../nuevo-color/nuevo-color-de-la-pieza'
import type { ApoyoDelInspector } from './apoyo-del-inspector'

type Props = {
  seccion: SeccionDeDiseno
  celda: CeldaDeDiseno
  apoyo: ApoyoDelInspector
  error: ErrorDelAspecto
}

// La opción sin color propio: el del grupo de su fila, por su nombre en el catálogo (sin catálogo leído, su clave); sin grupo, «Sin color».
function sinColorPropio(tonoDelGrupo: string | undefined, apoyo: ApoyoDelInspector): string {
  if (tonoDelGrupo === undefined) return 'Sin color'
  const nombre = apoyo.catalogo?.find((t) => t.clave === tonoDelGrupo)?.nombre ?? tonoDelGrupo
  return `Como su grupo (${nombre})`
}

// «Color» de una celda (docs/GLOSARIO.md › «Color (del catálogo)»): uno del catálogo que pisa al de su grupo sólo en la hoja; «Como su grupo» quita el dato
// (nunca escribe el del grupo). Con permiso y catálogo leído, «+ Nuevo color» lo crea y lo deja elegido.
export function ColorDeLaCelda({ seccion, celda, apoyo, error }: Props) {
  const { editor, ediciones } = apoyo
  const clave: ClaveDePieza = { tipo: 'celda', nodo: celda.nodo, seccion: seccion.id }
  const grupo = editor.definicion.nodos.find((n) => n.id === celda.nodo)?.grupo
  const tonoDelGrupo = editor.definicion.grupos?.find((g) => g.id === grupo)?.tono
  const idDelSelector = `${seccion.id}__${celda.nodo}-tono`
  return (
    <div className="grid min-w-0 content-start gap-2">
      <SelectorDeTono
        nombre={idDelSelector}
        valor={celda.tono}
        catalogo={apoyo.catalogo}
        colores={apoyo.colores}
        ocupado={editor.ocupado}
        error={errorDe(error, 'tono')}
        sinValor={sinColorPropio(tonoDelGrupo, apoyo)}
        heredado={tonoDelGrupo}
        alCambiar={(tono) => {
          ediciones.ponerAspectoDeItem(clave, { tono })
        }}
      />
      {apoyo.alCrearColor === null || apoyo.catalogo === null ? null : (
        <NuevoColorDeLaPieza
          catalogo={apoyo.catalogo}
          idDelSelector={idDelSelector}
          ocupado={editor.ocupado}
          alCrear={(color) => {
            apoyo.alCrearColor?.(color)
            ediciones.ponerAspectoDeItem(clave, { tono: color.clave })
          }}
        />
      )}
    </div>
  )
}
