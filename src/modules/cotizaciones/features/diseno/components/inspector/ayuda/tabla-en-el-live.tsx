'use client'

import { Aviso } from '@/shared/ui/aviso'
import { Campo } from '@/shared/ui/campo'
import type { TablaDelCatalogoDelOrigen } from '../../../../../entities/catalogo-de-tablas'
import type { FilaOculta } from '../../../../../entities/diseno'
import {
  columnasDelBloqueEnElLive,
  type FilaDeLaTabla,
} from '../../../../../entities/diseno/filas-en-el-live'
import type { BloqueDeTabla } from '../../../../../entities/diseno/tabla-del-bloque'
import { FilasEnElLiveDiferido } from '../../diferidos'
import { CasillaDelLive, GrupoDelLive } from './visible-en-el-live'

// Lo que el editor hace con lo que un bloque de tabla esconde en el Live.
export type AccionesDeLaTablaEnElLive = {
  columna: (columna: string, visible: boolean) => void
  filas: (filas: readonly FilaOculta[], visibles: boolean) => void
  quitarLasQueFaltan: (presentes: readonly FilaDeLaTabla[]) => void
  titulo: (titulo: string) => void
}

type Props = {
  nombre: string
  bloque: BloqueDeTabla
  // La tabla del bloque en el catálogo del origen (sin catálogo o si ya no está, sus columnas y filas no se eligen).
  delCatalogo: TablaDelCatalogoDelOrigen | undefined
  ocupado: boolean
  acciones: AccionesDeLaTablaEnElLive
}

export const TABLA_OCULTA_EN_EL_LIVE =
  'En el Live esta tabla no se ve: todas sus columnas están ocultas.'
export const SIN_TABLA_DEL_CATALOGO =
  'Elige una tabla del catálogo para elegir sus columnas y filas.'
const leyenda = 'mb-1 text-(length:--text-sm) font-medium text-(--color-ink)'

// Las columnas que muestra el bloque, cada una con «se ve» (todas apagadas: el aviso, porque en el Live la tabla no se dibuja).
function ColumnasEnElLive({
  bloque,
  delCatalogo,
  ocupado,
  acciones,
}: Omit<Props, 'nombre' | 'delCatalogo'> & { delCatalogo: TablaDelCatalogoDelOrigen }) {
  const { columnas, todasOcultas } = columnasDelBloqueEnElLive(bloque, delCatalogo.columnas)
  return (
    <fieldset className="grid min-w-0 gap-1">
      <legend className={leyenda}>Columnas que se ven</legend>
      <ul className="grid grid-cols-[minmax(0,1fr)]">
        {columnas.map((c) => (
          <li key={c.columna} data-columna-en-el-live={c.columna} className="min-w-0">
            <CasillaDelLive
              etiqueta={c.etiqueta}
              visible={c.visible}
              deshabilitada={ocupado}
              alCambiar={(visible) => {
                acciones.columna(c.columna, visible)
              }}
            />
          </li>
        ))}
      </ul>
      {todasOcultas ? <Aviso tono="aviso">{TABLA_OCULTA_EN_EL_LIVE}</Aviso> : null}
    </fieldset>
  )
}

// El grupo «En el Modo Live» de un bloque de tabla: qué columnas se ven, otro título (vacío, el de la tabla) y qué filas se ven (su código y sus filas se
// piden al montar el bloque). La base aplica todo al servir la tabla con el Live encendido (`cotizacion_tabla`).
export function TablaEnElLive({ nombre, bloque, delCatalogo, ocupado, acciones }: Props) {
  return (
    <GrupoDelLive nombre={nombre}>
      {delCatalogo === undefined ? null : (
        <ColumnasEnElLive
          bloque={bloque}
          delCatalogo={delCatalogo}
          ocupado={ocupado}
          acciones={acciones}
        />
      )}
      <Campo
        nombre={`${nombre}-titulo-en-el-live`}
        etiqueta="Título en el Live"
        ayuda="Vacío, el mismo título."
        placeholder={delCatalogo?.nombre ?? bloque.tabla}
        value={bloque.titulo_en_live ?? ''}
        disabled={ocupado}
        onChange={(e) => {
          acciones.titulo(e.target.value)
        }}
      />
      {delCatalogo === undefined ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{SIN_TABLA_DEL_CATALOGO}</p>
      ) : (
        <fieldset className="grid min-w-0 gap-1">
          <legend className={leyenda}>Filas que se ven</legend>
          <FilasEnElLiveDiferido
            nombre={nombre}
            tablaId={delCatalogo.id}
            bloque={bloque}
            columnas={delCatalogo.columnas}
            ocupado={ocupado}
            alCambiar={acciones.filas}
            alQuitarLasQueFaltan={acciones.quitarLasQueFaltan}
          />
        </fieldset>
      )}
    </GrupoDelLive>
  )
}
