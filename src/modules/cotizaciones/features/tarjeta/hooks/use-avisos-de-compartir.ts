'use client'

import { useMemo, useState } from 'react'
import {
  avisoALaVista,
  avisosDeCompartir,
  type ClaveDelAviso,
} from '../../../entities/tarjeta/compartir/avisos-de-compartir'
import type { DatosParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'

type Entrada = {
  leidos: DatosParaCompartir | null
  // Lo que le falta a la plantilla de arte a la vista.
  faltan: readonly string[]
  sinCotizacion: boolean
}

// Los avisos de una apertura de «Compartir la cotización» (`avisosDeCompartir()`), de a uno: «Compartir igual» descarta el que se ve y pasa al
// siguiente (no vuelve en esta apertura). Tras «Actualizar datos del vehículo» (el ícono junto al botón: `alActualizar()`), la subasta que sigue
// cerrada se dice «Consultada…».
export function useAvisosDeCompartir({ leidos, faltan, sinCotizacion }: Entrada) {
  const [descartados, setDescartados] = useState<ReadonlySet<ClaveDelAviso>>(new Set())
  const [consultada, setConsultada] = useState(false)
  const avisos = useMemo(() => {
    if (leidos === null) return []
    return avisosDeCompartir({
      situacion: leidos.situacion,
      faltan,
      zonaDelCierre: leidos.vehiculo?.zonaDelPatio ?? leidos.zonaDeLaEmpresa,
      zona: leidos.zonaDeLaEmpresa,
      consultada,
      sinCotizacion,
    })
  }, [leidos, faltan, consultada, sinCotizacion])
  return {
    aviso: avisoALaVista(avisos, descartados),
    descartar: (clave: ClaveDelAviso) => {
      setDescartados((antes) => new Set(antes).add(clave))
    },
    alActualizar: () => {
      setConsultada(true)
    },
  }
}
