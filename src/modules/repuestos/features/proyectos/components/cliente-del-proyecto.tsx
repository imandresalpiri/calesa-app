import type { Route } from 'next'
import Link from 'next/link'
import { RUTAS } from '@/shared/lib/rutas'
import { Badge } from '@/shared/ui/badge'
import { NumeroDeLead } from '@/shared/ui/numero-de-lead'
import {
  CLIENTE_FUERA_DE_TU_CARTERA,
  CLIENTE_NO_DISPONIBLE,
  CLIENTE_QUE_NO_PUEDES_VER,
  type ClienteDeLaCabecera,
} from '../../../entities/proyectos/cliente-de-la-cabecera'

function EnlaceALaFicha({ id, nombre }: { id: string; nombre: string }) {
  return (
    <Link
      href={`${RUTAS.leads}/${id}` as Route}
      className="inline-flex min-h-11 min-w-0 items-center [overflow-wrap:anywhere] underline underline-offset-2 md:min-h-0"
    >
      {nombre}
    </Link>
  )
}

// El «Cliente» de la cabecera de un proyecto, ya resuelto por la página (`clienteDeLaCabecera`): el lead (nombre enlazado a su ficha, sus números y «Fuera de
// tu cartera» si se ve enmascarado), el que da el trabajo (sólo el nombre, enlazado), «El cliente no está disponible», «Cliente que no puedes ver», el nombre
// escrito a mano de un proyecto viejo o «—». Nunca el teléfono. En una fila que se parte: en el celular cada pieza baja sola y nada ensancha la página.
export function ClienteDelProyecto({ cliente }: { cliente: ClienteDeLaCabecera }) {
  switch (cliente.tipo) {
    case 'ninguno':
      return <span className="text-(--color-ink-faint)">—</span>
    case 'oculto':
      return <span className="text-(--color-ink-soft)">{CLIENTE_QUE_NO_PUEDES_VER}</span>
    case 'no_disponible':
      return <span className="text-(--color-ink-soft)">{CLIENTE_NO_DISPONIBLE}</span>
    case 'libre':
      return cliente.nombre
    case 'por_trabajo':
      return <EnlaceALaFicha id={cliente.id} nombre={cliente.nombre} />
    case 'lead':
      return (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <EnlaceALaFicha id={cliente.id} nombre={cliente.nombre} />
          <NumeroDeLead
            numeros={cliente.numeros}
            conSecundario
            className="text-(--color-ink-soft) tabular-nums"
          />
          {cliente.enCartera ? null : (
            <Badge variant="outline">{CLIENTE_FUERA_DE_TU_CARTERA}</Badge>
          )}
        </span>
      )
  }
}
