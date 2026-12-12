import type { Route } from 'next'
import Link from 'next/link'
import { ChevronRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { RUTAS } from '@/shared/lib/rutas'
import {
  CLIENTE_FUERA_DE_TU_CARTERA,
  CLIENTE_NO_DISPONIBLE,
  CLIENTE_QUE_NO_PUEDES_VER,
  type ClienteDeLaCabecera,
} from '../../../entities/proyectos/cliente-de-la-cabecera'

export const TEXTO_DE_SIN_CLIENTE = 'Sin cliente'

const BLOQUE = 'flex min-h-full min-w-0 flex-1 items-center gap-3 rounded-(--radius-md) p-3'

// El nombre es el texto más grande de la página y, en un bloque angosto (el celular, o la letra al 200 %), baja a dos líneas en vez de cortarse.
function Nombre({ nombre }: { nombre: string }) {
  return (
    <span
      className="block truncate text-(length:--text-2xl) leading-tight font-semibold @max-[24rem]:line-clamp-2 @max-[24rem]:whitespace-normal"
      title={nombre}
    >
      {nombre}
    </span>
  )
}

function Telefono({ telefono }: { telefono: string | null }) {
  return telefono === null ? null : (
    <span
      data-telefono-del-cliente
      className="truncate text-(length:--text-base) text-(--color-ink-soft) tabular-nums select-text"
      title={telefono}
    >
      {telefono}
    </span>
  )
}

function Cuerpo({ children }: { children: ReactNode }) {
  return <span className="grid min-w-0 flex-1 gap-0.5 leading-5">{children}</span>
}

function Aviso({ texto }: { texto: string }) {
  return <span className="text-(length:--text-sm) text-(--color-ink-soft)">{texto}</span>
}

// El cliente de la cabecera de un proyecto (`docs/UX.md` › «Cabecera»), ya resuelto por la página (`clienteDeLaCabecera`). El lead, y el que da el trabajo, son un
// bloque entero que lleva a su ficha (nada interactivo adentro): el nombre, su teléfono como lo dice esa ficha y, si lo ve fuera de su cartera, «Fuera de tu cartera». Sin
// ficha que abrir: el nombre y el teléfono escritos, «El cliente no está disponible», «Cliente que no puedes ver» o «Sin cliente», sin enlace ni teléfono. De servidor.
export function ClienteDeLaCabecera({ cliente }: { cliente: ClienteDeLaCabecera }) {
  switch (cliente.tipo) {
    case 'ninguno':
      return (
        <div className={BLOQUE}>
          <Aviso texto={TEXTO_DE_SIN_CLIENTE} />
        </div>
      )
    case 'oculto':
      return (
        <div className={BLOQUE}>
          <Aviso texto={CLIENTE_QUE_NO_PUEDES_VER} />
        </div>
      )
    case 'no_disponible':
      return (
        <div className={BLOQUE}>
          <Aviso texto={CLIENTE_NO_DISPONIBLE} />
        </div>
      )
    case 'libre':
      return (
        <div data-cliente-sin-ficha className={`${BLOQUE} @container`}>
          <Cuerpo>
            <Nombre nombre={cliente.nombre} />
            <Telefono telefono={cliente.telefono} />
          </Cuerpo>
        </div>
      )
    case 'lead':
    case 'por_trabajo':
      return (
        <Link
          href={`${RUTAS.leads}/${cliente.id}` as Route}
          draggable={false}
          data-cliente-del-proyecto
          className={`${BLOQUE} @container outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus)`}
        >
          <Cuerpo>
            <Nombre nombre={cliente.nombre} />
            <Telefono telefono={cliente.telefono} />
            {cliente.tipo === 'lead' && !cliente.enCartera ? (
              <span className="text-(length:--text-xs) text-(--color-ink-soft)">
                {CLIENTE_FUERA_DE_TU_CARTERA}
              </span>
            ) : null}
          </Cuerpo>
          <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-(--color-ink-faint)" />
        </Link>
      )
  }
}
