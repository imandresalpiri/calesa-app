'use client'

import { textoDelTope } from '@/shared/lib/conteo'
import { AvisoDeTope } from '@/shared/ui/aviso-de-tope'
import { EstadoVacio } from '@/shared/ui/estados'
import { UnaSolaVista } from '@/shared/ui/lista'
import { TOPE_DE_COMPRAS, type FilaDeCompra } from '../../../entities/compras/compra'
import type { AccionesDeLaCompra } from './acciones-de-compra'
import { TablaDeCompras } from './tabla-de-compras'
import { TarjetasDeCompras } from './tarjetas-de-compras'

type Props = AccionesDeLaCompra & {
  filas: readonly FilaDeCompra[]
  hayMas: boolean
}

const ETIQUETA = 'Compras del proyecto'

// Las compras de un proyecto, de la más reciente a la más vieja, en una sola vista: la tabla desde 768 px y las tarjetas debajo. Sin suma: el resultado del proyecto es el margen, que
// da la base. Tope de 200 + 1 (`AvisoDeTope`, sin total exacto).
export function ListaDeCompras({ filas, hayMas, alEditar, alEliminar }: Props) {
  if (filas.length === 0) {
    return <EstadoVacio titulo="Todavía no hay compras en este proyecto." compacto />
  }
  return (
    <div className="grid gap-2">
      <UnaSolaVista
        tabla={() => (
          <TablaDeCompras
            filas={filas}
            etiqueta={ETIQUETA}
            alEditar={alEditar}
            alEliminar={alEliminar}
          />
        )}
        tarjetas={() => (
          <TarjetasDeCompras
            filas={filas}
            etiqueta={ETIQUETA}
            alEditar={alEditar}
            alEliminar={alEliminar}
          />
        )}
      />
      {hayMas ? (
        <AvisoDeTope
          texto={textoDelTope(TOPE_DE_COMPRAS, { sustantivo: 'compras', articulo: 'las' })}
        />
      ) : null}
    </div>
  )
}
