'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useState, type ComponentProps } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import { Confirmar } from '@/shared/ui/confirmar'
import { AVISO_AL_MARCAR_FINAL } from '../../../entities/privada'
import { RUTA_DE_LA_PAPELERA_DE_COTIZACIONES } from '../../../entities/ruta-de-la-papelera'
import { marcarLaFinal, type FalloDeMarcar } from '../hooks/marcar-la-final'
import { useEfectosDeLaFinal } from '../hooks/use-efectos-de-la-final'
import type { ElegidoParaLaFinal } from './ayudas-de-la-final'
import { CuerpoDeMarcar, sePuedeMarcar, type Elegidos } from './cuerpo-de-marcar'

type Props = {
  abierto: boolean
  alCerrar: () => void
  id: string
  numero: number
  // Una privada (glosario: «Cotización privada»): marcarla final la hace pública, y se dice.
  privada: boolean
  // Quien lee sus filas fuera de la página (las tarjetas de una ficha) se entera.
  alHecho?: () => void
  focoAlCerrar: ComponentProps<typeof Confirmar>['focoAlCerrar']
}

const DESCRIPCION = 'Se marca lo guardado: lo que escribiste y no guardaste se pierde.'

// Lo que respondió la base, dicho dentro del diálogo (sin conexión lo dice `Confirmar`). Lo que pide recargar (otra persona la cambió, otra ya es la final,
// no sabemos si entró) ofrece «Recargar»; en ningún caso se marcó nada que no se vea al recargar. Lo de un dato elegido se dice en su campo.
function AvisoDeMarcar(props: { fallo: FalloDeMarcar | null; alRecargar: () => void }) {
  const { fallo, alRecargar } = props
  if (!fallo || fallo.error.causa === 'lead' || fallo.error.causa === 'vehiculo') {
    return null
  }
  const tono = fallo.error.codigo === 'conflicto' || fallo.error.codigo === 'duplicado'
  return (
    <Aviso tono={tono ? 'aviso' : 'peligro'}>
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

// Lo elegido para completar la cotización y lo que se lee con ello.
function useLoElegido(abierto: boolean, id: string) {
  const [elegidos, setElegidos] = useState<Elegidos>({})
  const lectura = useEfectosDeLaFinal(abierto, {
    id,
    ...(elegidos.lead === undefined ? {} : { leadId: elegidos.lead.id }),
    ...(elegidos.vehiculo === undefined ? {} : { vehiculoId: elegidos.vehiculo.id }),
  })
  return {
    elegidos,
    lectura,
    elegir: (cual: keyof Elegidos, elegido: ElegidoParaLaFinal | undefined) => {
      setElegidos((antes) => ({ ...antes, [cual]: elegido }))
    },
    olvidar: () => {
      setElegidos({})
    },
  }
}

const completar = ({ lead, vehiculo }: Elegidos) => ({
  ...(lead === undefined ? {} : { leadId: lead.id }),
  ...(vehiculo === undefined ? {} : { vehiculoId: vehiculo.id }),
})

// La confirmación de «Marcar final», la misma en todos lados: nombra la cotización, dice en frases qué pasará y, si le falta el lead o el vehículo, los elige ahí.
// Mientras actúa no se cierra ni vuelve a enviar. Cuando entra (`marcarLaFinal()` ya cerró la URL y avisó) queda limpio: el de las filas es uno por pantalla y no se
// desmonta. Cuando no entra, sigue abierto con el motivo.
export function ConfirmarMarcarFinal(props: Props) {
  const { abierto, alCerrar, id, numero, privada, alHecho, focoAlCerrar } = props
  const router = useRouter()
  const [enCurso, setEnCurso] = useState(false)
  const [fallo, setFallo] = useState<FalloDeMarcar | null>(null)
  const { elegidos, lectura, elegir, olvidar } = useLoElegido(abierto, id)

  function cerrar() {
    setFallo(null)
    olvidar()
    alCerrar()
  }

  async function confirmar() {
    setFallo(null)
    setEnCurso(true)
    const noEntro = await marcarLaFinal({
      id,
      numero,
      completar: completar(elegidos),
      cerrar: alCerrar,
      verLaPapelera: () => {
        router.push(RUTA_DE_LA_PAPELERA_DE_COTIZACIONES as Route)
      },
    })
    setEnCurso(false)
    if (noEntro === null) {
      olvidar()
      alHecho?.()
      return
    }
    setFallo(noEntro)
  }

  return (
    <Confirmar
      abierto={abierto}
      alCerrar={cerrar}
      alConfirmar={confirmar}
      titulo={`Marcar como final la cotización n.º ${String(numero)}`}
      descripcion={privada ? `${DESCRIPCION} ${AVISO_AL_MARCAR_FINAL}` : DESCRIPCION}
      etiquetaConfirmar={enCurso ? 'Marcando…' : 'Marcar final'}
      enCurso={enCurso}
      deshabilitado={fallo?.recargar === true || lectura.leyendo || !sePuedeMarcar(lectura.efectos)}
      focoAlCerrar={focoAlCerrar}
    >
      <CuerpoDeMarcar
        lectura={lectura}
        elegidos={elegidos}
        rechazo={fallo?.error ?? null}
        alElegir={(cual, elegido) => {
          setFallo(null)
          elegir(cual, elegido)
        }}
      />
      <AvisoDeMarcar
        fallo={fallo}
        alRecargar={() => {
          router.refresh()
          cerrar()
        }}
      />
    </Confirmar>
  )
}
