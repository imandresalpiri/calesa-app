'use client'

import { CarFrontIcon } from 'lucide-react'
import Image from 'next/image'
import { useRef, useState, type ReactNode } from 'react'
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
  // Con el collage: una tira de costado debajo de su vista previa, con su pista de desborde.
  enTira?: boolean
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
  alAlternar,
}: {
  foto: FotoParaCompartir
  numero: number
  // Su lugar entre las marcadas; -1 si no está marcada.
  lugar: number
  alAlternar: Props['alAlternar']
}) {
  const marcada = lugar >= 0
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      aria-label={`Foto ${String(numero)}`}
      data-foto-para-compartir=""
      onClick={() => {
        alAlternar(foto, numero)
      }}
      className={cn(
        'relative block aspect-4/3 w-full overflow-hidden rounded-(--radius-md) border bg-(--color-paper-dim) outline-none focus-visible:shadow-(--shadow-focus)',
        marcada
          ? 'border-(--color-primario) ring-2 ring-(--color-primario)'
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

function TiraDeFotos({ children }: { children: ReactNode }) {
  const lista = useRef<HTMLUListElement>(null)
  const desborde = useDesborde(lista)
  return (
    <div className="relative min-w-0">
      <ul ref={lista} className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-2">
        {children}
      </ul>
      <PistaDeDesborde {...desborde} />
    </div>
  )
}

// «Fotos del vehículo»: las fotos (a lo sumo 24, en miniatura de 480 px) en una grilla que se parte sola, dentro del área (se desplaza por
// dentro); tocar una la marca o la desmarca. Cada una es una casilla (`role="checkbox"`) con su número de marca (el orden del collage y de los
// archivos) en una esquina de 44 px. Una miniatura que no carga deja el hueco con el auto y se puede marcar igual.
export function GrillaDeFotos({ fotos, orden, alAlternar, alReintentar, enTira = false }: Props) {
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
    return <Skeleton aria-busy="true" aria-label="Leyendo las fotos" className="size-full" />
  }
  const items = fotos.dato.map((foto, i) => (
    <li key={foto.id} className={enTira ? 'w-20 shrink-0' : 'min-w-0'}>
      <CasillaDeLaFoto
        foto={foto}
        numero={i + 1}
        lugar={orden.indexOf(foto.id)}
        alAlternar={alAlternar}
      />
    </li>
  ))
  if (enTira) return <TiraDeFotos>{items}</TiraDeFotos>
  return (
    <ul className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] content-start gap-2 p-2">
      {items}
    </ul>
  )
}
