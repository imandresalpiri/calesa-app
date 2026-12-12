import type { ReactNode } from 'react'

type Props = {
  // Arriba a la derecha: el número del proyecto, su estado y el «⋯».
  superior: ReactNode
  cliente: ReactNode
  vehiculo: ReactNode
}

// La tarjeta de la cabecera de `/repuestos/[id]`, a todo el ancho y de alto fijo: una fila de arriba y, debajo, el cliente (a la izquierda, el protagonista) y el vehículo, lado a lado
// desde 48 rem y apilados antes (el cliente primero). Las alturas mínimas son de la tarjeta y no de su contenido: la misma que usa el esqueleto, para que al llegar los datos nada salte.
// Con la letra más grande (rem) la tarjeta crece sin tapar nada.
export function MarcoDeLaCabecera({ superior, cliente, vehiculo }: Props) {
  return (
    <header
      data-cabecera-del-proyecto
      className="grid min-w-0 gap-1 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-2"
    >
      <div className="flex min-h-11 min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 px-2 md:min-h-9">
        {superior}
      </div>
      <div className="grid min-w-0 md:grid-cols-2">
        <section
          aria-label="Cliente"
          className="flex min-h-30 min-w-0 border-b border-(--color-line) md:border-r md:border-b-0"
        >
          {cliente}
        </section>
        <section aria-label="Vehículo" className="flex min-h-30 min-w-0">
          {vehiculo}
        </section>
      </div>
    </header>
  )
}
