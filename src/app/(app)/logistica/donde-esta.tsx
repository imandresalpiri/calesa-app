import type { Route } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import {
  dondeEsta,
  MINIMO_DE_BUSQUEDA_DE_LA_CADENA,
  rutaDeDondeEsta,
  type OrigenDeLaCadena,
} from '@/modules/logistica'
import { FranjaDeDondeEsta } from '@/modules/logistica/pantallas/cadena'
import { cumpleElMinimo } from '@/shared/lib/filtros'
import { MarcasDeLogistica } from './marcas-de-logistica'

// Lo que «Dónde está» responde a lo buscado, entre su campo y la fila de la cadena. Sin búsqueda, nada; con menos letras que el mínimo, el aviso (la base ni se llama).
export function LoQueSeBusca({
  q,
  enTodos,
  origen,
  origenes,
}: {
  q: string
  enTodos: boolean
  origen: OrigenDeLaCadena
  origenes: OrigenDeLaCadena[]
}) {
  if (q === '') return null
  if (!cumpleElMinimo(q, MINIMO_DE_BUSQUEDA_DE_LA_CADENA)) {
    return (
      <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
        {MINIMO_DE_BUSQUEDA_DE_LA_CADENA.aviso}
      </p>
    )
  }
  return (
    <>
      <OtroAlcance origen={origen} q={q} enTodos={enTodos} hayOtros={origenes.length > 1} />
      <Suspense key={`${q}|${String(enTodos)}`} fallback={null}>
        <DondeEsta q={q} origen={origen} origenes={enTodos ? origenes : null} />
      </Suspense>
    </>
  )
}

// La salida a buscar en todos los orígenes (o, ya ahí, a volver al elegido). Con un solo origen no hay a dónde ir.
function OtroAlcance({
  origen,
  q,
  enTodos,
  hayOtros,
}: {
  origen: OrigenDeLaCadena
  q: string
  enTodos: boolean
  hayOtros: boolean
}) {
  if (!hayOtros) return null
  return (
    <Link
      href={rutaDeDondeEsta(origen.id, q, !enTodos) as Route}
      className="inline-flex min-h-11 w-fit items-center text-(length:--text-sm) text-(--color-primario) underline-offset-2 hover:underline md:min-h-8"
    >
      {enTodos ? `Buscar sólo en ${origen.nombre}` : 'Buscar en todos los orígenes'}
    </Link>
  )
}

// Dónde está lo que se busca, en el origen o (con `origenes`) en todos los de la persona. Si no se puede comprobar, lo dice sin tumbar la Cadena.
async function DondeEsta({
  q,
  origen,
  origenes,
}: {
  q: string
  origen: OrigenDeLaCadena
  origenes: OrigenDeLaCadena[] | null
}) {
  await connection()
  const donde = await dondeEsta(q, origenes === null ? origen.id : null)
  const franja = (
    <FranjaDeDondeEsta
      resultado={donde.ok ? donde.data : null}
      ahora={new Date()}
      origenes={origenes === null ? null : new Map(origenes.map((o) => [o.id, o.nombre]))}
    />
  )
  // Hasta 10 vehículos: su «visto» es el de `/logistica/vehiculo/[id]`.
  return donde.ok ? (
    <MarcasDeLogistica ids={donde.data.unidades.map((unidad) => unidad.id)}>
      {franja}
    </MarcasDeLogistica>
  ) : (
    franja
  )
}
