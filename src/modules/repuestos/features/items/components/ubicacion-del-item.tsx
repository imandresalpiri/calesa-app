import type { Route } from 'next'
import Link from 'next/link'

type Destino = { texto: string; href: string | null }

type Props = {
  // Lo que dice el proyecto de su vehículo («Toyota Hilux · VIN …», «Proyecto externo · sin vehículo»); con `href`, a su ficha.
  vehiculo: Destino
  // El cliente del proyecto como lo resolvió la página («Cliente que no puedes ver», «—»…); con `href`, a su ficha.
  cliente: Destino
}

// Lo que dice un proyecto sin cliente: no se nombra.
const SIN_CLIENTE = '—'

function Nombre({ destino }: { destino: Destino }) {
  if (destino.href === null) return <span className="min-w-0 truncate">{destino.texto}</span>
  return (
    <Link
      href={destino.href as Route}
      title={destino.texto}
      className="min-w-0 truncate underline underline-offset-2 -outline-offset-2 hover:text-(--color-primario-ink)"
    >
      {destino.texto}
    </Link>
  )
}

// A quién pertenece el ítem, en una línea bajo su descripción (sólo en la hoja del proyecto): el vehículo y el cliente, cada uno con el enlace a su ficha si la persona la puede abrir. Nada más: la ficha
// es de otro módulo y aquí sólo se nombra. Una altura fija: no salta cuando llega el vehículo.
export function UbicacionDelItem({ vehiculo, cliente }: Props) {
  return (
    <p
      className="flex h-5 min-w-0 items-center gap-1.5 text-(length:--text-sm) text-(--color-ink-soft)"
      data-ubicacion-del-item
    >
      <Nombre destino={vehiculo} />
      {cliente.texto === SIN_CLIENTE ? null : (
        <>
          <span aria-hidden>·</span>
          <Nombre destino={cliente} />
        </>
      )}
    </p>
  )
}
