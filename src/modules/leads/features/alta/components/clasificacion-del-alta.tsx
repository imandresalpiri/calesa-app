'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { RUTAS } from '@/shared/lib/rutas'
import { CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { buttonVariants } from '@/shared/ui/button'
import { IconoDelCatalogo } from '@/shared/ui/icono-del-catalogo/icono-del-catalogo'
import { Opciones } from '@/shared/ui/opciones'
import { CLAVE_DEL_ALTA, type ContextoDeAlta } from '../../../entities/alta'
import { PANEL_DE_ORIGENES } from '../../../entities/paneles-de-la-configuracion'
import type { AltaDeLead } from '../hooks/use-alta-de-lead'

type Props = {
  alta: AltaDeLead
  contexto: ContextoDeAlta
  // `leads.configurar`: «Gestionar orígenes» lleva a la lista de Configuración › Leads.
  puedeConfigurar: boolean
  // El alta se cierra porque se va a otra pantalla: el foco no vuelve a quien la abrió.
  alSalir: () => void
}

export const SIN_ORIGENES = 'No hay un origen de lead activo: se guarda sin origen.'

const RUTA_DE_ORIGENES =
  `${RUTAS.configuracionDeLeads}?${CLAVE_DE_PANEL}=${PANEL_DE_ORIGENES}` as Route

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '')

// Lo de «Clasificación»: el tipo en segmentos y el origen en chips con su icono (el último usado ya elegido). Los nombres salen de la
// base. Si lo elegido se desactivó mientras se escribía, no queda nada marcado y guardar pide elegir. «Gestionar orígenes» es un enlace en
// la misma pestaña (ningún modal abre otro): lo escrito sigue en el alta y en su borrador.
export function ClasificacionDelAlta({ alta, contexto, puedeConfigurar, alSalir }: Props) {
  const { valores, errores, enCurso, cambiar } = alta
  const tipo = texto(valores[CLAVE_DEL_ALTA.tipo])
  const origen = texto(valores[CLAVE_DEL_ALTA.origen])
  return (
    <>
      <Opciones
        etiqueta="Tipo"
        id={`lead-${CLAVE_DEL_ALTA.tipo}`}
        opciones={contexto.tipos.map((t) => ({ valor: t.id, etiqueta: t.nombre }))}
        valor={contexto.tipos.some((t) => t.id === tipo) ? tipo : null}
        alCambiar={(valor) => {
          cambiar(CLAVE_DEL_ALTA.tipo, valor)
        }}
        error={errores[CLAVE_DEL_ALTA.tipo]}
        deshabilitado={enCurso}
      />
      {contexto.origenes.length === 0 ? (
        <div className="grid gap-1.5">
          <p className="text-(length:--text-sm) font-medium text-(--color-ink)">Origen del lead</p>
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">{SIN_ORIGENES}</p>
        </div>
      ) : (
        <Opciones
          etiqueta="Origen del lead"
          forma="chips"
          id={`lead-${CLAVE_DEL_ALTA.origen}`}
          opciones={contexto.origenes.map((o) => ({
            valor: o.id,
            etiqueta: o.nombre,
            icono: <IconoDelCatalogo clave={o.icono} />,
          }))}
          valor={contexto.origenes.some((o) => o.id === origen) ? origen : null}
          alCambiar={(valor) => {
            cambiar(CLAVE_DEL_ALTA.origen, valor)
          }}
          error={errores[CLAVE_DEL_ALTA.origen]}
          deshabilitado={enCurso}
        />
      )}
      {puedeConfigurar ? (
        <Link
          href={RUTA_DE_ORIGENES}
          onClick={alSalir}
          className={buttonVariants({
            variant: 'link',
            className: 'min-h-[44px] justify-self-start px-0 md:min-h-8',
          })}
        >
          Gestionar orígenes
        </Link>
      ) : null}
    </>
  )
}
