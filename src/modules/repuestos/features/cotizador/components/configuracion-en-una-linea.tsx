'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { formatearNumero, formatearPorcentaje } from '@/shared/lib/formato'
import { Button } from '@/shared/ui/button'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { PANEL_CONFIGURACION_USADA } from '../../../entities/cotizador/paneles'
import type { CotizacionLeida } from '../../../entities/cotizador/hoja-de-lectura'
import { ModalDeConfiguracionUsadaDiferido } from './diferidos'

// La configuración con que se calculó la cotización, en una línea («Factor × 1,15 · recargo local 4 % · redondeo 1 · vigente desde el 3 dic 2026») y «Ver detalle»,
// que abre su modal con su URL. Sin un snapshot válido (las viejas quedaron anuladas) dice que no tiene configuración. Alto de una línea: sin snapshot o con él, la
// franja mide lo mismo.
export function ConfiguracionEnUnaLinea({ cotizacion }: { cotizacion: CotizacionLeida }) {
  const { locale, zonaHoraria } = useRegional()
  const panel = usePanelPorUrl(PANEL_CONFIGURACION_USADA)
  const montada = useAbiertoAlgunaVez(panel.abierto)
  if (!cotizacion.snapshot.ok) {
    return (
      <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
        {cotizacion.estado === 'borrador'
          ? 'Esta cotización no tiene una configuración válida: anúlala y crea otra.'
          : 'Esta cotización no tiene una configuración válida.'}
      </p>
    )
  }
  const { snapshot } = cotizacion.snapshot
  const { config } = snapshot
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 text-(length:--text-sm)">
      <p data-configuracion-usada="" className="min-w-0 text-(--color-ink-soft)">
        Factor × {formatearNumero(Number(config.factor_importado), { locale, decimales: 4 })}
        {' · '}recargo local{' '}
        {formatearPorcentaje(Number(config.recargo_local), { locale, decimales: 2 })}
        {' · '}redondeo <Monto valor={Number(config.redondeo)} moneda={cotizacion.moneda} />
        {' · '}vigente desde el {formatearFecha(config.vigente_desde, { zona: zonaHoraria })}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 md:min-h-7"
        onClick={() => {
          panel.abrir()
        }}
      >
        Ver detalle
      </Button>
      {montada ? (
        <ModalDeConfiguracionUsadaDiferido
          abierto={panel.abierto}
          alCerrar={panel.cerrar}
          snapshot={snapshot}
          moneda={cotizacion.moneda}
        />
      ) : null}
    </div>
  )
}
