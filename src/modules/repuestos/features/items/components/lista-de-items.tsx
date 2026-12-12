'use client'

import { EstadoSinResultados } from '@/shared/ui/estados'
import { ListaConPie, UnaSolaVista } from '@/shared/ui/lista'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { TEXTO_SIN_RESULTADOS, type FilaDeLaHoja } from '../../../entities/items/hoja'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'
import { HojaVacia } from './avisos-de-la-hoja'
import { TablaDeItems } from './tabla-de-items'
import { TarjetasDeItems } from './tarjetas-de-items'

type Props = {
  filas: readonly FilaDeLaHoja[]
  // Hay repuestos en la hoja (aunque los filtros no dejen ninguno): distingue el vacío de primera vez del vacío por filtro.
  hayFilas: boolean
  vista: VistaDeLista
  apoyo: ApoyoDeLaLista
  alLimpiar: () => void
  // «Agregar repuesto» del vacío de primera vez; nulo sin permiso, con el proyecto cerrado o la hoja llena.
  alAgregar: (() => void) | null
}

// Los repuestos del proyecto en una sola vista (la tabla desde 768 px si así se eligió; por debajo, tarjetas) o el estado que toca: el vacío de primera vez, con «Agregar repuesto», o «Ningún
// repuesto con estos filtros», con «Quitar filtros».
export function ListaDeItems({ filas, hayFilas, vista, apoyo, alLimpiar, alAgregar }: Props) {
  if (filas.length === 0) {
    return hayFilas ? (
      <EstadoSinResultados
        alLimpiar={alLimpiar}
        etiquetaDeLimpiar="Quitar filtros"
        descripcion={TEXTO_SIN_RESULTADOS}
      />
    ) : (
      <HojaVacia alAgregar={alAgregar} />
    )
  }
  return (
    <ListaConPie>
      <UnaSolaVista
        preferida={vista}
        tabla={() => <TablaDeItems filas={filas} apoyo={apoyo} />}
        tarjetas={() => <TarjetasDeItems filas={filas} apoyo={apoyo} />}
      />
    </ListaConPie>
  )
}
