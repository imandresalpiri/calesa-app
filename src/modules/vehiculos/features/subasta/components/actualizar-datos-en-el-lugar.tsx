'use client'

import { RefreshCwIcon } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/shared/ui/button'
import { useRefrescoEnElLugar, type EntradaDelRefresco } from '../hooks/use-refresco-en-el-lugar'
import { CLASE_DE_BOTON, FalloDelRefresco, PedirElToque } from './pasos-del-refresco'

type Props = {
  datos: EntradaDelRefresco
  // Por qué no se puede ahora (sin conexión); null si se puede.
  motivo: string | null
  // Se escribió (o hubo un conflicto): quien lo monta vuelve a leer lo que muestra.
  alActualizar: () => void
}

// «Actualizar datos del vehículo» (docs/GLOSARIO.md) en el mismo lugar, sin abrir otro modal (va dentro de «Compartir la cotización»): pide el
// toque (consultar a apibara gasta cuota), consulta, escribe con la misma action que «Refrescar la subasta» y avisa para volver a leer. El fallo
// dice su salida: «Reintentar» si es del momento, «Ir a Integraciones» a quien puede si lo frena la clave o la cuota.
export function ActualizarDatosEnElLugar({ datos, motivo, alActualizar }: Props) {
  const idDelMotivo = useId()
  const { fase, pedir, cancelar, consultar } = useRefrescoEnElLugar(datos, alActualizar)
  const consultando = fase.tipo === 'consultando'
  if (fase.tipo === 'confirmando') {
    return (
      <PedirElToque
        pregunta="¿Actualizar ahora?"
        si="Sí, actualizar"
        alConfirmar={() => void consultar()}
        alCancelar={cancelar}
      />
    )
  }
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={CLASE_DE_BOTON}
        disabled={consultando || motivo !== null}
        aria-describedby={motivo === null ? undefined : idDelMotivo}
        onClick={pedir}
      >
        <RefreshCwIcon
          aria-hidden
          className={consultando ? 'animate-spin motion-reduce:animate-none' : undefined}
        />
        {consultando ? 'Consultando…' : 'Actualizar datos del vehículo'}
      </Button>
      {motivo === null ? null : (
        <span id={idDelMotivo} className="text-(length:--text-sm) text-(--color-ink-faint)">
          {motivo}
        </span>
      )}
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
