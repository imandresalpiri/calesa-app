'use client'

import { useState } from 'react'
import { Drawer } from '@/shared/ui/drawer'
import { useApertura } from '@/shared/ui/use-apertura'
import { useConsultaDeMedios } from '@/shared/ui/use-consulta-de-medios'
import { formatoDeCelda, monedaDeFormato, type ContextoDeHoja } from '../../../../entities/binding'
import type { CeldaDeHoja, SeccionDeHoja } from '../../../../entities/hoja'
import type { DeDondeCalcula } from '../../../../entities/pedido-de-recalculo'
import {
  bloquesDeLaAyuda,
  celdaConAyuda,
  tituloDeLaAyuda,
} from '../../../../entities/presentacion-de-la-hoja'
import {
  destinoDeLaAyuda,
  motivoSinLlenar,
  sigueConElValor,
  type DestinoDeLaAyuda,
} from '../../../../entities/destino-de-la-ayuda'
import type { AyudaDeLaHoja } from '../../hooks/use-ayuda-de-la-hoja'
import { botonDeAyuda, botonDelValor } from '../boton-de-ayuda'
import { BloqueDeEnlaces } from './bloque-de-enlaces'
import { BloqueDeTabla } from './bloque-de-tabla'
import { BloqueDeTexto, BloqueDeTitulo } from './bloque-de-texto'
import {
  useAplicarDesdeLaAyuda,
  type CifraUsada,
  type DondeSeUso,
} from './use-aplicar-desde-la-ayuda'

type Props = {
  // Las secciones donde se busca la celda que nombra la URL: la ayuda de una celda del modal se abre dentro del modal, la de la hoja en la hoja.
  secciones: readonly SeccionDeHoja[]
  contexto: ContextoDeHoja
  ayuda: AyudaDeLaHoja
}

// Desde este ancho el panel va al costado; por debajo, desde abajo (85 dvh).
const AL_COSTADO = '(min-width: 768px)'

type PropsDeLosBloques = {
  celda: CeldaDeHoja
  lectura: DeDondeCalcula
  contexto: ContextoDeHoja
  alElegir: ((destino: DestinoDeLaAyuda, valor: number, donde: DondeSeUso) => void) | undefined
  usada: CifraUsada | null
}

// Los bloques en su orden (sin el primer título, que es el del panel). Cada tabla lee la suya a la vez que las demás; si la celda es dinero, sus cifras pasan por `<Monto>`.
function BloquesDeLaAyuda({ celda, lectura, contexto, alElegir, usada }: PropsDeLosBloques) {
  // Toda cifra de una tabla llena la celda dueña de la ayuda (la que no tiene otra configurada); si no se puede tipear, el `title` de la cifra dice por qué.
  const propia = alElegir ? destinoDeLaAyuda(contexto, celda.nodo) : null
  const motivo = propia ? null : motivoSinLlenar(contexto, celda.nodo, alElegir !== undefined)
  const dinero =
    formatoDeCelda(celda.formato) === 'monto' ? { moneda: monedaDeFormato(celda.formato) } : null
  return (
    <div className="grid min-w-0 gap-5">
      {bloquesDeLaAyuda(celda).map((bloque, i) => {
        // Los bloques no tienen id ni cambian con el panel abierto: la posición los distingue. Una tabla del Live lleva otra (se lee de otro modo: no se mezcla con lo recordado).
        const clave = `${String(i)}:${bloque.tipo}${bloque.tipo === 'tabla' && bloque.indiceEnElLive !== null ? ':live' : ''}`
        switch (bloque.tipo) {
          case 'titulo':
            return <BloqueDeTitulo key={clave} texto={bloque.texto} />
          case 'texto':
            return <BloqueDeTexto key={clave} texto={bloque.texto} />
          case 'enlaces':
            return <BloqueDeEnlaces key={clave} enlaces={bloque.enlaces} />
          case 'tabla':
            return (
              <BloqueDeTabla
                key={clave}
                bloque={bloque}
                nodo={celda.nodo}
                lectura={lectura}
                dinero={dinero}
                contexto={contexto}
                rotulo={celda.etiqueta}
                alElegir={alElegir}
                propia={propia}
                motivo={motivo}
                clave={clave}
                usada={usada?.bloque === clave ? usada : null}
              />
            )
        }
      })}
    </div>
  )
}

// El foco al cerrar: el lado que se acaba de llenar desde una tabla o, si no, el botón de ayuda de su celda (también si se abrió por la URL).
function focoAlCerrar(celda: CeldaDeHoja, llenado: DestinoDeLaAyuda | null) {
  return (llenado && botonDelValor(llenado.celda, llenado.lado)) ?? botonDeAyuda(celda)
}

// La ayuda de una celda (docs/GLOSARIO.md › «Ayuda (de una celda)»): un panel con sus bloques, con su URL; toda cifra de sus tablas es un botón que la escribe en la celda (la
// que una columna configura, si se tipea). Si la URL nombra una celda que estas secciones no dibujan o que no tiene ayuda, no abre nada. Cada apertura vuelve a montar el cuerpo
// (`key`): una tabla que la memoria ya olvidó se lee otra vez.
export function AyudaEnBloques({ secciones, contexto, ayuda }: Props) {
  const celda = celdaConAyuda(secciones, ayuda.nodo, contexto)
  // La celda se recuerda mientras el panel se va: sin ella se vaciaría a media animación.
  const [ultima, setUltima] = useState<CeldaDeHoja | null>(null)
  if (celda !== null && celda !== ultima) {
    setUltima(celda)
  }
  const apertura = useApertura(celda !== null)
  const alCostado = useConsultaDeMedios(AL_COSTADO)
  const { alElegir, usada, llenado } = useAplicarDesdeLaAyuda(ayuda, apertura)
  const mostrada = celda ?? ultima
  if (mostrada === null) {
    return null
  }
  return (
    <Drawer
      abierto={celda !== null}
      alCerrar={ayuda.cerrar}
      titulo={tituloDeLaAyuda(mostrada)}
      lado={alCostado ? 'right' : 'bottom'}
      ancho="amplio"
      focoAlCerrar={() => focoAlCerrar(mostrada, llenado)}
    >
      <BloquesDeLaAyuda
        key={`${String(apertura)}:${mostrada.nodo}`}
        celda={mostrada}
        lectura={ayuda.lectura}
        contexto={contexto}
        alElegir={alElegir}
        usada={usada && sigueConElValor(contexto, usada.nodo, usada.valor) ? usada : null}
      />
    </Drawer>
  )
}
