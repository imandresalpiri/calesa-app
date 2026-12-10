'use client'

import { CarIcon } from 'lucide-react'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { urlPublica } from '@/shared/lib/almacen'
import { EsquinaDeAcciones } from '@/shared/ui/lista'
import type { Vehiculo } from '../../../entities/vehiculo'
import { ChipDelLote } from './chip-del-lote'

type Props = {
  vehiculo: Pick<Vehiculo, 'titulo' | 'portadaRuta' | 'lote'>
  // La casilla para elegirlo: arriba a la izquierda, espejo del «⋯».
  seleccion?: ReactNode
  // El «⋯» del vehículo: arriba a la derecha.
  acciones?: ReactNode
  // Tocar la foto: abre la ficha completa.
  alTocar: () => void
}

// La foto de la tarjeta de la lista, a todo el ancho (4:3): sólo la portada, y tocarla abre la ficha completa (las demás fotos se ven ahí). La casilla va
// arriba a la izquierda, el «⋯» arriba a la derecha y el chip del lote abajo a la izquierda. Sin foto, el marco vacío es el mismo botón.
export function FotoDeLaTarjeta({ vehiculo, seleccion, acciones, alTocar }: Props) {
  return (
    <div className="relative w-full">
      <button
        type="button"
        data-no-abre=""
        aria-label={`Ver la ficha de ${vehiculo.titulo}`}
        aria-haspopup="dialog"
        className="relative flex aspect-4/3 w-full cursor-pointer items-center justify-center overflow-hidden rounded-(--radius-sm) bg-(--color-paper-dim) outline-none focus-visible:shadow-(--shadow-focus)"
        onClick={alTocar}
      >
        {vehiculo.portadaRuta ? (
          <Image
            src={urlPublica('vehiculos', vehiculo.portadaRuta)}
            alt=""
            fill
            unoptimized
            loading="lazy"
            sizes="(min-width: 768px) 320px, 100vw"
            className="object-cover"
          />
        ) : (
          <CarIcon aria-hidden className="size-5 text-(--color-ink-faint)" />
        )}
      </button>
      <ChipDelLote lote={vehiculo.lote} />
      {seleccion ? (
        <EsquinaDeAcciones sobreImagen lado="izquierda">
          {seleccion}
        </EsquinaDeAcciones>
      ) : null}
      {acciones ? <EsquinaDeAcciones sobreImagen>{acciones}</EsquinaDeAcciones> : null}
    </div>
  )
}
