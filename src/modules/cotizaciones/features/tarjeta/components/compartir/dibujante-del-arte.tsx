'use client'

import { useEffect, useRef } from 'react'
import {
  ArteDibujadoDiferido,
  PaginasDibujadasDiferidas,
  type PaginaDibujada,
} from '@/modules/artes/client'
import type { PedidoDeDibujo } from '../../hooks/use-arte-elegido'

// Lo que se espera a una página antes de darla por fallida (el navegador del celular puede tardar con las fuentes y las fotos).
export const ESPERA_POR_PAGINA_MS = 10_000

type Props = {
  pedidos: readonly PedidoDeDibujo[]
  alDibujar: (clave: string, pngs: readonly Blob[] | null) => void
}

const pngsDe = (paginas: readonly PaginaDibujada[]) => paginas.map((p) => p.blob)

// Dibuja fuera de la vista, con el motor del editor de artes (diferido), la primera plantilla de arte que falta: un solo `Stage` a la vez (la
// memoria del celular). Avisa con los PNG de sus páginas o, si falla o pasan los 10 s por página, con `null`. No dibuja nada en el panel.
export function DibujanteDelArte({ pedidos, alDibujar }: Props) {
  const [pedido] = pedidos
  const aviso = useRef(alDibujar)
  useEffect(() => {
    aviso.current = alDibujar
  })
  const clave = pedido?.clave ?? null
  const paginas = pedido?.tipo === 'pdf' ? pedido.documento.paginas.length : 1

  useEffect(() => {
    if (clave === null) return
    const reloj = setTimeout(() => {
      aviso.current(clave, null)
    }, ESPERA_POR_PAGINA_MS * paginas)
    return () => {
      clearTimeout(reloj)
    }
  }, [clave, paginas])

  if (pedido === undefined) return null
  const comun = {
    medidas: pedido.medidas,
    tipo: pedido.tipo,
    valores: pedido.con.valores,
    para: pedido.con.para,
    alFallar: () => {
      alDibujar(pedido.clave, null)
    },
  }
  const [primera] = pedido.documento.paginas
  if (pedido.tipo === 'imagen' && primera !== undefined) {
    return (
      <ArteDibujadoDiferido
        key={pedido.clave}
        {...comun}
        pagina={primera}
        alListo={(dibujada) => {
          alDibujar(pedido.clave, [dibujada.blob])
        }}
      />
    )
  }
  return (
    <PaginasDibujadasDiferidas
      key={pedido.clave}
      {...comun}
      documento={pedido.documento}
      alListo={(hechas) => {
        alDibujar(pedido.clave, pngsDe(hechas))
      }}
    />
  )
}
