'use client'

import type Konva from 'konva'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Stage } from 'react-konva'
import { capasConDatos, type ParaResolver } from '../../../../entities/datos/capas-con-datos'
import type { ValoresDelArte } from '../../../../entities/datos/valores-del-arte'
import type { PaginaDeArte } from '../../../../entities/documento'
import type { Medidas, TipoDeArte } from '../../../../entities/formatos'
import { useExportar } from '../../hooks/use-exportar'
import { useFuentesListas } from '../../hooks/use-fuentes-listas'
import { useImagenesListas } from '../../hooks/use-imagenes-listas'
import { CapaDeContenido } from './capa-de-contenido'

// Una página de una plantilla de arte ya dibujada: el PNG y cuántas imágenes no cargaron (salió sin ellas).
export type PaginaDibujada = { blob: Blob; faltan: number }

export type PropsDelArteDibujado = {
  pagina: PaginaDeArte
  medidas: Medidas
  tipo: TipoDeArte
  // Los datos con que se llena (`valoresDelArte()`) y con qué se resuelven las capas (los logos, los datos, `sinMoneda` y el catálogo).
  valores: ValoresDelArte
  para: ParaResolver
  alListo: (dibujada: PaginaDibujada) => void
  alFallar: () => void
}

const NO_MIDE = () => {}

// Dos cuadros: lo que cambió al llegar las fuentes y las imágenes (un estado de React) ya está en los nodos de Konva.
function dosCuadros(): Promise<void> {
  return new Promise((listo) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        listo()
      })
    })
  })
}

// Una página de una plantilla de arte dibujada fuera del editor («Compartir la cotización»): un `Stage` del tamaño del documento, a escala 1 y
// fuera de la vista (`aria-hidden`, sin escuchar el puntero), con la misma `CapaDeContenido` que el lienzo. Al montarse espera las fuentes y
// las imágenes (hasta `ESPERA_DE_LAS_IMAGENES_MS`), lo exporta a PNG con `useExportar` (Safari no codifica WebP) y avisa una sola vez. Sin
// interfaz: quien lo monta muestra el PNG.
export function ArteDibujado({
  pagina,
  medidas,
  tipo,
  valores,
  para,
  alListo,
  alFallar,
}: PropsDelArteDibujado) {
  const [stage, setStage] = useState<Konva.Stage | null>(null)
  const conDatos = useMemo(() => capasConDatos(pagina, valores, para), [pagina, valores, para])
  const paginas = useMemo(() => [pagina], [pagina])
  const fuentes = useFuentesListas(paginas, tipo)
  const imagenesListas = useImagenesListas(pagina, conDatos)
  const { esperar: esperarLasFuentes } = fuentes
  const esperar = useCallback(async () => {
    await esperarLasFuentes()
    const faltan = await imagenesListas()
    await dosCuadros()
    return faltan
  }, [esperarLasFuentes, imagenesListas])
  const imagen = useExportar({ stage, medidas, esperar })
  const avisos = useRef({ alListo, alFallar })
  useEffect(() => {
    avisos.current = { alListo, alFallar }
  })

  useEffect(() => {
    if (!stage) {
      return
    }
    let vigente = true
    void imagen({ pixelRatio: 1, tipo: 'image/png' })
      .catch(() => null)
      .then((hecha) => {
        if (!vigente) return
        if (hecha) avisos.current.alListo(hecha)
        else avisos.current.alFallar()
      })
    return () => {
      vigente = false
    }
  }, [stage, imagen])

  return (
    <div aria-hidden className="pointer-events-none fixed top-0 -left-[200vw] overflow-hidden">
      <Stage ref={setStage} width={medidas.ancho} height={medidas.alto} listening={false}>
        <CapaDeContenido
          pagina={pagina}
          medidas={medidas}
          tipo={tipo}
          conDatos={conDatos}
          escucha={false}
          soloLectura
          editando={null}
          fuentes={fuentes}
          escala={1}
          alMedirTexto={NO_MIDE}
        />
      </Stage>
    </div>
  )
}
