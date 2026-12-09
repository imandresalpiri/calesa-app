'use client'

import { useId } from 'react'
import { cn } from '@/shared/lib/utils'
import type { EtapaGuardada } from '../../../entities/embudo'
import {
  nombreDelPunto,
  puntosDeLaPista,
  type PistaDeLaTarjeta,
} from '../../../entities/pista-de-etapas'
import { PuntoDeColor } from '../../etiquetas/components/insignia-de-etiqueta'
import { usePistaDeEtapas } from '../hooks/use-pista-de-etapas'

type Props = {
  pista: PistaDeLaTarjeta
  // Las etapas de su embudo, en orden.
  etapas: readonly EtapaGuardada[]
  // Se puede mover (cartera, `leads.editar` y al menos dos etapas). Si no, la pista es una lista de sólo lectura, sin manija ni foco.
  puedeMover: boolean
  // Una movida en curso: no acepta otro gesto.
  ocupada: boolean
  // El id del texto de instrucciones de la lista (uno por lista, no por tarjeta).
  instrucciones: string
  alElegir: (etapa: EtapaGuardada) => void
  anunciar: (texto: string) => void
}

// La línea que une los puntos: del centro del primero al del último, como fondo de la lista (sin un nodo más).
const LINEA = {
  backgroundImage: 'linear-gradient(var(--color-line), var(--color-line))',
  backgroundSize: 'calc(100% - 1.25rem) 1px',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
}

// La pista de etapas de una oportunidad: los puntos de su embudo unidos por una línea, la actual destacada (las demás con su nombre en
// `title` y en el nombre accesible). Con permiso es un `listbox` horizontal: ←/→ eligen, Enter mueve, Esc cancela, y la manija (el punto
// actual) se arrastra a otro punto; bajo 36 rem del contenedor la manija no se arrastra (va «Mover a…»). `data-mover-a` recibe el foco al
// cerrar el modal del motivo.
export function PistaDeEtapas(props: Props) {
  const { pista, etapas, ocupada, instrucciones } = props
  const puedeMover = props.puedeMover && !ocupada
  const pistaDeEtapas = usePistaDeEtapas({ ...props, puedeMover })
  const { elegida, manija } = pistaDeEtapas
  const base = useId()
  const idDe = (etapaId: string) => `${base}-${etapaId}`
  const puntos = puntosDeLaPista(etapas, pista.etapaId, elegida)
  const interactiva = props.puedeMover
  return (
    <ol
      role={interactiva ? 'listbox' : 'list'}
      aria-orientation={interactiva ? 'horizontal' : undefined}
      tabIndex={interactiva ? 0 : undefined}
      aria-activedescendant={interactiva ? idDe(elegida ?? pista.etapaId) : undefined}
      aria-label={`Etapa de «${pista.titulo}» en «${pista.embudoNombre}»`}
      aria-describedby={interactiva ? instrucciones : undefined}
      aria-disabled={interactiva && ocupada ? true : undefined}
      data-mover-a={interactiva ? pista.id : undefined}
      onKeyDown={pistaDeEtapas.alTeclado}
      onBlur={pistaDeEtapas.alPerderFoco}
      style={LINEA}
      className="flex h-5 min-w-12 flex-1 items-center justify-between rounded-full outline-none focus-visible:shadow-(--shadow-focus)"
    >
      {puntos.map((punto) =>
        punto.tipo === 'salto' ? (
          <li
            key={punto.clave}
            aria-hidden
            role="presentation"
            className="bg-(--color-surface) px-0.5 text-(length:--text-xs) leading-none text-(--color-ink-soft)"
          >
            …
          </li>
        ) : (
          <li
            key={punto.etapa.id}
            id={idDe(punto.etapa.id)}
            ref={pistaDeEtapas.registrar(punto.etapa.id)}
            role={interactiva ? 'option' : undefined}
            aria-selected={interactiva ? punto.etapa.id === (elegida ?? pista.etapaId) : undefined}
            aria-label={nombreDelPunto(punto.etapa, punto.actual)}
            title={punto.etapa.nombre}
            data-etapa={punto.etapa.id}
            data-actual={punto.actual ? '' : undefined}
            className="flex size-5 shrink-0 items-center justify-center"
          >
            {punto.actual ? (
              <span
                {...(interactiva ? manija : {})}
                className={cn(
                  'flex size-5 items-center justify-center rounded-full',
                  interactiva &&
                    'cursor-grab active:cursor-grabbing @max-[36rem]:pointer-events-none @min-[36rem]:touch-none',
                  pistaDeEtapas.arrastrando && 'relative z-10',
                )}
              >
                <PuntoDeColor
                  color={punto.etapa.color}
                  className="size-3.5 ring-2 ring-(--color-surface) outline outline-(--color-ink)"
                />
              </span>
            ) : (
              <PuntoDeColor
                color={punto.etapa.color}
                className={cn(
                  'ring-2 ring-(--color-surface)',
                  punto.elegida ? 'size-3 shadow-(--shadow-focus)' : 'size-2',
                )}
              />
            )}
          </li>
        ),
      )}
    </ol>
  )
}
