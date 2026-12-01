'use client'

import type { Route } from 'next'
import { rutaDeNuevaPlantilla, type PlantillasParaCompartir } from '@/modules/artes/client'
import { RUTAS } from '@/shared/lib/rutas'
import {
  etiquetaDeLaEleccion,
  opcionesDeImagen,
  opcionesDePdf,
} from '../../../../entities/tarjeta/compartir/lo-que-se-muestra'
import type { useCompartirLaCotizacion } from '../../hooks/use-compartir-la-cotizacion'
import { InterruptorDeVista } from './interruptor-de-vista'
import { MenuDeLaVistaPorDefecto } from './menu-de-la-vista-por-defecto'
import { SelectorDeLoQueSeMuestra } from './selector-de-lo-que-se-muestra'

type Estado = ReturnType<typeof useCompartirLaCotizacion>

const SIN_PLANTILLAS: PlantillasParaCompartir = { filas: [], hayMas: false, porDefecto: null }
const PREPARANDO = 'Preparando…'

// «Ver más en Artes»: la lista del origen, en otra pestaña.
const rutaDeArtesDelOrigen = (origenId: string) =>
  `${RUTAS.artes}?${new URLSearchParams({ origen: origenId }).toString()}` as Route

// `cotizacionId` nulo: «Compartir» de un vehículo sin cotización.
type DelSelector = { c: Estado; cotizacionId: string | null }

const plantillasDe = (c: Estado, tipo: 'imagen' | 'pdf') =>
  c.arteLeido?.plantillas[tipo] ?? SIN_PLANTILLAS

const verMasDe = (c: Estado, de: PlantillasParaCompartir) => {
  const situacion = c.leidos?.situacion
  return situacion !== undefined && de.hayMas ? rutaDeArtesDelOrigen(situacion.origenId) : null
}

const crearDe = (c: Estado, cotizacionId: string | null) => {
  const situacion = c.leidos?.situacion
  return situacion?.puedeCrearPlantilla === true
    ? rutaDeNuevaPlantilla({ origenId: situacion.origenId, cotizacionId })
    : null
}

function SelectorDeImagen({ c, cotizacionId }: DelSelector) {
  const deImagen = plantillasDe(c, 'imagen')
  const { eleccion, elegir } = c.muestra.imagen
  return (
    <SelectorDeLoQueSeMuestra
      nombre="Imagen"
      opciones={opcionesDeImagen({
        plantillas: deImagen,
        conFotos: c.leidos?.vehiculo?.hayFotos === true,
        sinCotizacion: c.sinCotizacion,
      })}
      elegida={eleccion}
      etiqueta={eleccion === null ? PREPARANDO : etiquetaDeLaEleccion(eleccion, deImagen)}
      alElegir={elegir}
      crear={crearDe(c, cotizacionId)}
      verMas={verMasDe(c, deImagen)}
    />
  )
}

function SelectorDePdf({ c }: { c: Estado }) {
  const dePdf = plantillasDe(c, 'pdf')
  const { eleccion, elegir } = c.muestra.pdf
  return (
    <SelectorDeLoQueSeMuestra
      nombre="PDF"
      opciones={opcionesDePdf(dePdf)}
      elegida={eleccion}
      etiqueta={eleccion === null ? PREPARANDO : etiquetaDeLaEleccion(eleccion, dePdf)}
      alElegir={elegir}
      crear={null}
      verMas={verMasDe(c, dePdf)}
    />
  )
}

function Selector({ c, cotizacionId }: DelSelector) {
  // Sin saber todavía en qué vista abre, el lugar queda vacío (del mismo alto: la barra es de una línea).
  if (!c.vistaLista) return <span />
  if (c.vista === 'imagen') return <SelectorDeImagen c={c} cotizacionId={cotizacionId} />
  if (c.vista === 'pdf') return <SelectorDePdf c={c} />
  // El texto no tiene selector: el texto base es uno por origen.
  return <span />
}

// La fila de arriba del área: a la izquierda, lo que se muestra; a la derecha, el interruptor de las vistas y su tuerca (en qué vista abre). Del
// mismo alto en las tres: una sola línea (el selector se corta con «…»; si se partiera en dos, el área bajaría al pasar a «Ver el texto», que no
// tiene selector).
export function BarraDeCompartir({ c, cotizacionId }: DelSelector) {
  return (
    <div className="flex min-h-11 min-w-0 items-center justify-between gap-2 md:min-h-9">
      <div className="flex min-w-0 flex-1">
        <Selector c={c} cotizacionId={cotizacionId} />
      </div>
      <div className="flex shrink-0 gap-1">
        <InterruptorDeVista
          vista={c.vistaLista ? c.vista : null}
          alElegir={c.elegirVista}
          sinPdf={c.sinCotizacion}
        />
        <MenuDeLaVistaPorDefecto
          porDefecto={c.vistaPorDefecto}
          alElegir={(opcion) => {
            void c.elegirVistaPorDefecto(opcion)
          }}
        />
      </div>
    </div>
  )
}
