'use client'

import { useContext } from 'react'
import { itemSeDibuja, type ContextoDeHoja } from '../../../entities/binding'
import {
  nodoDelItemDeHoja,
  type ItemDeHoja as Item,
  type SeccionDeHoja as Seccion,
} from '../../../entities/hoja'
import { soloConElVehiculo } from '../../../entities/lugar-del-vehiculo'
import {
  filaDibujada,
  piezasEnSuOrden,
  repartoDibujado,
  rejillaDeLosItems,
} from '../../../entities/posiciones-de-la-hoja'
import type { Corte } from '../../../entities/rejilla-de-la-hoja'
import type { AccionesDeHoja } from '../hooks/use-hoja'
import { estiloDeLaRejillaDeCeldas, estiloDeLaSeccion } from './clases-de-la-posicion'
import {
  claseDeLaRejillaDeCeldas,
  claseDeLaSeccionEnLaRejilla,
  claseDelMarcoDeLaSeccion,
  claseDelTitulo,
  SOLO_FUERA_DE_LA_VISTA_APILADA,
} from './clases-de-la-rejilla'
import { ItemDeHoja } from './item-de-hoja'
import { ContextoDelPar } from './par/contexto-del-par'

type Props = {
  seccion: Seccion
  contexto: ContextoDeHoja
  acciones: AccionesDeHoja
  // Sólo en la rejilla de las secciones de la hoja lleva sus columnas y filas: en el modal «Avanzado» (un `grid` sin pistas) un `col-span-12` crearía 11 de más.
  enLaRejilla?: boolean
  // Sin borde, fondo ni relleno: las secciones del modal «Avanzado».
  sinMarco?: boolean
  // Desde qué corte la rejilla de las secciones dibuja posiciones (`rejillaDeLasSecciones()`); sin él, la sección va en el flujo.
  corte?: Corte | 'siempre'
}

const suItem = (item: Item) => item
const unirClases = (a: string, b: string) => (b === '' ? a : `${a} ${b}`)

// Una sección de la hoja, con su título y sus ítems en orden de lectura (el DOM y el Tab siguen ese orden en todo ancho). Es su propio contenedor (`@container`):
// el ancho de sus celdas depende del ancho de la sección y no del de la pantalla, así el texto al 200 % colapsa solo a una columna. Con posiciones, desde el corte
// de su ítem más exigente cada uno va en su lugar y las filas vacías se respetan (`rejillaDeLosItems()`, con todos los ítems: lo que una condición apaga deja su
// fila en `auto`); con piezas arriba y abajo, en dos grupos de filas y en ese orden. Su aspecto (relleno, separación, densidad, letra,
// énfasis y tono) va en clases sobre los mismos nodos; con tono, `data-tono` lo pasa a sus celdas sin tono de grupo, a sus franjas y a sus chips. Si sólo trae la
// tarjeta del vehículo, en la vista apilada se esconde entera: la tarjeta va en el lugar suelto.
export function SeccionDeHoja({
  seccion,
  contexto,
  acciones,
  enLaRejilla = false,
  sinMarco = false,
  corte,
}: Props) {
  const enPar = useContext(ContextoDelPar) !== null
  const rejilla = rejillaDeLosItems(seccion, { enPar })
  const corteDeLasCeldas = rejilla?.corte
  const grupos = rejilla?.grupos ?? null
  const reparto = repartoDibujado(seccion, seccion.items, grupos)
  const marco = claseDelMarcoDeLaSeccion(seccion, { sinMarco, reparto })
  return (
    <section
      data-seccion={seccion.id}
      data-tono={seccion.tono}
      aria-label={seccion.titulo ?? undefined}
      className={unirClases(
        enLaRejilla ? `${claseDeLaSeccionEnLaRejilla(seccion, corte, reparto)} ${marco}` : marco,
        soloConElVehiculo(seccion) ? SOLO_FUERA_DE_LA_VISTA_APILADA : '',
      )}
      style={enLaRejilla ? estiloDeLaSeccion(seccion, corte) : undefined}
    >
      {seccion.titulo === null ? null : (
        <h2 className={claseDelTitulo(seccion)}>{seccion.titulo}</h2>
      )}
      {/* Bajo `@3xs` (16 rem) no hay huecos de columna: al 200 % suman 11 × 0,75 rem y no caben en la sección del modal (4-44 b). */}
      <div
        className={claseDeLaRejillaDeCeldas(seccion, corteDeLasCeldas, reparto)}
        style={estiloDeLaRejillaDeCeldas(rejilla?.filas)}
      >
        {piezasEnSuOrden(seccion.items, seccion, grupos, suItem)
          .filter((item) => itemSeDibuja(item, contexto))
          .map((item, posicion) => (
            <ItemDeHoja
              key={`${item.tipo}:${nodoDelItemDeHoja(item) ?? ''}:${posicion}`}
              item={item}
              contexto={contexto}
              acciones={acciones}
              corte={corteDeLasCeldas}
              fila={filaDibujada(item, seccion, grupos)}
            />
          ))}
      </div>
    </section>
  )
}
