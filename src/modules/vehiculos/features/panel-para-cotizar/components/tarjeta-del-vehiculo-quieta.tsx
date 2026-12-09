import { CarFrontIcon } from 'lucide-react'
import { CAJA_DE_LA_TARJETA, CLASE_DE_LA_BARRA } from './clases-de-la-tarjeta'

// La tarjeta del vehículo quieta: lo que el lugar del vehículo de la hoja dibuja en el HTML y hasta que llega la de verdad (la reserva). Mide lo mismo (la misma caja) y se
// le parece: el ícono de auto en el cuadro de la foto y lo que ya se sabe en el servidor (el vehículo de la hoja o el título guardado). Sin JS de cliente ni
// `data-barra-del-vehiculo`: no es un botón, y quien la pone la deja `inert` y `aria-hidden`.
export function TarjetaDelVehiculoQuieta({ texto }: { texto: string | null }) {
  return (
    <div className={CAJA_DE_LA_TARJETA}>
      <div className={CLASE_DE_LA_BARRA}>
        <span className="flex aspect-square w-10 shrink-0 items-center justify-center rounded-(--radius-sm) border border-(--color-line) bg-(--color-surface) text-(--color-primario)">
          <CarFrontIcon className="size-5" />
        </span>
        <span className="min-w-0 flex-1 truncate font-medium text-(--color-ink)">{texto}</span>
      </div>
    </div>
  )
}
