'use client'

import { TriangleAlertIcon, WifiOffIcon } from 'lucide-react'
import { ActualizarDatosEnElLugar, type EntradaDelRefresco } from '@/modules/vehiculos/client'
import { Button } from '@/shared/ui/button'
import type {
  AccionDeCompartir,
  AvisoDeCompartir,
  ClaveDelAviso,
} from '../../../../entities/tarjeta/compartir/avisos-de-compartir'
import {
  MOTIVO_SIN_RED,
  MOTIVO_SIN_RED_CAYO_A_IMAGEN,
} from '../../../../entities/tarjeta/compartir/motivos-del-boton'
import { ID_DEL_BOTON } from './boton-de-compartir'

type Props = {
  aviso: AvisoDeCompartir | null
  enLinea: boolean
  // La vista por defecto era el PDF y, sin red, abrió en la imagen: el aviso sin red lo dice.
  cayoAImagen: boolean
  // Con qué se actualizan los datos del vehículo en el lugar (nulo si no se ofrece).
  paraActualizar: EntradaDelRefresco | null
  alDescartar: (clave: ClaveDelAviso) => void
  alUsarLaTarjeta: () => void
  alActualizar: () => void
}

const CAJA = 'flex min-w-0 items-start gap-2 rounded-(--radius-md) px-3 py-2'
const BOTON = 'min-h-11 md:min-h-8'

const ID_DEL_HUECO = 'compartir-cotizacion-aviso'

// Tras «Compartir igual», el foco va al botón único (el aviso que se descarta deja de existir); si todavía está apagado (no se enfoca), al hueco.
function enfocarElBoton() {
  requestAnimationFrame(() => {
    const boton = document.getElementById(ID_DEL_BOTON)
    const destino =
      boton === null || boton.hasAttribute('disabled')
        ? document.getElementById(ID_DEL_HUECO)
        : boton
    destino?.focus()
  })
}

function Accion({
  accion,
  aviso,
  ...props
}: Omit<Props, 'aviso' | 'enLinea' | 'cayoAImagen'> & {
  accion: AccionDeCompartir
  aviso: AvisoDeCompartir
}) {
  if (accion.tipo === 'actualizar_datos') {
    if (props.paraActualizar === null) return null
    return (
      <ActualizarDatosEnElLugar
        datos={props.paraActualizar}
        motivo={null}
        alActualizar={props.alActualizar}
      />
    )
  }
  const alHacer =
    accion.tipo === 'usar_la_tarjeta'
      ? props.alUsarLaTarjeta
      : () => {
          props.alDescartar(aviso.clave)
          enfocarElBoton()
        }
  return (
    <Button type="button" variant="outline" size="sm" className={BOTON} onClick={alHacer}>
      {accion.etiqueta}
    </Button>
  )
}

// Los avisos de «Compartir la cotización»: no ocupan un lugar propio arriba (sería un hueco vacío cuando no hay nada) sino que van sobre el borde
// de arriba de la caja de la vista, que ya tiene alto fijo (que aparezca o se descarte uno no mueve nada). Siempre presente, para el foco y el
// anuncio. Sin conexión lo dice primero; si no, el aviso que toca, de a uno, con sus acciones. Avisa y deja compartir: el botón único nunca se
// apaga por un aviso. Su padre es `relative` y es la caja de la vista.
export function AvisoDeCompartir(props: Props) {
  const { aviso, enLinea } = props
  return (
    <div
      id={ID_DEL_HUECO}
      tabIndex={-1}
      className="pointer-events-none absolute inset-x-2 top-2 z-10 grid min-w-0 content-start shadow-sm outline-none *:pointer-events-auto"
      data-aviso-de-compartir
    >
      {!enLinea ? (
        <p role="status" className={`${CAJA} bg-(--color-aviso-soft) text-(--color-aviso-ink)`}>
          <WifiOffIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {props.cayoAImagen ? MOTIVO_SIN_RED_CAYO_A_IMAGEN : MOTIVO_SIN_RED}
        </p>
      ) : aviso === null ? (
        <p role="status" className="sr-only" />
      ) : (
        <div
          className={`${CAJA} flex-wrap bg-(--color-aviso-soft) text-(--color-aviso-ink) md:flex-nowrap`}
        >
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p role="status" className="min-w-0 flex-1 text-(length:--text-sm)">
            {aviso.texto}
          </p>
          <div className="flex basis-full flex-wrap items-center gap-2 md:basis-auto">
            {aviso.acciones.map((accion) => (
              <Accion
                key={accion.tipo}
                accion={accion}
                aviso={aviso}
                paraActualizar={props.paraActualizar}
                alDescartar={props.alDescartar}
                alUsarLaTarjeta={props.alUsarLaTarjeta}
                alActualizar={props.alActualizar}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
