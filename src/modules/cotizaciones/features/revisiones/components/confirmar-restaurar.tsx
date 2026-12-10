'use client'

import { useRouter } from 'next/navigation'
import { useState, type ComponentProps } from 'react'
import { formatearFechaHora } from '@/shared/lib/fechas'
import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import { Button } from '@/shared/ui/button'
import { Confirmar } from '@/shared/ui/confirmar'
import { useRegional } from '@/shared/ui/regional'
import { quedaIgual, type EfectosDeRestaurar } from '../../../entities/restaurar-revision'
import { rutaDeLaCotizacion } from '../../../entities/ruta-de-la-hoja'
import { restaurarLaRevision, type FalloDeRestaurar } from '../hooks/restaurar-la-revision'
import { useEfectosDeRestaurar } from '../hooks/use-efectos-de-restaurar'
import { LoQueCambia } from './lo-que-cambia'

type Props = {
  abierto: boolean
  // «Cancelar» y las salidas sin hacer nada.
  alCerrar: () => void
  // Cierra tras restaurar.
  alRestaurada: () => void
  // Quien lee sus revisiones fuera de la página (el resumen) las vuelve a leer, también al deshacer.
  alCambiar: () => void
  cotizacionId: string
  numero: number
  revision: number
  focoAlCerrar?: ComponentProps<typeof Confirmar>['focoAlCerrar']
}

const PIERDE = 'Lo que escribiste y no guardaste se pierde.'

function AvisoDeRestaurar({
  cotizacionId,
  fallo,
  alRecargar,
}: {
  cotizacionId: string
  fallo: FalloDeRestaurar | null
  alRecargar: () => void
}) {
  if (fallo === null) {
    return null
  }
  if (fallo.error.codigo === 'conflicto') {
    return (
      <AvisoDeConflicto
        mensaje={fallo.error.mensaje}
        hrefVer={rutaDeLaCotizacion(cotizacionId)}
        alRecargar={alRecargar}
        detalle="No se restauró nada. Recarga para ver su versión."
      />
    )
  }
  return (
    <Aviso tono="peligro">
      <p>{fallo.error.mensaje}</p>
      {fallo.recargar ? (
        <Button
          variant="outline"
          size="sm"
          className="mt-2 min-h-11 md:min-h-7"
          onClick={alRecargar}
        >
          Recargar
        </Button>
      ) : null}
    </Aviso>
  )
}

// Mientras lee, el hueco reservado; si no se pudo, por qué (y «Reintentar» si volver a leer puede servir).
function LoAnunciado({
  efectos,
  error,
  alReintentar,
}: {
  efectos: EfectosDeRestaurar | null
  error: { mensaje: string; causa?: string } | null
  alReintentar: () => void
}) {
  if (error !== null) {
    return (
      <Aviso tono="peligro">
        <p>{error.mensaje}</p>
        {error.causa === undefined ? (
          <Button
            variant="outline"
            size="sm"
            className="mt-2 min-h-11 md:min-h-7"
            onClick={alReintentar}
          >
            Reintentar
          </Button>
        ) : null}
      </Aviso>
    )
  }
  if (efectos === null) {
    return <p className="min-h-24 text-(length:--text-sm) text-(--color-ink-soft)">Leyendo…</p>
  }
  if (quedaIgual(efectos)) {
    return (
      <p className="min-h-24 text-(length:--text-sm)">
        La cotización ya está así: no hay qué restaurar.
      </p>
    )
  }
  return <LoQueCambia efectos={efectos} />
}

// La confirmación de «Restaurar esta…»: dice lo que cambiaría y crea una revisión nueva. Mientras actúa no se cierra; si no entra, sigue abierta y lo dice.
export function ConfirmarRestaurar(props: Props) {
  const { abierto, alCerrar, cotizacionId, numero, revision, focoAlCerrar } = props
  const router = useRouter()
  const { zonaHoraria } = useRegional()
  const [enCurso, setEnCurso] = useState(false)
  const [fallo, setFallo] = useState<FalloDeRestaurar | null>(null)
  const { efectos, error, reintentar } = useEfectosDeRestaurar(abierto, cotizacionId, revision)

  function cerrar() {
    setFallo(null)
    alCerrar()
  }

  async function confirmar() {
    if (efectos === null) {
      return
    }
    setFallo(null)
    setEnCurso(true)
    const noEntro = await restaurarLaRevision({
      cotizacionId,
      revision,
      anunciado: efectos,
      cerrar: props.alRestaurada,
      alCambiar: props.alCambiar,
    })
    setFallo(noEntro)
    setEnCurso(false)
  }

  const entonces =
    efectos === null
      ? 'en esa revisión'
      : `el ${formatearFechaHora(efectos.creadaEn, { zona: zonaHoraria })}`
  return (
    <Confirmar
      abierto={abierto}
      alCerrar={cerrar}
      alConfirmar={confirmar}
      titulo={`Restaurar la cotización n.º ${String(numero)}`}
      descripcion={`Vuelve a como quedó ${entonces}. ${PIERDE}`}
      etiquetaConfirmar={enCurso ? 'Restaurando…' : 'Restaurar'}
      enCurso={enCurso}
      deshabilitado={fallo?.recargar === true || efectos === null || quedaIgual(efectos)}
      focoAlCerrar={focoAlCerrar}
    >
      <LoAnunciado efectos={efectos} error={error} alReintentar={reintentar} />
      <AvisoDeRestaurar
        cotizacionId={cotizacionId}
        fallo={fallo}
        alRecargar={() => {
          router.refresh()
          props.alCambiar()
          cerrar()
        }}
      />
    </Confirmar>
  )
}
