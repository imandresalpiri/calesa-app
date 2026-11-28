'use client'

import { useEffect, useRef, useState } from 'react'
import { avisarError } from '@/shared/ui/toasts'
import { pedirLaFoto } from '../../../areas/tarjeta/composicion-compartir.client'
import type { FotoParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'

// `numero`: su lugar en la grilla (el nombre del archivo y la etiqueta «Foto N»); `orden`: su lugar entre las marcadas (el del collage).
export type FotoBajada = { foto: FotoParaCompartir; numero: number; blob: Blob }

// Las fotos marcadas de «Compartir la cotización», en el orden en que se marcaron (el del collage): tocar una la marca o la desmarca y, al
// marcarla, se baja su completa (≤ 1.600 px) en segundo plano, porque el menú del sistema pide los archivos ya en memoria dentro del gesto. Una
// que no baja se desmarca y se avisa.
export function useFotosMarcadas(fotos: readonly FotoParaCompartir[]) {
  const [orden, setOrden] = useState<readonly string[]>([])
  const [bajadas, setBajadas] = useState<ReadonlyMap<string, Blob>>(() => new Map())
  const enVuelo = useRef(new Map<string, AbortController>())

  useEffect(() => {
    const pedidos = enVuelo.current
    return () => {
      for (const control of pedidos.values()) control.abort()
    }
  }, [])

  function bajar(foto: FotoParaCompartir, numero: number) {
    const control = new AbortController()
    enVuelo.current.set(foto.id, control)
    void pedirLaFoto(foto.completa, control.signal).then((resultado) => {
      // Sólo el suyo: desmarcar y volver a marcar deja otro pedido en vuelo para la misma foto.
      if (enVuelo.current.get(foto.id) === control) enVuelo.current.delete(foto.id)
      if (control.signal.aborted) return
      if (resultado.ok) {
        setBajadas((antes) => new Map(antes).set(foto.id, resultado.data))
        return
      }
      setOrden((antes) => antes.filter((id) => id !== foto.id))
      avisarError({ codigo: 'inesperado', mensaje: `No se pudo bajar la foto ${String(numero)}.` })
    })
  }

  function alternar(foto: FotoParaCompartir, numero: number) {
    if (orden.includes(foto.id)) {
      enVuelo.current.get(foto.id)?.abort()
      enVuelo.current.delete(foto.id)
      setOrden(orden.filter((id) => id !== foto.id))
      return
    }
    if (!bajadas.has(foto.id)) bajar(foto, numero)
    setOrden([...orden, foto.id])
  }

  const porId = new Map(fotos.map((foto, i) => [foto.id, { foto, numero: i + 1 }]))
  const vigentes = orden.filter((id) => porId.has(id))
  const listas: FotoBajada[] = []
  for (const id of vigentes) {
    const deLaGrilla = porId.get(id)
    const blob = bajadas.get(id)
    if (deLaGrilla !== undefined && blob !== undefined) listas.push({ ...deLaGrilla, blob })
  }
  return { orden: vigentes, alternar, cuantas: vigentes.length, listas }
}
