import { CarFrontIcon } from 'lucide-react'

// La tarjeta del vehículo de ejemplo, quieta: lo que dibuja el lugar del vehículo sin la página que trae la de verdad (el lienzo del editor, la hoja de prueba, las
// pruebas). Mide lo mismo que la tarjeta (4 rem de alto, a todo el ancho de su lugar) y se le parece: el ícono de auto en su cuadro, «Vehículo» y una línea de apoyo.
export function MuestraDelVehiculo() {
  return (
    <div
      data-muestra-del-vehiculo=""
      className="flex h-16 w-full min-w-0 items-center gap-3 rounded-(--radius-card) border border-(--color-primario)/30 bg-(--color-primario-soft) px-3 text-(length:--text-sm)"
    >
      <span
        aria-hidden
        className="flex aspect-square w-10 shrink-0 items-center justify-center rounded-(--radius-sm) border border-(--color-line) bg-(--color-surface) text-(--color-primario)"
      >
        <CarFrontIcon className="size-5" />
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="min-w-0 truncate font-medium text-(--color-ink)">Vehículo</span>
        <span className="min-w-0 truncate text-(length:--text-xs) text-(--color-ink-soft)">
          Aquí va la tarjeta del vehículo
        </span>
      </span>
    </div>
  )
}
