import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { referenciaDelVehiculo, type VehiculoElegido } from '../../../entities/panel-para-cotizar'
import { Miniatura } from '../../listado/components/miniatura'

export const SIN_VER = 'No puedes ver los vehículos de este origen.'

// Una etiqueta propia y no `<Badge>`: éste arrastra Base UI a la carga en frío de la hoja (≈ 9 KB, medido en el 4.14-2b).
// Las insignias de la derecha se esconden cuando la tarjeta mide menos de 20 rem (el texto al 200 % en el celular): ahí lo principal es el título, y el motivo de «Guardar» ya dice qué falta.
const ETIQUETA =
  'inline-flex h-5 shrink-0 items-center rounded-4xl px-2 text-xs font-medium whitespace-nowrap @max-xs:hidden'

// La tarjeta del vehículo tiene dos renglones: arriba lo principal (el título o «Selecciona o crea un vehículo»), abajo lo de apoyo en gris (el vehículo y su lote o VIN). Ambos
// se cortan con «…» y quedan completos en `title` y en el panel: al 200 % y en el celular no desborda, la tarjeta crece de alto como mucho, nunca de ancho.
const PRINCIPAL = 'min-w-0 truncate font-medium text-(--color-ink)'
const APOYO = 'min-w-0 truncate text-(length:--text-xs) text-(--color-ink-soft)'
const TEXTOS = 'grid min-w-0 flex-1'

type Props = {
  elegido: VehiculoElegido | null
  puedeVer: boolean
  cotizado: string | null
  obligatorio: boolean
  // `undefined`: la tarjeta sólo nombra el vehículo; null: todavía no hay título.
  titulo: string | null | undefined
  // `undefined`: «Selecciona o crea un vehículo» (sin permiso para crear, «Selecciona un vehículo»).
  textoSinVehiculo: string | null | undefined
  // Quien mira puede crear un vehículo desde el panel (`alta`): sólo cambia lo que invita a hacer.
  puedeCrear: boolean
  // La flecha › de la derecha: la tarjeta abre el panel. Sin ella (sólo lectura), no es un botón.
  conFlecha: boolean
}

function ConElegido({
  elegido,
  titulo,
  cotizado,
}: {
  elegido: VehiculoElegido
  titulo: string | null
  cotizado: string | null
}) {
  // Debajo del título, el vehículo: su título si no es el mismo, y su referencia.
  const debajo = [titulo === elegido.titulo ? null : elegido.titulo, referenciaDelVehiculo(elegido)]
    .filter((t) => t !== null)
    .join(' · ')
  const principal = titulo ?? elegido.titulo
  const apoyo = titulo === null ? referenciaDelVehiculo(elegido) : debajo
  return (
    <>
      <span className={TEXTOS}>
        <span className={PRINCIPAL} title={principal}>
          {principal}
        </span>
        <span className={`${APOYO} tabular-nums`} title={apoyo}>
          {apoyo}
        </span>
      </span>
      {cotizado === null ? null : (
        <span className={`${ETIQUETA} bg-(--color-surface-3) text-(--color-ink)`}>
          Cotizado ({cotizado})
        </span>
      )}
    </>
  )
}

function SinElegido({
  titulo,
  texto,
  etiqueta,
}: {
  titulo: string | null
  texto: string | null
  etiqueta: ReactNode
}) {
  return (
    <>
      {titulo === null ? (
        <span className={TEXTOS}>
          <span
            className={`${PRINCIPAL} ${texto === null ? 'text-(--color-ink-soft)' : ''}`}
            title={texto ?? undefined}
          >
            {texto}
          </span>
        </span>
      ) : (
        <span className={TEXTOS}>
          <span className={PRINCIPAL} title={titulo}>
            {titulo}
          </span>
          {texto === null ? null : (
            <span className={APOYO} title={texto}>
              {texto}
            </span>
          )}
        </span>
      )}
      {etiqueta}
    </>
  )
}

// Lo que dice la tarjeta del vehículo (botón o no): la foto chica en un cuadro blanco (sin foto, el ícono de auto), y al lado con título, el título y debajo el vehículo; sin
// vehículo, el título con «Selecciona o crea un vehículo» debajo; sin ninguno de los dos, ese texto solo. A la derecha, «Obligatorio» o «Cotizado (n)» si corresponde y la flecha ›.
export function ContenidoDeLaBarra(props: Props) {
  const { elegido, puedeVer, cotizado, obligatorio, titulo, textoSinVehiculo } = props
  const conTitulo = titulo ?? null
  const invitacion = props.puedeCrear ? 'Selecciona o crea un vehículo' : 'Selecciona un vehículo'
  return (
    <>
      <Miniatura
        ruta={elegido?.portadaRuta}
        className="aspect-square w-10 border border-(--color-line) bg-(--color-surface) text-(--color-primario)"
      />
      {/* La tarjeta abre el panel «Vehículo»: su nombre empieza así siempre, con o sin título. */}
      <span className="sr-only">Vehículo: </span>
      {elegido ? (
        <ConElegido elegido={elegido} titulo={conTitulo} cotizado={cotizado} />
      ) : (
        <SinElegido
          titulo={conTitulo}
          texto={
            puedeVer ? (textoSinVehiculo === undefined ? invitacion : textoSinVehiculo) : SIN_VER
          }
          etiqueta={
            obligatorio && puedeVer ? (
              // En su propio `<span>`: «Selecciona o crea un vehículo» no se parte.
              <span className={`${ETIQUETA} bg-(--color-peligro-soft) text-(--color-peligro-ink)`}>
                Obligatorio
              </span>
            ) : null
          }
        />
      )}
      {props.conFlecha ? (
        <ChevronRight aria-hidden className="size-5 shrink-0 text-(--color-ink-soft)" />
      ) : null}
    </>
  )
}
