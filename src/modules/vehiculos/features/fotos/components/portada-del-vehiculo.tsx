import { CarIcon } from 'lucide-react'
import Image from 'next/image'
import { urlPublica } from '@/shared/lib/almacen'

// La portada quieta y chica de la cabecera de la unidad de logística (4:3, 5 rem, como su esqueleto): no tiene botón propio, así tocarla cae en lo que
// cubre la cabecera, que abre la ficha completa (ahí están el carrusel y el visor).
export function PortadaDelVehiculo({ portadaRuta }: { portadaRuta: string | null }) {
  return (
    <div className="relative grid aspect-4/3 w-20 shrink-0 place-items-center overflow-hidden rounded-(--radius-sm) bg-(--color-paper-dim)">
      {portadaRuta ? (
        <Image
          src={urlPublica('vehiculos', portadaRuta)}
          alt=""
          fill
          unoptimized
          sizes="80px"
          className="object-cover"
        />
      ) : (
        <CarIcon aria-hidden className="size-5 text-(--color-ink-faint)" />
      )}
    </div>
  )
}
