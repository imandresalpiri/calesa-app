'use client'

import { Copy } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { TarjetaDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import { avisarError, avisarExito } from '@/shared/ui/toasts'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import { CeldaDeCatalogo, NumeroDeOrden, Pedido } from './celdas-de-la-tabla'
import type { ContextoDeLaHoja } from './contexto-de-la-hoja'
import { precioDeItem, textoDeItem } from './controles-de-item'

type Props = {
  fila: FilaDeLaHoja
  contexto: ContextoDeLaHoja
  // «Proveedor: …» de la última compra, sólo con `repuestos.costos.ver`; nulo, no hay dato.
  proveedor: ReactNode
}

function Dato({
  etiqueta,
  ancho = false,
  children,
}: {
  etiqueta: string
  ancho?: boolean
  children: ReactNode
}) {
  return (
    <div className={`grid min-w-0 content-start gap-1 ${ancho ? '@md:col-span-2' : ''}`}>
      <span className="text-(length:--text-xs) font-medium text-(--color-ink-soft)">
        {etiqueta}
      </span>
      {children}
    </div>
  )
}

function copiar(texto: string) {
  navigator.clipboard.writeText(texto).then(
    () => {
      avisarExito('Tracking copiado.')
    },
    () => {
      avisarError({ codigo: 'inesperado', mensaje: 'No se pudo copiar el tracking.' })
    },
  )
}

// Los datos del pedido del ítem, de dos en dos con su etiqueta arriba: los de la hoja «Pedidos» en su lugar, con las mismas celdas que la tabla (guardan al salir del campo o con Enter; sin
// `repuestos.editar`, el proyecto cerrado o sin red, texto). El tracking se copia con un botón.
export function DatosDelPedido({ fila, contexto, proveedor }: Props) {
  const apoyo = { contexto }
  return (
    <TarjetaDeAjustes titulo="Datos del pedido" densidad="compacta">
      <div className="@container min-w-0" data-datos-del-pedido>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-2 @md:grid-cols-2">
          <Dato etiqueta="Precio">{precioDeItem(fila, contexto)}</Dato>
          <Dato etiqueta="Tracking">
            <div className="flex min-w-0 items-start gap-1">
              <div className="min-w-0 flex-1">{textoDeItem(fila, contexto, 'tracking')}</div>
              {fila.tracking === null || fila.tracking.trim() === '' ? null : (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-11 md:size-9"
                  aria-label="Copiar el tracking"
                  onClick={() => {
                    copiar(fila.tracking ?? '')
                  }}
                >
                  <Copy aria-hidden />
                </Button>
              )}
            </div>
          </Dato>
          <Dato etiqueta="Fecha de pedido">
            <Pedido fila={fila} apoyo={apoyo} />
          </Dato>
          <Dato etiqueta="N.º de orden">
            <NumeroDeOrden fila={fila} apoyo={apoyo} />
          </Dato>
          <Dato etiqueta="Taller">
            <CeldaDeCatalogo
              fila={fila}
              apoyo={apoyo}
              catalogo="taller"
              columna="taller_id"
              campo="tallerId"
              etiqueta="Taller"
            />
          </Dato>
          <Dato etiqueta="Bodega">
            <CeldaDeCatalogo
              fila={fila}
              apoyo={apoyo}
              catalogo="bodega"
              columna="bodega_id"
              campo="bodegaId"
              etiqueta="Bodega"
            />
          </Dato>
          <Dato etiqueta="Vía">
            <CeldaDeCatalogo
              fila={fila}
              apoyo={apoyo}
              catalogo="modo_transporte"
              columna="modo_transporte_id"
              campo="modoTransporteId"
              etiqueta="Vía de transporte"
            />
          </Dato>
          {proveedor === null ? null : <Dato etiqueta="Proveedor">{proveedor}</Dato>}
          <Dato etiqueta="Observaciones" ancho>
            {textoDeItem(fila, contexto, 'notas')}
          </Dato>
        </div>
      </div>
    </TarjetaDeAjustes>
  )
}
