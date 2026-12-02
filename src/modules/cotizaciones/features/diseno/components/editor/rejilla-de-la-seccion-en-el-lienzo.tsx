'use client'

import type { RepartoDeLaSeccion } from '../../../../entities/aspecto-de-la-hoja'
import type {
  PiezaDelLienzo,
  SeccionDelLienzo,
} from '../../../../entities/diseno/lienzo-de-la-hoja'
import { piezasEnSuOrden } from '../../../../entities/posiciones-de-la-hoja'
import { estiloDeLaRejillaDeCeldas } from '../../../hoja/components/clases-de-la-posicion'
import { claseDeLaRejillaDeCeldas } from '../../../hoja/components/clases-de-la-rejilla'
import { idDeLaRejilla } from '../../hooks/ids-del-lienzo'
import type { ApoyoDelLienzo } from '../../hooks/use-apoyo-del-lienzo'
import { HuecoParaSumar } from './hueco-para-sumar'
import { MarcaEnLaRejilla } from '@/shared/ui/rejilla/marca-en-la-rejilla'
import { PiezaEnElLienzo } from './pieza-en-el-lienzo'

type Props = {
  seccion: SeccionDelLienzo
  reparto: RepartoDeLaSeccion
  // Los ids del arrastre de sus piezas, en su orden.
  ids: readonly string[]
  apoyo: ApoyoDelLienzo
  // Donde cae lo que se suelta en la sección (la sección lo une con lo suyo).
  setNodeRef: (el: HTMLElement | null) => void
}

const suItem = ({ pieza }: { pieza: PiezaDelLienzo }) => pieza.item

// La rejilla de las piezas de una sección del lienzo, con las filas que dibuja la hoja (y con dos grupos, en su orden): cada pieza en su lugar,
// la marca de lo que se arrastra encima y el «+» («Sumar una pieza aquí») en la fila siguiente a la última. Deja pasar el clic al fondo de la sección salvo en cada pieza y en el «+».
export function RejillaDeLaSeccionEnElLienzo({ seccion, reparto, ids, apoyo, setNodeRef }: Props) {
  const id = idDeLaRejilla(seccion.id)
  const corte = seccion.rejilla?.corte
  const grupos = seccion.rejilla?.grupos ?? null
  // El id es el de su lugar en el diseño: se une antes de ordenar (sólo con dos grupos: sin ellos, el orden del diseño).
  const enElDiseno = seccion.piezas.map((pieza, indice) => ({
    pieza,
    id: ids[indice] ?? `${seccion.id}:${String(indice)}`,
  }))
  const piezas = grupos === null ? enElDiseno : piezasEnSuOrden(enElDiseno, seccion, grupos, suItem)
  return (
    <div
      ref={setNodeRef}
      data-rejilla={id}
      data-rejilla-de-celdas=""
      style={estiloDeLaRejillaDeCeldas(seccion.rejilla?.filas)}
      className={`${claseDeLaRejillaDeCeldas(seccion, corte, reparto)} pointer-events-none relative [&>*]:pointer-events-auto`}
    >
      {piezas.map(({ pieza, id: idDeLaPieza }) => (
        <PiezaEnElLienzo
          key={idDeLaPieza}
          id={idDeLaPieza}
          pieza={pieza}
          seccion={seccion}
          apoyo={apoyo}
        />
      ))}
      <HuecoParaSumar
        fila={grupos?.filaDibujada(seccion.filaDelHueco, 'abajo') ?? seccion.filaDelHueco}
        corte={corte}
        ofertas={() => apoyo.ofertas(seccion.diseno)}
        ocupado={apoyo.ocupado}
        alSumar={(tipo, nodo) => {
          apoyo.sumar(seccion.id, null, tipo, nodo)
        }}
      />
      <MarcaEnLaRejilla marca={apoyo.marca} en={id} />
    </div>
  )
}
