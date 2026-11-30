'use client'

import { Eye, FileText, User } from 'lucide-react'
import { createPortal } from 'react-dom'
import { use, type ReactNode } from 'react'
import {
  ContenidoDeLaTarjetaDeUnPaso,
  CLASE_DE_LA_TARJETA_DE_PASO,
} from '@/shared/ui/tarjeta-de-paso'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { pasosDeLaHoja } from '../../../entities/pasos-de-la-hoja'
import { PANEL_DE_VISTA_PREVIA } from '../hooks/urls-de-la-hoja'
import { ContextoDeLaVistaPrevia } from './hueco-de-la-vista-previa'
import { RanuraDeLosPasos, useRanuraDeLosPasos } from './ranura-de-la-cabecera'

const ICONO = 'size-[1.125rem]'

// Vista previa: abre la tarjeta por la URL (`?panel=vista-previa`). **Fuera del orden de Tab** (`tabIndex -1`): la tarea de oro «cotizar» no suma paradas; con el
// teclado se llega, en la hoja nueva, por el botón del final del cierre (`VistaPreviaConElTeclado`) y, en una guardada, por el «⋯».
function PasoDeLaVistaPrevia({ etiqueta, panel }: { etiqueta: string; panel: string }) {
  const abrir = usePanelPorUrl(panel).abrir
  return (
    <button
      type="button"
      data-paso="vista_previa"
      tabIndex={-1}
      className={`${CLASE_DE_LA_TARJETA_DE_PASO} order-3 transition hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) focus-visible:outline-none`}
      onClick={() => {
        abrir()
      }}
    >
      <ContenidoDeLaTarjetaDeUnPaso hecho={false} icono={<Eye className={ICONO} />}>
        <span className="min-w-0 truncate">{etiqueta}</span>
      </ContenidoDeLaTarjetaDeUnPaso>
    </button>
  )
}

// La tarjeta del cliente de una cotización guardada: sólo muestra (el cliente de una guardada no se cambia), con el mismo estilo que la de la hoja nueva.
export function TarjetaDelClienteDeSoloLectura({ nombre }: { nombre: string | null }) {
  return (
    <div
      data-paso="cliente"
      role="group"
      aria-label={nombre === null ? 'Cliente' : `Cliente: ${nombre}`}
      className={CLASE_DE_LA_TARJETA_DE_PASO}
    >
      <ContenidoDeLaTarjetaDeUnPaso hecho={nombre !== null} icono={<User className={ICONO} />}>
        <span className="min-w-0 truncate" title={nombre ?? undefined}>
          {nombre ?? 'Cliente'}
        </span>
      </ContenidoDeLaTarjetaDeUnPaso>
    </div>
  )
}

// Los pasos de la hoja (docs/GLOSARIO.md › «Pasos de la hoja»): la fila «Hoja · Preventa», «Cliente», «Vista previa» de arriba de la hoja, como tarjetas del mismo ancho y alto en
// una grilla (4 columnas desde `md`, 2 en el celular: el ancho lo da la grilla, nada salta al elegir o escribir). La fila la pone `src/app` fuera de la hoja y de su `key`
// (elegir un cliente no la vuelve a montar). `cliente` es la tarjeta del cliente (la barra del cliente de `leads`, o la de sólo lectura de una guardada). «Vista previa» sólo
// con `ContextoDeLaVistaPrevia`. «Privada» la dibuja la hoja nueva por la ranura de los pasos (`PasoDePrivada`), al final.
export function PasosDeLaHoja({
  clase,
  cliente,
}: {
  clase: 'preventa' | 'final'
  cliente: ReactNode
}) {
  const conVistaPrevia = use(ContextoDeLaVistaPrevia) !== null
  const lista = pasosDeLaHoja({ clase, vistaPrevia: conVistaPrevia ? PANEL_DE_VISTA_PREVIA : null })
  return (
    <nav aria-label="Pasos de la hoja" data-pasos-de-la-hoja="" className="@container min-w-0">
      <div className="grid min-w-0 grid-cols-1 gap-2 @xs:grid-cols-2 @2xl:grid-cols-4">
        {lista.map((paso) => {
          if (paso.clave === 'hoja') {
            return (
              <div
                key={paso.clave}
                data-paso="hoja"
                aria-current="step"
                className={`${CLASE_DE_LA_TARJETA_DE_PASO} order-1`}
              >
                <ContenidoDeLaTarjetaDeUnPaso hecho icono={<FileText className={ICONO} />}>
                  <span className="min-w-0 truncate">{paso.etiqueta}</span>
                </ContenidoDeLaTarjetaDeUnPaso>
              </div>
            )
          }
          if (paso.clave === 'cliente') {
            return (
              <div key={paso.clave} className="order-2 flex min-w-0">
                {cliente}
              </div>
            )
          }
          return paso.panel === null ? null : (
            <PasoDeLaVistaPrevia key={paso.clave} etiqueta={paso.etiqueta} panel={paso.panel} />
          )
        })}
        <RanuraDeLosPasos />
      </div>
    </nav>
  )
}

// «Privada» (glosario: «Cotización privada»), el interruptor mismo (`InterruptorPrivada`, que pasa sólo la hoja nueva a quien puede marcarla), como cuarta tarjeta de la fila de
// pasos: la hoja la lleva por un portal a la ranura de los pasos, porque su estado vive en la hoja. Es un control de formulario y va en el orden de Tab. Sin la ranura
// (el lienzo del editor, las pruebas) se dibuja en su lugar; sin interruptor, nada.
export function PasoDePrivada({ privada }: { privada: ReactNode }) {
  const ranura = useRanuraDeLosPasos()
  if (privada === null || privada === undefined || ranura === null) {
    return null
  }
  const tarjeta = (
    <div data-paso="privada" className={`${CLASE_DE_LA_TARJETA_DE_PASO} order-4`}>
      {privada}
    </div>
  )
  return ranura === undefined ? tarjeta : createPortal(tarjeta, ranura)
}
