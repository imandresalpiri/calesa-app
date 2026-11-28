'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Una plantilla de arte ya dibujada en el navegador: sus páginas (una en la imagen; las del PDF en su vista previa), cada una con la URL del
// blob para mostrarla y el PNG para copiarla o compartirla; o el fallo (no se dibujó o pasaron los 10 s).
export type Dibujo =
  { estado: 'listo'; paginas: { url: string; png: Blob }[] } | { estado: 'error' }

const lecturaDe = (clave: string) => clave.slice(clave.lastIndexOf(':') + 1)

const urlsDe = (dibujo: Dibujo | undefined) =>
  dibujo?.estado === 'listo' ? dibujo.paginas.map((p) => p.url) : []

// Los dibujos de una apertura, por clave (`claveDelDibujo()`), en memoria mientras vive el panel: volver a una plantilla de arte o a una vista
// no la dibuja de nuevo. Lo dibujado con una lectura anterior (antes de «Actualizar datos del vehículo») ya no se muestra: al llegar uno de la
// nueva, se suelta. Las demás URL, al cerrar.
export function useDibujosDelArte() {
  const [dibujos, setDibujos] = useState<ReadonlyMap<string, Dibujo>>(() => new Map())
  const vivos = useRef<Map<string, Dibujo>>(new Map())
  useEffect(() => {
    const deEstaApertura = vivos.current
    return () => {
      for (const dibujo of deEstaApertura.values()) urlsDe(dibujo).forEach(URL.revokeObjectURL)
      deEstaApertura.clear()
    }
  }, [])

  const guardar = useCallback((clave: string, pngs: readonly Blob[] | null) => {
    const dibujo: Dibujo =
      pngs === null
        ? { estado: 'error' }
        : {
            estado: 'listo',
            paginas: pngs.map((png) => ({ url: URL.createObjectURL(png), png })),
          }
    const lectura = lecturaDe(clave)
    for (const [otra, viejo] of vivos.current) {
      if (otra === clave || lecturaDe(otra) !== lectura) {
        urlsDe(viejo).forEach(URL.revokeObjectURL)
        vivos.current.delete(otra)
      }
    }
    vivos.current.set(clave, dibujo)
    setDibujos(new Map(vivos.current))
  }, [])

  // «Reintentar»: se olvida el fallo y se vuelve a dibujar.
  const olvidar = useCallback((clave: string) => {
    urlsDe(vivos.current.get(clave)).forEach(URL.revokeObjectURL)
    vivos.current.delete(clave)
    setDibujos(new Map(vivos.current))
  }, [])

  return { dibujos, guardar, olvidar }
}

export const claveDelDibujo = (
  plantillaId: string,
  { sinMoneda, lectura }: { sinMoneda: boolean; lectura: number },
) => `${plantillaId}:${sinMoneda ? 'sin' : 'con'}:${String(lectura)}`
