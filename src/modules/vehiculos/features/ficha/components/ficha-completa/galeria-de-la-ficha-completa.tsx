'use client'

import { CarFrontIcon } from 'lucide-react'
import { urlPublica } from '@/shared/lib/almacen'
import { FotosConVisor } from '@/shared/ui/visor-de-imagenes'
import { useCargarFotos } from '../../../fotos/hooks/use-cargar-fotos'

type Props = {
  vehiculo: { id: string; titulo: string; portadaRuta: string | null }
}

// Las fotos de la ficha completa: la portada primero, con flechas, ← → y «3 de 12»; tocarla abre el visor en esa foto. El visor lleva su propia clave
// (`?visor=ficha-completa-<id>`): con la del vehículo se abriría también el de la ficha o la tarjeta de abajo. El marco 4:3 mide lo mismo sin fotos.
export function GaleriaDeLaFichaCompleta({ vehiculo }: Props) {
  return (
    <FotosConVisor
      clave={`ficha-completa-${vehiculo.id}`}
      titulo={vehiculo.titulo}
      portada={vehiculo.portadaRuta ? urlPublica('vehiculos', vehiculo.portadaRuta) : null}
      cargar={useCargarFotos(vehiculo.id)}
      vacio={
        <span className="grid justify-items-center gap-2 text-(length:--text-sm) text-(--color-ink-soft)">
          <CarFrontIcon aria-hidden className="size-8 text-(--color-ink-faint)" />
          Sin fotos
        </span>
      }
      className="aspect-4/3 w-full rounded-(--radius-card) bg-(--color-paper-dim)"
    />
  )
}
