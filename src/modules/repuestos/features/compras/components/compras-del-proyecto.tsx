'use client'

import { PlusIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import type { FilaDeCompra } from '../../../entities/compras/compra'
import type { MargenDelProyecto as Margen } from '../../../entities/compras/margen'
import { motivoParaNoEscribirCompras } from '../../../entities/compras/acciones'
import { useEliminarCompra } from '../hooks/use-eliminar-compra'
import { usePanelDeCompra } from '../hooks/use-panel-de-compra'
import type { ItemParaCompra, MonedaParaCompra } from './campos-de-compra'
import { ListaDeCompras } from './lista-de-compras'
import { MargenDelProyecto } from './margen-del-proyecto'
import { PanelDeCompra } from './panel-de-compra'

type Props = {
  filas: readonly FilaDeCompra[]
  hayMas: boolean
  // Lo da la base (`repuestos_proyecto_margen`): por moneda, nunca armado acá.
  margen: Margen
  proyectoId: string
  items: readonly ItemParaCompra[]
  monedas: readonly MonedaParaCompra[]
  // Lo calcula el servidor con `puede()`; apagar es comodidad: la action y la base lo vuelven a exigir.
  puedeEditarCostos: boolean
  cerrado: boolean
}

const ID_DEL_MOTIVO = 'compras-motivo-apagado'

// Las compras de un proyecto: arriba «Registrar compra» (también con la lista vacía), apagado con su motivo al lado si no se puede escribir, y a la derecha lo comprado y el margen por moneda;
// debajo, la tabla (o las tarjetas). «Editar» y «Eliminar» (con «Deshacer») van en el «⋯» de la fila, sólo si se puede. El formulario vive en la URL y su código se pide al abrirlo.
export function ComprasDelProyecto({
  filas,
  hayMas,
  margen,
  proyectoId,
  items,
  monedas,
  puedeEditarCostos,
  cerrado,
}: Props) {
  const motivo = motivoParaNoEscribirCompras({ puedeEditarCostos, cerrado })
  const panel = usePanelDeCompra(filas, motivo)
  const borrado = useEliminarCompra(proyectoId)
  const puede = motivo === null
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Button
            disabled={!puede}
            aria-describedby={puede ? undefined : ID_DEL_MOTIVO}
            onClick={panel.abrirNueva}
          >
            <PlusIcon aria-hidden data-icon="inline-start" />
            Registrar compra
          </Button>
          {motivo ? (
            <p id={ID_DEL_MOTIVO} className="text-(length:--text-sm) text-(--color-ink-soft)">
              {motivo}
            </p>
          ) : null}
        </div>
        <MargenDelProyecto margen={margen} />
      </div>
      <ListaDeCompras
        filas={filas}
        hayMas={hayMas}
        alEditar={
          puede
            ? (compra) => {
                panel.abrirEdicion(compra.id)
              }
            : null
        }
        alEliminar={
          puede
            ? (compra) => {
                void borrado.eliminar(compra)
              }
            : null
        }
      />
      <PanelDeCompra panel={panel} proyectoId={proyectoId} items={items} monedas={monedas} />
    </div>
  )
}
