'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useId, useState, type ComponentProps } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import { Button } from '@/shared/ui/button'
import { Confirmar } from '@/shared/ui/confirmar'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { frasesDeQuitar } from '../../../entities/final/efectos'
import { MOTIVO_MAXIMO_DE_QUITAR } from '../../../entities/final/quitar'
import { rutaDeLaCotizacion } from '../../../entities/ruta-de-la-hoja'
import { RUTA_DE_LA_PAPELERA_DE_COTIZACIONES } from '../../../entities/ruta-de-la-papelera'
import { quitarLaFinal, type FalloDeQuitar } from '../hooks/quitar-la-final'
import { useEfectosDeLaFinal } from '../hooks/use-efectos-de-la-final'
import { LoQuePasara } from './lo-que-pasara'

type Props = {
  abierto: boolean
  alCerrar: () => void
  id: string
  numero: number
  // La versión que se ve (el texto de la base).
  actualizadoEn: string
  // Quien lee sus filas fuera de la página (las tarjetas de una ficha) se entera.
  alHecho?: () => void
  focoAlCerrar: ComponentProps<typeof Confirmar>['focoAlCerrar']
}

function AvisoDeQuitar({
  id,
  fallo,
  alRecargar,
}: {
  id: string
  fallo: FalloDeQuitar | null
  alRecargar: () => void
}) {
  if (fallo === null) {
    return null
  }
  if (fallo.error.codigo === 'conflicto') {
    return (
      <AvisoDeConflicto
        mensaje={fallo.error.mensaje}
        hrefVer={rutaDeLaCotizacion(id)}
        alRecargar={alRecargar}
        detalle="No se quitó nada. Recarga para ver su versión."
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

function CampoDelMotivo(props: {
  motivo: string
  apagado: boolean
  alCambiar: (motivo: string) => void
}) {
  const id = useId()
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Motivo</Label>
      <Textarea
        id={id}
        value={props.motivo}
        maxLength={MOTIVO_MAXIMO_DE_QUITAR}
        required
        disabled={props.apagado}
        onChange={(evento) => {
          props.alCambiar(evento.target.value)
        }}
      />
    </div>
  )
}

// La confirmación de «Quitar final…», la misma en todos lados: nombra la cotización, lista lo que se deshace y pide el motivo. Mientras actúa no se cierra; si no
// entra, sigue abierta con el motivo escrito; si entra, queda limpia (la de las filas es una por pantalla y no se desmonta).
export function ConfirmarQuitarFinal(props: Props) {
  const { abierto, alCerrar, id, numero, actualizadoEn, alHecho, focoAlCerrar } = props
  const router = useRouter()
  const [motivo, setMotivo] = useState('')
  const [enCurso, setEnCurso] = useState(false)
  const [fallo, setFallo] = useState<FalloDeQuitar | null>(null)
  const { efectos, error, leyendo, reintentar } = useEfectosDeLaFinal(abierto, { id })

  function cerrar() {
    setFallo(null)
    setMotivo('')
    alCerrar()
  }

  async function confirmar() {
    setFallo(null)
    setEnCurso(true)
    const noEntro = await quitarLaFinal({
      id,
      numero,
      actualizadoEn,
      motivo: motivo.trim(),
      cerrar: alCerrar,
      verLaPapelera: () => {
        router.push(RUTA_DE_LA_PAPELERA_DE_COTIZACIONES as Route)
      },
    })
    setEnCurso(false)
    if (noEntro === null) {
      setMotivo('')
      alHecho?.()
      return
    }
    setFallo(noEntro)
  }

  const yaNoEsFinal = efectos?.clase === 'preventa'
  return (
    <Confirmar
      abierto={abierto}
      alCerrar={cerrar}
      alConfirmar={confirmar}
      titulo={`Quitar la final a la cotización n.º ${String(numero)}`}
      descripcion="Se deshace lo que hizo marcarla."
      etiquetaConfirmar={enCurso ? 'Quitando…' : 'Quitar final'}
      enCurso={enCurso}
      deshabilitado={
        fallo?.recargar === true || leyendo || efectos?.clase !== 'final' || motivo.trim() === ''
      }
      focoAlCerrar={focoAlCerrar}
    >
      {yaNoEsFinal ? (
        <Aviso tono="aviso">Esta cotización ya no es la final. Recarga para verla.</Aviso>
      ) : (
        <LoQuePasara
          titulo="Lo que se deshace"
          frases={efectos === null ? null : frasesDeQuitar(efectos)}
          error={error}
          alReintentar={reintentar}
        />
      )}
      <CampoDelMotivo motivo={motivo} apagado={enCurso} alCambiar={setMotivo} />
      <AvisoDeQuitar
        id={id}
        fallo={fallo}
        alRecargar={() => {
          router.refresh()
          alHecho?.()
          cerrar()
        }}
      />
    </Confirmar>
  )
}
