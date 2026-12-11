'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { formatearNumero, formatearPorcentaje } from '@/shared/lib/formato'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import type { SnapshotDelCotizador } from '../../../entities/cotizador/snapshot'

type Props = {
  abierto: boolean
  alCerrar: () => void
  snapshot: SnapshotDelCotizador
  moneda: string
}

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-(length:--text-xs) text-(--color-ink-faint)">{nombre}</dt>
      <dd>{children}</dd>
    </div>
  )
}

// «Configuración con que se calculó» (`?panel=configuracion-usada`): el snapshot congelado de la cotización, entero. Cambiar la fórmula en Configuración no lo toca.
export function ModalDeConfiguracionUsada({ abierto, alCerrar, snapshot, moneda }: Props) {
  const { locale, zonaHoraria } = useRegional()
  const { config } = snapshot
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Configuración con que se calculó"
      descripcion="Se congeló al crear la cotización: cambiar la fórmula no la modifica."
      pie={
        <Button variant="outline" onClick={alCerrar}>
          Cerrar
        </Button>
      }
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-(length:--text-sm)">
        <Dato nombre="Factor importado">
          {formatearNumero(Number(config.factor_importado), { locale, decimales: 4 })}
        </Dato>
        <Dato nombre="Recargo local">
          {formatearPorcentaje(Number(config.recargo_local), { locale, decimales: 2 })}
        </Dato>
        <Dato nombre="Redondeo">
          <Monto valor={Number(config.redondeo)} moneda={moneda} />
        </Dato>
        <Dato nombre="Vigente desde">
          {formatearFecha(config.vigente_desde, { zona: zonaHoraria })}
        </Dato>
      </dl>
    </Modal>
  )
}
