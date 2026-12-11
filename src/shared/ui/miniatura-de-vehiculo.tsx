import { CarFrontIcon } from 'lucide-react'
import Image from 'next/image'
import { urlPublica } from '@/shared/lib/almacen'

// La miniatura de la portada, siempre del mismo tamaño (4:3): con foto o sin ella la fila no salta. Decorativa: el nombre va al lado.
export function MiniaturaDeVehiculo({ ruta }: { ruta: string | null }) {
  return (
    <span
      aria-hidden
      className="relative flex aspect-4/3 w-14 shrink-0 items-center justify-center overflow-hidden rounded-(--radius-sm) bg-(--color-paper-dim) text-(--color-ink-faint)"
    >
      {ruta ? (
        <Image
          src={urlPublica('vehiculos', ruta)}
          alt=""
          fill
          // Ya llega chica desde Storage: el optimizador sólo sumaría otra descarga.
          unoptimized
          loading="lazy"
          sizes="56px"
          className="object-cover"
        />
      ) : (
        <CarFrontIcon className="size-5" />
      )}
    </span>
  )
}
