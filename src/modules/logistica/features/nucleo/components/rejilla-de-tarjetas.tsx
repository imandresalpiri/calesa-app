import type { ReactNode } from 'react'

// Las tarjetas de la unidad en su orden (`ORDEN_DE_TARJETAS`): una columna, dos desde 40 rem de contenedor y, en laptop (`unidad-en-laptop`), tres desde 60 rem para que
// las siete entren sin desplazar. Cada esqueleto mide lo mismo que su resumen, así que la rejilla no cambia de tamaño cuando llegan. Compatible con servidor.
export function RejillaDeTarjetas({ children }: { children: ReactNode }) {
  return (
    <div className="unidad-en-laptop:gap-2 unidad-en-laptop:@min-[60rem]/unidad:grid-cols-3 grid grid-cols-[minmax(0,1fr)] content-start gap-3 @min-[40rem]/unidad:grid-cols-2">
      {children}
    </div>
  )
}
