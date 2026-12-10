'use client'

import { User } from 'lucide-react'
import { useRef } from 'react'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { NumeroDeLead } from '@/shared/ui/numero-de-lead'
import {
  CLASE_DE_LA_TARJETA_DE_PASO,
  ContenidoDeLaTarjetaDeUnPaso,
} from '@/shared/ui/tarjeta-de-paso'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { ClienteElegido } from '../../../entities/panel-para-cotizar'
import { CLAVE_DE_BUSQUEDA, CLAVE_DE_CLASE, PANEL_DEL_CLIENTE } from '../claves'
import { PanelDelClienteDiferido } from './diferidos'

type Props = {
  // El de la hoja; null = la hoja no tiene lead (o la página lo soltó porque no existe o no se ve).
  elegido: ClienteElegido | null
  // `leads.ver` (lo decide la página con `puede()`); lo que protege es la base.
  puedeVer: boolean
  // `leads.numero_global.ver`: con él «#n» busca el número global y el propio de cualquier creador.
  numeroGlobal: boolean
  // `leads.crear` (lo decide la página con `puede()`): el panel ofrece «+», que abre «Nuevo lead».
  puedeCrear: boolean
  // La clave de la URL donde la hoja lleva su lead: este módulo no la conoce.
  claveDeLaUrl: string
  // El rol no puede guardar sin lead en este origen (`cotizaciones.crear.sin_lead`): sin cliente elegido, la barra dice «Obligatorio».
  obligatorio?: boolean
  // El Modo Live de quien mira (lo decide la página): `'apagado'` oculta los clientes (la barra no abre nada); `'nombres'`, el panel sólo con nombres; null, como siempre.
  enElLive?: 'apagado' | 'nombres' | null
  // El cliente se pone o se cambia, no se quita (una cotización guardada): el panel sin «Quitar».
  sinQuitar?: boolean
}

const ICONO = <User aria-hidden className="size-[1.125rem]" />

// Sin abrir nada (el Modo Live que oculta los clientes, o sin `leads.ver`): la misma tarjeta y el mismo alto, apagada con su motivo.
function BarraApagada({ motivo, leer }: { motivo: string; leer: boolean }) {
  return (
    <div
      role="group"
      aria-disabled="true"
      data-paso="cliente"
      className={CLASE_DE_LA_TARJETA_DE_PASO}
    >
      <ContenidoDeLaTarjetaDeUnPaso hecho={false} icono={ICONO}>
        {leer ? <span className="sr-only">Cliente: </span> : null}
        <span className="min-w-0 truncate text-(--color-ink-soft)">{motivo}</span>
      </ContenidoDeLaTarjetaDeUnPaso>
    </div>
  )
}

// El paso «Cliente» de la fila de pasos de la hoja de cotizar: una tarjeta como las demás (punto de estado, ícono de persona y «Cliente»; con lead elegido, su nombre y número) y una sola parada de Tab que abre el panel del cliente (`?panel=cliente`). Va fuera de la hoja (`[data-hoja]`) y del
// componente que se vuelve a montar al cambiar de lead: elegir otro no la desmonta y el foco vuelve a ella. Sin `<Badge>` (arrastra Base UI a la carga en frío de la hoja).
export function BarraDelCliente({
  elegido,
  puedeVer,
  numeroGlobal,
  puedeCrear,
  claveDeLaUrl,
  obligatorio = false,
  enElLive = null,
  sinQuitar = false,
}: Props) {
  const panel = usePanelPorUrl(PANEL_DEL_CLIENTE, [
    CLAVE_DE_CLASE,
    CLAVE_DE_BUSQUEDA,
    CLAVE_DE_CURSOR,
  ])
  const montado = useAbiertoAlgunaVez(panel.abierto)
  const boton = useRef<HTMLButtonElement>(null)
  if (enElLive === 'apagado') {
    return <BarraApagada motivo="Se elige al salir del Modo Live" leer />
  }
  if (!puedeVer) {
    return <BarraApagada motivo="No puedes ver los leads." leer={false} />
  }
  return (
    <div className="min-w-0 flex-1">
      <button
        ref={boton}
        type="button"
        aria-haspopup="dialog"
        // A este botón vuelve el foco al cerrar «Nuevo lead» abierto desde el «+» del panel (`marco-del-alta.tsx`): quien lo abrió ya no existe.
        data-elige={claveDeLaUrl}
        onClick={() => {
          panel.abrir()
        }}
        data-paso="cliente"
        className={`${CLASE_DE_LA_TARJETA_DE_PASO} transition hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) focus-visible:outline-none`}
      >
        <ContenidoDeLaTarjetaDeUnPaso hecho={elegido !== null} icono={ICONO}>
          {elegido ? (
            <>
              <span className="sr-only">Cliente: </span>
              <span className="min-w-0 truncate" title={elegido.nombre}>
                {elegido.nombre}
              </span>
              <NumeroDeLead
                numeros={elegido.numeros}
                className="shrink-0 text-(length:--text-xs) font-normal text-(--color-ink-soft) tabular-nums"
              />
            </>
          ) : (
            <>
              <span className="min-w-0 truncate">Cliente</span>
              {/* Una etiqueta propia y no `<Badge>` (Base UI a la carga en frío de la hoja); en su propio `<span>`: «Cliente» no se parte. */}
              {obligatorio ? (
                <span className="inline-flex h-5 shrink-0 items-center rounded-4xl bg-(--color-peligro-soft) px-2 text-xs font-medium whitespace-nowrap text-(--color-peligro-ink)">
                  Obligatorio
                </span>
              ) : null}
            </>
          )}
        </ContenidoDeLaTarjetaDeUnPaso>
      </button>
      {montado ? (
        <PanelDelClienteDiferido
          abierto={panel.abierto}
          alCerrar={panel.cerrar}
          elegido={elegido}
          claveDeLaUrl={claveDeLaUrl}
          numeroGlobal={numeroGlobal}
          puedeCrear={puedeCrear}
          focoAlCerrar={boton}
          soloNombres={enElLive === 'nombres'}
          sinQuitar={sinQuitar}
        />
      ) : null}
    </div>
  )
}
