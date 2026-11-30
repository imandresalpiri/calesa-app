'use client'

import { useMemo } from 'react'
import {
  capasConDatos,
  type ArteParaCompartir,
  type DocumentoDeArte,
  type Medidas,
  type PlantillaParaCompartir,
  type TipoDeArte,
} from '@/modules/artes/client'
import type { FuenteDeCompartir } from '../../../entities/tarjeta/compartir/fuente'
import type { EstadoDeLaParte } from '../../../entities/tarjeta/compartir/motivos-del-boton'
import { conQueSeLlena, type ArteParaDibujar, type ConQueSeLlena } from './use-arte-para-dibujar'
import { claveDelDibujo, type Dibujo, type useDibujosDelArte } from './use-dibujos-del-arte'
import { useDocumentoDelArte } from './use-documento-del-arte'

// Lo que se ve en el área de la imagen o del PDF: leyendo (el esqueleto), las páginas dibujadas (una en la imagen) o el fallo con
// «Reintentar». `moneda` marca la variante para el CSS del Modo Live (`data-imagen-moneda`).
export type Lamina =
  | { estado: 'leyendo' }
  | {
      estado: 'listo'
      paginas: readonly string[]
      // Sin `moneda` (las fotos del collage), se ve igual con el Modo Live y sin él.
      moneda?: 'con' | 'sin'
      medidas: Medidas | null
    }
  | { estado: 'error'; reintentar: () => void }

// Una plantilla de arte por dibujar fuera de la vista (`DibujanteDelArte`), una a la vez.
export type PedidoDeDibujo = {
  clave: string
  tipo: TipoDeArte
  documento: DocumentoDeArte
  medidas: Medidas
  con: ConQueSeLlena
}

type Dibujos = ReturnType<typeof useDibujosDelArte>

export const LEYENDO: Lamina = { estado: 'leyendo' }

const estadoDel = (dibujo: Dibujo | undefined): EstadoDeLaParte =>
  dibujo === undefined ? 'leyendo' : dibujo.estado

function laminaDel(
  dibujo: Dibujo | undefined,
  { moneda, medidas }: { moneda: 'con' | 'sin'; medidas: Medidas },
  reintentar: () => void,
): Lamina {
  if (dibujo === undefined) return LEYENDO
  if (dibujo.estado === 'error') return { estado: 'error', reintentar }
  return { estado: 'listo', paginas: dibujo.paginas.map((p) => p.url), moneda, medidas }
}

export type ArteElegido = {
  lamina: Lamina
  // El PNG que se copia y se comparte (sólo la imagen), ya en memoria.
  png: Blob | null
  estado: EstadoDeLaParte
  pedidos: PedidoDeDibujo[]
  noEncontrado: boolean
  // Lo que le falta a la plantilla con los datos de esta cotización («la foto 3», «el VIN»): el aviso de lo que falta.
  faltan: readonly string[]
}

const SIN_FALTAS: readonly string[] = []

const SIN_ELEGIR: ArteElegido = {
  lamina: LEYENDO,
  png: null,
  estado: 'leyendo',
  pedidos: [],
  noEncontrado: false,
  faltan: SIN_FALTAS,
}

// Lo que falta en todas las páginas, una vez cada cosa (con moneda: lo que se comparte).
function faltanEn(documento: DocumentoDeArte, con: ConQueSeLlena): readonly string[] {
  const nombres = new Map<string, string>()
  for (const pagina of documento.paginas) {
    for (const falta of capasConDatos(pagina, con.valores, con.para).faltan) {
      nombres.set(falta.clave, falta.nombre)
    }
  }
  return nombres.size === 0 ? SIN_FALTAS : [...nombres.values()]
}

type Opciones = {
  plantilla: PlantillaParaCompartir | null
  tipo: TipoDeArte
  live: boolean
  // La imagen se copia y se comparte (con moneda, aunque se vea sin ella); el PDF sólo se mira (se baja del servidor).
  conCopia: boolean
  lectura: number
}

type Entrada = Opciones & {
  plantilla: PlantillaParaCompartir
  documento: DocumentoDeArte
  dibujo: ArteParaDibujar
  dibujos: Dibujos
}

// Con el documento en mano: qué dibujos hacen falta, cuáles faltan y qué se ve.
function deLosDibujos({
  plantilla,
  tipo,
  live,
  conCopia,
  lectura,
  documento,
  dibujo,
  dibujos,
}: Entrada): ArteElegido {
  const clave = (sinMoneda: boolean) => claveDelDibujo(plantilla.id, { sinMoneda, lectura })
  const necesarias = conCopia && live ? [false, true] : [conCopia ? false : live]
  const medidas = { ancho: plantilla.ancho, alto: plantilla.alto }
  const pedidos: PedidoDeDibujo[] = necesarias
    .filter((sinMoneda) => !dibujos.dibujos.has(clave(sinMoneda)))
    .map((sinMoneda) => ({
      clave: clave(sinMoneda),
      tipo,
      documento,
      medidas,
      con: conQueSeLlena(dibujo, sinMoneda),
    }))
  const olvidar = () => {
    for (const sinMoneda of necesarias) dibujos.olvidar(clave(sinMoneda))
  }
  const delCopiado = dibujos.dibujos.get(clave(false))
  const copiado = delCopiado?.estado === 'listo' ? (delCopiado.paginas[0]?.png ?? null) : null
  return {
    lamina: laminaDel(
      dibujos.dibujos.get(clave(live)),
      { moneda: live ? 'sin' : 'con', medidas },
      olvidar,
    ),
    png: conCopia ? copiado : null,
    estado: estadoDel(dibujos.dibujos.get(clave(conCopia ? false : live))),
    pedidos,
    noEncontrado: false,
    faltan: SIN_FALTAS,
  }
}

type DeLaApertura = {
  fuente: FuenteDeCompartir
  arte: ArteParaCompartir | null
  dibujo: ArteParaDibujar | null
  dibujos: Dibujos
}

// Una plantilla de arte elegida en una vista: su documento (el de la por defecto ya llegó; el de otra se pide al elegirla) y sus dibujos, con
// moneda para copiar y, con el Modo Live, sin ella para ver. `pedidos` son los que faltan dibujar; `noEncontrado`, que ya no se ve (404):
// quien elige vuelve a la tarjeta o al PDF de la cotización.
export function useArteElegido(
  { fuente, arte, dibujo, dibujos }: DeLaApertura,
  opciones: Opciones,
): ArteElegido {
  const { plantilla } = opciones
  const { pedido, reintentar } = useDocumentoDelArte(fuente, arte, {
    plantillaId: plantilla?.id ?? null,
    tipo: opciones.tipo,
  })
  const documento = pedido?.estado === 'listo' ? pedido.documento : null
  const faltan = useMemo(
    () => (documento === null || dibujo === null ? SIN_FALTAS : faltanEn(documento, dibujo.con)),
    [documento, dibujo],
  )
  if (plantilla === null || pedido === null || dibujo === null) return SIN_ELEGIR
  if (pedido.estado === 'leyendo') return SIN_ELEGIR
  if (pedido.estado === 'error') {
    return {
      ...SIN_ELEGIR,
      lamina: { estado: 'error', reintentar },
      estado: 'error',
      noEncontrado: pedido.noEncontrado,
    }
  }
  return {
    ...deLosDibujos({ ...opciones, plantilla, documento: pedido.documento, dibujo, dibujos }),
    faltan,
  }
}
