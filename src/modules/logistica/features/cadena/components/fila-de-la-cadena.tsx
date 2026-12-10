import { ArrowRightIcon } from 'lucide-react'
import {
  cadenaSinVehiculos,
  indiceDeLaPrimeraConVehiculos,
  type ResumenDeLaCadena,
} from '../../../entities/cadena/resumen'
import { DesplazamientoDeLaFila } from './desplazamiento-de-la-fila'
import { TarjetaDeLaFase } from './tarjeta-de-la-fase'

type Props = {
  resumen: ResumenDeLaCadena
  origenId: string
  // Qué lista es, para quien la lee en voz alta («Fases de la cadena de Japón»).
  etiqueta: string
  // El Modo Live con «Sólo la cadena»: las fases no llevan a su lista (la lista no se ve).
  sinEnlaces?: boolean
}

// La cadena de un origen como una fila de tarjetas que se desplaza de lado (una `<ol>`, porque es una secuencia de verdad), una por fase en el orden de la base y unidas por
// una flecha. La arma el servidor; el cliente sólo la mueve. Los números son conteos con tope («1.000+»), nunca un total.
export function FilaDeLaCadena({ resumen, origenId, etiqueta, sinEnlaces = false }: Props) {
  const primera = indiceDeLaPrimeraConVehiculos(resumen)
  return (
    <DesplazamientoDeLaFila
      etiqueta={etiqueta}
      conEnlaces={!sinEnlaces}
      pie={
        cadenaSinVehiculos(resumen) ? 'Todavía no hay vehículos en la cadena de este origen.' : null
      }
    >
      {resumen.fases.map((fase, indice) => (
        <li key={fase.faseId ?? 'sin_fase'} className="flex h-full shrink-0 items-stretch">
          <TarjetaDeLaFase
            fase={fase}
            origenId={origenId}
            primera={indice === primera}
            sinEnlace={sinEnlaces}
          />
          {indice < resumen.fases.length - 1 ? (
            <span
              aria-hidden
              className="flex w-6 shrink-0 items-center justify-center text-(--color-ink-faint)"
            >
              <ArrowRightIcon className="size-4" />
            </span>
          ) : null}
        </li>
      ))}
    </DesplazamientoDeLaFila>
  )
}
