'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { parseAsString, useQueryState } from 'nuqs'
import { useEffect } from 'react'
import { EnlacesDeOrigen } from '@/shared/ui/enlaces-de-origen'
import { CLAVE_DE_ORIGEN } from '../../../entities/ruta-de-la-hoja'
import { rutaConOrigen } from './aviso-de-lo-filtrado'
import type { OrigenDelListado } from './tipos'

const TODOS = 'todos'

type Props = {
  origenes: readonly OrigenDelListado[]
  // El origen elegido (null = «Todos»), ya validado por la página.
  origenActual: string | null
  // Sin «Todos» (el Modo Live deja ver sólo algunos orígenes).
  sinTodos: boolean
}

// Un `?origen=` que quien mira no ve o que no existe: la página ya lista «Todos»; acá se le quita el parámetro a la URL sin pedir nada al servidor.
function useQuitarElOrigenAjeno(actual: string | null) {
  const [enLaUrl, ponerOrigen] = useQueryState(CLAVE_DE_ORIGEN, parseAsString)
  useEffect(() => {
    if (enLaUrl !== null && enLaUrl !== actual) {
      void ponerOrigen(null, { history: 'replace', shallow: true })
    }
  }, [enLaUrl, actual, ponerOrigen])
}

// Una pestaña por origen donde quien mira ve cotizaciones, con «Todos» primero: la misma barra que `/vehiculos`. Cambiar de pestaña conserva la búsqueda y los demás
// filtros (`?origen=` es lo único que cambia) y vuelve a la primera página.
export function PestanasDeOrigenDelListado({ origenes, origenActual: actual, sinTodos }: Props) {
  const ruta = usePathname()
  const parametros = useSearchParams()
  useQuitarElOrigenAjeno(actual)
  const todos = sinTodos
    ? []
    : [{ clave: TODOS, nombre: 'Todos', href: rutaConOrigen(ruta, parametros, null) }]
  return (
    <EnlacesDeOrigen
      actual={actual ?? TODOS}
      enlaces={[
        ...todos,
        ...origenes.map((origen) => ({
          clave: origen.id,
          nombre: origen.nombre,
          color: origen.color,
          href: rutaConOrigen(ruta, parametros, origen.id),
        })),
      ]}
    />
  )
}
