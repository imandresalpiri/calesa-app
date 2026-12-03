import type { ComponentProps } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { lineaDeLaRazon } from '../../../entities/ficha-por-trabajo'
import { DatosDelClientePorTrabajoDiferidos } from './diferidos'

// La ficha del cliente por trabajo (docs/GLOSARIO.md): la de un lead ajeno para quien trabaja su vehículo en logística o su proyecto de repuestos.
// Sólo lectura de verdad: no es `<FichaDeLead>` con todo apagado, así que ninguna acción del lead (editar, anotar, compartir) llega a montarse. El nombre y
// la razón salen del servidor; el cuerpo se pide aparte, para que la visita normal a un lead no cargue su código.
export function FichaDelClientePorTrabajo(
  props: ComponentProps<typeof DatosDelClientePorTrabajoDiferidos>,
) {
  const { cliente } = props
  return (
    <article
      aria-label={`Ficha de ${cliente.nombre}`}
      className="grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-4"
    >
      <h1 className="text-(length:--text-xl) font-semibold break-words text-(--color-ink)">
        {cliente.nombre}
      </h1>
      <Aviso tono="info">{lineaDeLaRazon(cliente.razon)}</Aviso>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4">
        <h2 className="sr-only">Datos del cliente</h2>
        <DatosDelClientePorTrabajoDiferidos {...props} />
      </div>
    </article>
  )
}
