'use client'

import type { DondeDelBloque } from '../../../../../entities/diseno/edicion-de-la-ayuda'
import {
  tablasParaAyuda,
  type BloqueDeTabla,
  type CeldaQueAceptaValor,
} from '../../../../../entities/diseno/tabla-del-bloque'
import type { ApoyoDelInspector } from '../apoyo-del-inspector'
import { CamposDeLaTabla } from './campos-de-la-tabla'
import { TablaEnElLive } from './tabla-en-el-live'

type Props = {
  nombre: string
  donde: DondeDelBloque
  bloque: BloqueDeTabla
  celdas: readonly CeldaQueAceptaValor[]
  apoyo: ApoyoDelInspector
}

// Un bloque de tabla en el inspector: sus campos (la tabla, sus columnas y «Resaltar») y, abajo, lo que esconde en el Modo Live.
export function CamposDelBloqueDeTabla({ nombre, donde, bloque, celdas, apoyo }: Props) {
  const { editor, catalogoDeTablas, origen } = apoyo
  const ayuda = apoyo.ediciones.ayuda
  const ocupado = editor.ocupado
  const delCatalogo = catalogoDeTablas?.find((t) => t.clave === bloque.tabla)
  // Las columnas de la tabla en el catálogo, en su orden (sin catálogo o sin la tabla, no se eligen).
  const todas = delCatalogo?.columnas.map((c) => c.clave) ?? []
  return (
    <>
      <CamposDeLaTabla
        nombre={nombre}
        bloque={bloque}
        origen={origen}
        catalogo={catalogoDeTablas}
        deLaFormula={tablasParaAyuda(editor.definicion, bloque.tabla)}
        celdas={celdas}
        ocupado={ocupado}
        acciones={{
          ponerTabla: (tabla) => {
            ayuda.ponerTabla(donde, tabla)
          },
          mostrar: (columna, mostrar) => {
            ayuda.mostrarColumna({ ...donde, columna }, todas, mostrar)
          },
          llenar: (columna, llena) => {
            ayuda.ponerLlena({ ...donde, columna }, todas, llena)
          },
          resaltar: (resaltar) => {
            ayuda.ponerResaltar(donde, resaltar)
          },
        }}
      />
      <TablaEnElLive
        nombre={nombre}
        bloque={bloque}
        delCatalogo={delCatalogo}
        ocupado={ocupado}
        acciones={{
          columna: (columna, visible) => {
            ayuda.columnaEnElLive({ ...donde, columna }, visible)
          },
          filas: (filas, visibles) => {
            ayuda.filasEnElLive(donde, filas, visibles)
          },
          quitarLasQueFaltan: (presentes) => {
            ayuda.quitarFilasQueFaltan(donde, presentes)
          },
          titulo: (titulo) => {
            ayuda.tituloEnElLive(donde, titulo)
          },
        }}
      />
    </>
  )
}
