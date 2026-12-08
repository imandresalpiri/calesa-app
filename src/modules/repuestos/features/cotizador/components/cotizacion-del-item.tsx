'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId } from 'react'
import { Button, buttonVariants } from '@/shared/ui/button'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { rutaDeLaCotizacion } from '../../../entities/cotizador/cotizacion'
import {
  renglonDeLaCotizacion,
  type LecturaDeLaCotizacionDelItem,
  type RenglonDeCotizacion,
} from '../../../entities/cotizador/cotizacion-del-item'
import { MARCO_DE_LA_COTIZACION } from './esqueleto-de-la-cotizacion-del-item'

export type PropsDeLaCotizacionDelItem = {
  lectura: LecturaDeLaCotizacionDelItem
  proyectoId: string
  // La pestaña «Cotizaciones» del proyecto, donde está «Nueva cotización» (la arma `src/app`).
  hrefNueva: string
  puedeCotizar: boolean
  soloLectura: boolean
}

const SIN_CONEXION = 'Sin conexión: las acciones vuelven con la red.'
const BOTON = 'min-h-11 min-w-0 md:min-h-9'

function Accion({
  accion,
  proyectoId,
  hrefNueva,
  enLinea,
  idDeLaNota,
}: {
  accion: NonNullable<RenglonDeCotizacion['accion']>
  proyectoId: string
  hrefNueva: string
  enLinea: boolean
  idDeLaNota: string
}) {
  const router = useRouter()
  const texto =
    accion.tipo === 'ver'
      ? accion.texto
      : accion.tipo === 'nueva'
        ? 'Nueva cotización'
        : 'Reintentar'
  if (accion.tipo === 'reintentar' || !enLinea) {
    return (
      <Button
        type="button"
        variant="outline"
        className={BOTON}
        disabled={!enLinea}
        aria-describedby={enLinea ? undefined : idDeLaNota}
        onClick={() => {
          router.refresh()
        }}
      >
        {texto}
      </Button>
    )
  }
  const href = accion.tipo === 'ver' ? rutaDeLaCotizacion(proyectoId, accion.id) : hrefNueva
  return (
    <Link href={href as Route} className={buttonVariants({ variant: 'outline', className: BOTON })}>
      {texto}
    </Link>
  )
}

// El renglón «Cotización al cliente» del panel del ítem: cómo va y su única acción.
export function CotizacionDelItem({
  lectura,
  proyectoId,
  hrefNueva,
  puedeCotizar,
  soloLectura,
}: PropsDeLaCotizacionDelItem) {
  const enLinea = useEnLinea()
  const idDeLaNota = useId()
  const renglon = renglonDeLaCotizacion(lectura, { puedeCotizar, soloLectura })
  const nota = !enLinea && renglon.accion ? SIN_CONEXION : renglon.pedir
  return (
    <div className={MARCO_DE_LA_COTIZACION}>
      <div className="min-w-0">
        <p className="truncate text-(length:--text-sm) leading-5 font-medium text-(--color-ink)">
          {renglon.estado}
        </p>
        <p
          id={idDeLaNota}
          aria-live="polite"
          className="line-clamp-2 text-(length:--text-xs) leading-4 text-(--color-ink-soft)"
        >
          {nota}
        </p>
      </div>
      {renglon.accion ? (
        <div className="flex min-w-0">
          <Accion
            accion={renglon.accion}
            proyectoId={proyectoId}
            hrefNueva={hrefNueva}
            enLinea={enLinea}
            idDeLaNota={idDeLaNota}
          />
        </div>
      ) : null}
    </div>
  )
}
