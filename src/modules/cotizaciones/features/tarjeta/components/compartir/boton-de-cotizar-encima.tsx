'use client'

import { LoaderCircleIcon, PlusIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import {
  conReintentar,
  estadoDelMas,
  NOMBRE_DEL_MAS,
  textoDelMas,
  tituloDelMas,
  type EncimaParaCompartir,
} from '../../../../entities/tarjeta/compartir/encima-para-compartir'
import { useCotizarEncima } from '../../../encima/hooks/use-cotizar-encima'
import { useHayCambiosEnLaGuardada } from '../../../hoja/components/menu-de-la-guardada/use-cambios-de-la-guardada'

// El mismo tamaño que «Actualizar datos del vehículo», el otro ícono del pie: 44 px en el celular.
const CLASE_DEL_ICONO = 'size-[44px] shrink-0 md:size-8'

// Lo que el «+» pone junto al botón único: el botón, y lo que va en el renglón del motivo (uno solo, el que el botón único ya reserva: nada salta).
export type AlLadoDelBoton = {
  boton: ReactNode
  error: ReactNode | null
  motivo: string | null
}

function BotonDeCotizarEncima({
  motivo,
  ocupado,
  describidoPor,
  alTocar,
}: {
  motivo: string | null
  ocupado: boolean
  describidoPor: string | undefined
  alTocar: () => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      // Apagado con su motivo se ve apagado (como `disabled`); ocupado, no: el ícono que gira se ve entero.
      className={motivo === null ? CLASE_DEL_ICONO : `${CLASE_DEL_ICONO} opacity-50`}
      aria-label={NOMBRE_DEL_MAS}
      title={tituloDelMas(motivo)}
      // `aria-disabled` y no `disabled`: el `title` con el motivo se ve en todo navegador y el botón recibe el foco.
      aria-disabled={motivo !== null || ocupado ? true : undefined}
      aria-busy={ocupado ? true : undefined}
      aria-describedby={describidoPor}
      onClick={alTocar}
    >
      {ocupado ? (
        <LoaderCircleIcon aria-hidden className="motion-safe:animate-spin" />
      ) : (
        <PlusIcon aria-hidden />
      )}
    </Button>
  )
}

// Lo que dijo la base cuando no la creó, con «Reintentar» si volver a tocar puede salir. Nunca el mensaje de la base. El renglón que lo lleva es el `alert`.
function ErrorDelMas({
  texto,
  alReintentar,
}: {
  texto: string
  alReintentar: (() => void) | null
}) {
  return (
    <span>
      {texto}
      {alReintentar === null ? null : (
        <>
          {' '}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 align-baseline text-(length:--text-sm)"
            onClick={alReintentar}
          >
            Reintentar
          </Button>
        </>
      )}
    </span>
  )
}

type Accion = ReturnType<typeof useCotizarEncima>

// El botón y su renglón con lo que dijo la base, para una cadena que se dibuja.
function alLadoDe(
  encima: EncimaParaCompartir,
  motivo: string | null,
  accion: Accion,
  idDelRenglon: string,
): AlLadoDelBoton {
  const tocar = () => {
    if (motivo !== null) return
    if (encima.tipo === 'abrir') accion.abrir(encima.id)
    else if (encima.tipo === 'crear') void accion.cotizar()
  }
  const { resultado } = accion
  const texto = resultado === null ? null : textoDelMas(resultado)
  return {
    boton: (
      <BotonDeCotizarEncima
        motivo={motivo}
        ocupado={accion.enviando}
        describidoPor={motivo !== null || texto !== null ? idDelRenglon : undefined}
        alTocar={tocar}
      />
    ),
    error:
      resultado === null || texto === null ? null : (
        <ErrorDelMas
          texto={texto}
          alReintentar={conReintentar(resultado) && motivo === null ? tocar : null}
        />
      ),
    motivo,
  }
}

const enParDe = (encima: EncimaParaCompartir | null | undefined) =>
  encima?.tipo === 'crear' ? encima.enPar : null

// El «+» de «Compartir la cotización» (`docs/UX.md` › «Cotización: compartir»): crea la versión nueva (`cotizacion_encima()`, o el par con una hermana) y la abre; si ya
// tenía una que quien mira ve, abre ésa. Nulo si no se dibuja (`estadoDelMas()`). Apagado, su motivo va en el `title` y en el renglón del botón único (`idDelRenglon`).
// Al terminar navega a la nueva: la URL no lleva `?panel=` y el modal se cierra solo (cerrarlo antes con nuqs competiría con la navegación).
export function useBotonDeCotizarEncima({
  encima,
  cotizacionId,
  live,
  enLinea,
  idDelRenglon,
}: {
  encima: EncimaParaCompartir | null | undefined
  cotizacionId: string | null
  live: boolean
  enLinea: boolean
  idDelRenglon: string
}): AlLadoDelBoton | null {
  const hayCambios = useHayCambiosEnLaGuardada()
  const accion = useCotizarEncima({
    anterior: cotizacionId ?? '',
    enPar: enParDe(encima),
    abrirLaQueYaHay: true,
  })
  const deEsta = cotizacionId === null ? null : encima
  const { dibujar, motivo } = estadoDelMas({ encima: deEsta, live, enLinea, hayCambios })
  if (!dibujar || deEsta === null || deEsta === undefined) {
    return null
  }
  return alLadoDe(deEsta, motivo, accion, idDelRenglon)
}
