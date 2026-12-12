'use client'

import { diferido } from '@/shared/ui/diferido'
import { Skeleton } from '@/shared/ui/skeleton'
import { EsqueletoDeLaCotizacionDelItem } from './esqueleto-de-la-cotizacion-del-item'

// Mientras llega el código de un panel: unas líneas en su lugar.
function EsqueletoDelPanel() {
  return (
    <div role="status" aria-label="Cargando" className="grid gap-2">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

// «Agregar» y «Editar» de un tramo o de una caja se piden recién al abrirse: la pestaña no carga el código del formulario para mostrarse. Se montan con
// `useAbiertoAlgunaVez()`.
export const ModalDeTramoDiferido = diferido(() =>
  import('./modal-de-tramo').then((modulo) => modulo.ModalDeTramo),
)

export const ModalDeCajaDiferido = diferido(() =>
  import('./modal-de-caja').then((modulo) => modulo.ModalDeCaja),
)

// «Agregar tabla de ayuda» y «Editar…» (`?panel=ayuda-al-cotizar`): el formulario y sus filas se piden al abrirse.
export const ModalDeTablaDeAyudaDiferido = diferido(
  () =>
    import('./ayuda-en-configuracion/modal-de-tabla-de-ayuda').then(
      (modulo) => modulo.ModalDeTablaDeAyuda,
    ),
  { aviso: 'pantalla' },
)

// El panel «Cotizaciones» bajo los pasos de `/repuestos/[id]`: la lista se pide al elegirlo, no viaja con la hoja.
export const CotizacionesDelProyectoDiferido = diferido(
  () => import('./cotizaciones-del-proyecto').then((modulo) => modulo.CotizacionesDelProyecto),
  { aviso: 'aqui', esqueleto: <EsqueletoDelPanel /> },
)

// Las confirmaciones de «Aceptar» y «Anular» (`?panel=aceptar-cotizacion|anular-cotizacion`) se piden recién al abrirse, en la hoja y en la lista. Se montan
// con `useAbiertoAlgunaVez()`.
export const ConfirmarAceptarDiferido = diferido(
  () => import('./confirmar-aceptar').then((modulo) => modulo.ConfirmarAceptar),
  { aviso: 'pantalla' },
)

export const ConfirmarAnularDiferido = diferido(
  () => import('./confirmar-anular').then((modulo) => modulo.ConfirmarAnular),
  { aviso: 'pantalla' },
)

// El renglón «Cotización al cliente» del panel de un ítem: se pide al abrir el panel, no viaja con la hoja.
export const CotizacionDelItemDiferida = diferido(
  () => import('./cotizacion-del-item').then((modulo) => modulo.CotizacionDelItem),
  { aviso: 'aqui', esqueleto: <EsqueletoDeLaCotizacionDelItem /> },
)

// El detalle de la configuración usada (`?panel=configuracion-usada`) se pide recién al abrirse. Se monta con `useAbiertoAlgunaVez()`.
export const ModalDeConfiguracionUsadaDiferido = diferido(
  () => import('./modal-de-configuracion-usada').then((modulo) => modulo.ModalDeConfiguracionUsada),
  { aviso: 'pantalla' },
)

// Mientras llega el código del panel de la ayuda al cotizar: la línea «Se pone en» y las tres secciones (tramos, cajas y una tabla), en su lugar.
function EsqueletoDeLaAyuda() {
  return (
    <div role="status" aria-label="Cargando" className="grid gap-5">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

// La ayuda al cotizar de la hoja (`?ayuda=abierta`): se pide al abrirla; cerrada, la hoja no carga su código.
export const PanelDeAyudaDiferido = diferido(
  () => import('./ayuda/panel-de-ayuda').then((modulo) => modulo.PanelDeAyuda),
  { aviso: 'aqui', esqueleto: <EsqueletoDeLaAyuda /> },
)
