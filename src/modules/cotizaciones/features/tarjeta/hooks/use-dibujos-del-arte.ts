'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Una plantilla de arte ya dibujada en el navegador: sus páginas (una en la imagen; las del PDF en su vista previa), cada una con la URL del
// blob para mostrarla y el PNG para copiarla o compartirla; o el fallo (no se dibujó o pasaron los 10 s).
export type Dibujo =
  { estado: 'listo'; paginas: { url: string; png: Blob }[] } | { estado: 'error' }

// Los dibujos de una apertura, por clave (`claveDelDibujo()`), en memoria mientras vive el panel: volver a una plantilla de arte o a una vista
// no la dibuja de nuevo. Las URL se sueltan al cerrar.
export function useDibujosDelArte() {
  const [dibujos, setDibujos] = useState<ReadonlyMap<string, Dibujo>>(() => new Map())
  const urls = useRef<string[]>([])
  useEffect(() => {
    const deEstaApertura = urls.current
    return () => {
      for (const url of deEstaApertura) URL.revokeObjectURL(url)
    }
  }, [])

  const guardar = useCallback((clave: string, pngs: readonly Blob[] | null) => {
    const dibujo: Dibujo =
      pngs === null
        ? { estado: 'error' }
        : {
            estado: 'listo',
            paginas: pngs.map((png) => {
              const url = URL.createObjectURL(png)
              urls.current.push(url)
              return { url, png }
            }),
          }
    setDibujos((antes) => new Map(antes).set(clave, dibujo))
  }, [])

  // «Reintentar»: se olvida el fallo y se vuelve a dibujar.
  const olvidar = useCallback((clave: string) => {
    setDibujos((antes) => {
      const despues = new Map(antes)
      despues.delete(clave)
      return despues
    })
  }, [])

  return { dibujos, guardar, olvidar }
}

export const claveDelDibujo = (
  plantillaId: string,
  { sinMoneda, lectura }: { sinMoneda: boolean; lectura: number },
) => `${plantillaId}:${sinMoneda ? 'sin' : 'con'}:${String(lectura)}`
