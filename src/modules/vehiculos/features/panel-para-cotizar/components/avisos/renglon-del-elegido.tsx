'use client'

import { AccionDelAviso } from './accion-del-aviso'

// El renglón «No se puede usar» del modal de los avisos: el vehículo que pide la URL de una guardada no se puede usar, y la salida es elegir otro
// (el panel del vehículo, sin lista elegida).
export function RenglonDelElegido({
  sinRed,
  alElegirOtro,
}: {
  sinRed: string | null
  alElegirOtro: () => void
}) {
  return (
    <li data-aviso="no-se-puede-usar" className="grid min-w-0 gap-2">
      <h3 className="font-semibold text-(--color-peligro-ink)">No se puede usar</h3>
      <p>No se puede usar ese vehículo.</p>
      <div className="flex flex-wrap gap-2">
        <AccionDelAviso
          accion="elegir_otro"
          hacer={{ laGanamos: null, noLaGanamos: alElegirOtro, elegirOtro: alElegirOtro }}
          sinRed={sinRed}
          enviando={false}
        />
      </div>
    </li>
  )
}
