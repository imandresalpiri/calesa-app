'use client'

import { RefreshCwIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import type { DatosDelAviso } from '../../../entities/subasta-cerrada'
import {
  CLASE_DE_BOTON,
  FalloDelRefresco,
  PedirElToque,
} from '../../subasta/components/pasos-del-refresco'
import { useRefrescoDelAviso } from '../hooks/use-refresco-del-aviso'

export { CLASE_DE_BOTON }

function textoDelBoton(consultando: boolean, actualizando: boolean): string {
  if (consultando) return 'Consultando…'
  return actualizando ? 'Actualizando…' : 'Refrescar la subasta'
}

// «Refrescar la subasta» del aviso, con sus pasos en el mismo lugar: el toque que pide confirmar (gasta cuota), la consulta, el fallo y el «sigue cerrada» si
// la consulta no la trajo viva. `sinRed`: el id del motivo que la apaga sin conexión; null con red.
export function RefrescarDelAviso({
  datos,
  sinRed = null,
}: {
  datos: DatosDelAviso
  sinRed?: string | null
}) {
  const { fase, actualizando, pedir, cancelar, consultar } = useRefrescoDelAviso(datos)
  const ocupado = fase.tipo === 'consultando' || actualizando
  return (
    <>
      {fase.tipo === 'confirmando' ? (
        <PedirElToque
          pregunta="¿Refrescar la subasta ahora?"
          si="Sí, refrescar"
          alConfirmar={() => void consultar()}
          alCancelar={cancelar}
        />
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={CLASE_DE_BOTON}
          disabled={ocupado || sinRed !== null}
          aria-describedby={sinRed ?? undefined}
          onClick={pedir}
        >
          <RefreshCwIcon
            aria-hidden
            className={ocupado ? 'animate-spin motion-reduce:animate-none' : undefined}
          />
          {textoDelBoton(fase.tipo === 'consultando', actualizando)}
        </Button>
      )}
      {fase.tipo === 'consultada' && !actualizando ? (
        <p className="basis-full" role="status">
          Consultada: la subasta sigue cerrada.
        </p>
      ) : null}
      {fase.tipo === 'fallo' ? (
        <FalloDelRefresco
          fallo={fase.fallo}
          puedeConfigurar={datos.puedeConfigurar}
          alReintentar={() => void consultar()}
        />
      ) : null}
    </>
  )
}
