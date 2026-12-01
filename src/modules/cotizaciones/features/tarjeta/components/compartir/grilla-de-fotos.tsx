'use client'

import { CarFrontIcon } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from 'cn'
import { PistaDeDesborde } from '@/shared/ui/pista-de-desborde'
import { Skeleton } from '@/shared/ui/skeleton'
import { useDesborde } from '@/shared/ui/use-desborde'
import type { FotoParaCompartir } from '../../../../entities/tarjeta/compartir/datos-para-compartir'
import type { ParteDeCompartir } from '../../hooks/use-parte-de-compartir'
import { ErrorConReintentar } from './error-con-reintentar'

type Props = {
  fotos: ParteDeCompartir<FotoParaCompartir[]>
  // Las marcadas, en el orden en que se marcaron: cada una lleva su número.
  orden: readonly string[]
  alAlternar: (foto: FotoParaCompartir, numero: number) => void
  alReintentar: () => void
  // La que se ve en grande: con borde y `aria-current`, y siempre a la vista dentro de la tira.
  actual: number
}

function Miniatura({ foto, numero }: { foto: FotoParaCompartir; numero: number }) {
  const [fallo, setFallo] = useState(false)
  if (fallo) {
    return (
      <span className="grid size-full place-items-center text-(--color-ink-faint)">
        <CarFrontIcon aria-hidden className="size-6" />
      </span>
    )
  }
  return (
    <Image
      src={foto.miniatura}
      alt={`Foto ${String(numero)}`}
      fill
      // Ya llega chica (480 px) desde Storage: el optimizador sólo sumaría otra descarga. Lo que no está a la vista no se pide.
      unoptimized
      loading="lazy"
      sizes="10rem"
      className="object-cover"
      onError={() => {
        setFallo(true)
      }}
    />
  )
}

function CasillaDeLaFoto({
  foto,
  numero,
  lugar,
  actual,
  alAlternar,
}: {
  foto: FotoParaCompartir
  numero: number
  // Su lugar entre las marcadas; -1 si no está marcada.
  lugar: number
  // Es la que se ve en grande.
  actual: boolean
  alAlternar: Props['alAlternar']
}) {
  const marcada = lugar >= 0
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      aria-current={actual ? 'true' : undefined}
      aria-label={`Foto ${String(numero)}`}
      data-foto-para-compartir=""
      onClick={() => {
        alAlternar(foto, numero)
      }}
      className={cn(
        'relative block aspect-4/3 w-full overflow-hidden rounded-(--radius-md) border bg-(--color-paper-dim) outline-none focus-visible:shadow-(--shadow-focus)',
        marcada
          ? 'border-(--color-primario) ring-2 ring-(--color-primario)'
          : actual
            ? 'border-(--color-ink)'
            : 'border-(--color-line)',
      )}
    >
      <Miniatura foto={foto} numero={numero} />
      <span aria-hidden className="absolute top-0 right-0 grid size-[44px] place-items-center">
        <span
          className={cn(
            'grid size-6 place-items-center rounded-full border-2 border-white text-(length:--text-xs) font-semibold tabular-nums shadow',
            marcada ? 'bg-(--color-primario) text-(--color-sobre-primario)' : 'bg-black/30',
          )}
        >
          {marcada ? String(lugar + 1) : null}
        </span>
      </span>
    </button>
  )
}

// La tira de costado de las casillas, con su pista de desborde: la que se ve en grande queda a la vista dentro de la tira (se mueve sólo la tira: `scrollIntoView` movía también
// lo que la contiene).
function TiraDeFotos({ actual, children }: { actual: number; children: ReactNode }) {
  const lista = useRef<HTMLUListElement>(null)
  const desborde = useDesborde(lista)
  useEffect(() => {
    const barra = lista.current
    const casilla = barra?.children[actual]
    if (!barra || !casilla) return
    const caja = barra.getBoundingClientRect()
    const foto = casilla.getBoundingClientRect()
    if (foto.left < caja.left) barra.scrollLeft -= caja.left - foto.left
    else if (foto.right > caja.right) barra.scrollLeft += foto.right - caja.right
  }, [actual])
  return (
    <div className="relative min-w-0">
      <ul ref={lista} className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-2">
        {children}
      </ul>
      <PistaDeDesborde {...desborde} />
    </div>
  )
}

// Las casillas de «Fotos del vehículo»: las fotos (a lo sumo 24, en miniatura de 480 px) en una tira de costado bajo la foto grande; tocar una la marca o la desmarca
// (y la pone en grande). Cada una es una casilla (`role="checkbox"`) con su número de marca (el orden del collage y de los archivos) en una esquina de 44 px. Una
// miniatura que no carga deja el hueco con el auto y se puede marcar igual.
export function GrillaDeFotos({ fotos, orden, alAlternar, alReintentar, actual }: Props) {
  if (fotos.estado === 'error') {
    return (
      <ErrorConReintentar
        enElArea
        titulo="No se pudieron leer las fotos."
        mensaje={fotos.error.mensaje}
        alReintentar={alReintentar}
      />
    )
  }
  if (fotos.estado !== 'listo') {
    return <Skeleton aria-busy="true" aria-label="Leyendo las fotos" className="h-20 w-full" />
  }
  return (
    <TiraDeFotos actual={actual}>
      {fotos.dato.map((foto, i) => (
        <li key={foto.id} className="w-20 shrink-0">
          <CasillaDeLaFoto
            foto={foto}
            numero={i + 1}
            lugar={orden.indexOf(foto.id)}
            actual={i === actual}
            alAlternar={alAlternar}
          />
        </li>
      ))}
    </TiraDeFotos>
  )
}
