'use client'

import { useEffect, useRef, useState } from 'react'
import type { ParaResolver } from '../../../../entities/datos/capas-con-datos'
import type { ValoresDelArte } from '../../../../entities/datos/valores-del-arte'
import type { DocumentoDeArte } from '../../../../entities/documento'
import type { Medidas, TipoDeArte } from '../../../../entities/formatos'
import { ArteDibujado, type PaginaDibujada } from './arte-dibujado'

export type PropsDePaginasDibujadas = {
  documento: DocumentoDeArte
  medidas: Medidas
  tipo: TipoDeArte
  valores: ValoresDelArte
  para: ParaResolver
  // Todas las páginas, en su orden.
  alListo: (paginas: PaginaDibujada[]) => void
  alFallar: () => void
}

// Las páginas de una plantilla de arte de PDF dibujadas una por una (un solo `Stage` a la vez: la memoria del celular), cada una con
// `ArteDibujado`. Al terminar la última avisa con todas; si una falla, avisa el fallo y no sigue. La vista previa del PDF de «Compartir la
// cotización»: el mismo dibujo que el PDF (`e2e/artes-pdf-contra-el-lienzo.spec.ts`).
export function PaginasDibujadas({
  documento,
  medidas,
  tipo,
  valores,
  para,
  alListo,
  alFallar,
}: PropsDePaginasDibujadas) {
  const [hechas, setHechas] = useState<PaginaDibujada[]>([])
  const [fallo, setFallo] = useState(false)
  const avisos = useRef({ alListo, alFallar })
  useEffect(() => {
    avisos.current = { alListo, alFallar }
  })
  const total = documento.paginas.length

  useEffect(() => {
    if (fallo) avisos.current.alFallar()
    else if (total > 0 && hechas.length === total) avisos.current.alListo(hechas)
  }, [hechas, total, fallo])

  const pagina = documento.paginas[hechas.length]
  if (fallo || !pagina) {
    return null
  }
  return (
    <ArteDibujado
      key={pagina.id}
      pagina={pagina}
      medidas={medidas}
      tipo={tipo}
      valores={valores}
      para={para}
      alListo={(dibujada) => {
        setHechas((antes) => [...antes, dibujada])
      }}
      alFallar={() => {
        setFallo(true)
      }}
    />
  )
}
