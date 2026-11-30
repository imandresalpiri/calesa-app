'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { Button } from '@/shared/ui/button'
import { salirSinPerder } from '@/shared/ui/salida-con-cambios'
import { CONSULTAR_GASTA_CUOTA } from '../../../entities/subasta-cerrada'
import type { ResultadoDelRefresco } from '../hooks/use-refresco-de-subasta'
import { RUTA_DE_INTEGRACIONES } from '../ruta'

export const CLASE_DE_BOTON = 'min-h-11 md:min-h-8'
// «Actualizar datos del vehículo» sin texto: el alto del botón de compartir que tiene al lado (44 px en el celular).
export const CLASE_DEL_ICONO = 'size-[44px] shrink-0 md:size-8'

type Fallo = Extract<ResultadoDelRefresco, { ok: false }>

// Los pasos de un refresco de apibara en el mismo lugar: el toque que pide confirmar (consultar gasta cuota; también en el popover de
// «Actualizar datos del vehículo» de compartir una cotización) y el fallo con su salida («Refrescar la subasta» del aviso de la hoja). Cada uno dice
// su pregunta y su sí.
export function PedirElToque({
  pregunta,
  si,
  alConfirmar,
  alCancelar,
}: {
  pregunta: string
  si: string
  alConfirmar: () => void
  alCancelar: () => void
}) {
  return (
    <div className="flex basis-full flex-col gap-2" role="group" aria-label="Antes de consultar">
      <p>
        {CONSULTAR_GASTA_CUOTA} {pregunta}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className={CLASE_DE_BOTON} onClick={alConfirmar}>
          {si}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={CLASE_DE_BOTON}
          onClick={alCancelar}
        >
          No, volver
        </Button>
      </div>
    </div>
  )
}

// El fallo con su motivo: «Reintentar» si es del momento; «Ir a Integraciones» si lo frena la clave o la cuota y quien mira puede configurarlas.
export function FalloDelRefresco(props: {
  fallo: Fallo
  puedeConfigurar: boolean
  alReintentar: () => void
}) {
  const { fallo, puedeConfigurar, alReintentar } = props
  const router = useRouter()
  return (
    <div className="flex basis-full flex-col gap-2" role="alert">
      <p>{fallo.mensaje}</p>
      <div className="flex flex-wrap gap-2">
        {fallo.reintentable ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={CLASE_DE_BOTON}
            onClick={alReintentar}
          >
            Reintentar
          </Button>
        ) : null}
        {fallo.revisarIntegracion && puedeConfigurar ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={CLASE_DE_BOTON}
            onClick={() => {
              salirSinPerder(() => {
                router.push(RUTA_DE_INTEGRACIONES as Route)
              })
            }}
          >
            Ir a Integraciones
          </Button>
        ) : null}
      </div>
    </div>
  )
}
