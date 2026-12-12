import type { ReactNode } from 'react'

// Lo que la cabecera de `/repuestos/[id]` dice del vehículo cuando no es uno que se ve (el que se ve lo dibuja `vehiculos` y lo compone `src/app`): el proyecto externo,
// con lo escrito a mano, y el vehículo que quien mira no ve (D49: no existe, está en la papelera o no se ve se dicen igual). Del mismo alto y la misma sangría que el
// bloque del vehículo (`<VehiculoEnLaCabecera>`), sin enlace. `children`: las líneas del proyecto (el vencimiento AP). De servidor: no suman JS.

export const TEXTO_DE_PROYECTO_EXTERNO = 'Proyecto externo · sin vehículo'
export const TEXTO_DE_VEHICULO_QUE_NO_SE_VE = 'Vehículo que no puedes ver'

const BLOQUE =
  'grid min-h-full min-w-0 flex-1 content-center gap-0.5 p-3 text-(length:--text-sm) leading-5'

export function ProyectoExterno({
  etiqueta,
  vin,
  children,
}: {
  etiqueta: string | null
  vin: string | null
  children?: ReactNode
}) {
  return (
    <div data-proyecto-externo className={BLOQUE}>
      <span className="truncate font-medium" title={TEXTO_DE_PROYECTO_EXTERNO}>
        {TEXTO_DE_PROYECTO_EXTERNO}
      </span>
      {etiqueta ? (
        <span className="truncate" title={etiqueta}>
          {etiqueta}
        </span>
      ) : null}
      {vin ? (
        <span className="truncate text-(--color-ink-soft) tabular-nums select-text" title={vin}>
          VIN {vin}
        </span>
      ) : null}
      {children}
    </div>
  )
}

export function VehiculoQueNoSeVe({ children }: { children?: ReactNode }) {
  return (
    <div className={BLOQUE}>
      <span className="text-(--color-ink-soft)">{TEXTO_DE_VEHICULO_QUE_NO_SE_VE}</span>
      {children}
    </div>
  )
}
