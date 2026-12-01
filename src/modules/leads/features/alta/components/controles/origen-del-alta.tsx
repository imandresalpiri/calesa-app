'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { RUTAS } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import { IconoDelCatalogo } from '@/shared/ui/icono-del-catalogo/icono-del-catalogo'
import { Opciones } from '@/shared/ui/opciones'
import { CLAVE_DEL_ALTA, type ContextoDeAlta } from '../../../../entities/alta'
import { PANEL_DE_ORIGENES } from '../../../../entities/paneles-de-la-configuracion'

type Props = {
  origenes: ContextoDeAlta['origenes']
  valor: string
  alCambiar: (valor: string) => void
  error: string | undefined
  deshabilitado: boolean
  // Con `leads.configurar`, «Gestionar orígenes» lleva a la lista de Configuración › Leads; al irse, el alta se cierra (el foco no vuelve a quien
  // la abrió). Nulo: sin el enlace.
  alGestionar: (() => void) | null
  // La muestra del acomodo lleva el suyo: el del alta (`lead-origen`) es el que enfoca el campo que abre activo.
  id?: string
}

export const SIN_ORIGENES = 'No hay un origen de lead activo: se guarda sin origen.'

const RUTA_DE_ORIGENES =
  `${RUTAS.configuracionDeLeads}?${CLAVE_DE_PANEL}=${PANEL_DE_ORIGENES}` as Route

// El origen del lead en chips con su icono (el último usado ya elegido); los nombres salen de la base. «Gestionar orígenes» es un enlace en la
// misma pestaña (ningún modal abre otro): lo escrito sigue en el alta y en su borrador. Lo dibujan el alta y la muestra del acomodo.
export function OrigenDelAlta({
  origenes,
  valor,
  alCambiar,
  error,
  deshabilitado,
  alGestionar,
  id = `lead-${CLAVE_DEL_ALTA.origen}`,
}: Props) {
  return (
    <div className="grid min-w-0 gap-4">
      {origenes.length === 0 ? (
        <div className="grid gap-1.5">
          <p className="text-(length:--text-sm) font-medium text-(--color-ink)">Origen del lead</p>
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">{SIN_ORIGENES}</p>
        </div>
      ) : (
        <Opciones
          etiqueta="Origen del lead"
          forma="chips"
          id={id}
          opciones={origenes.map((o) => ({
            valor: o.id,
            etiqueta: o.nombre,
            icono: <IconoDelCatalogo clave={o.icono} />,
          }))}
          valor={origenes.some((o) => o.id === valor) ? valor : null}
          alCambiar={alCambiar}
          error={error}
          deshabilitado={deshabilitado}
        />
      )}
      {alGestionar ? (
        <Link
          href={RUTA_DE_ORIGENES}
          onClick={alGestionar}
          className={buttonVariants({
            variant: 'link',
            className: 'min-h-[44px] justify-self-start px-0 md:min-h-8',
          })}
        >
          Gestionar orígenes
        </Link>
      ) : null}
    </div>
  )
}
