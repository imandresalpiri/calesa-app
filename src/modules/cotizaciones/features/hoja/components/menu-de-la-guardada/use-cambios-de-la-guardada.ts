'use client'

import { useContext, useLayoutEffect } from 'react'
import { ContextoDeAnunciarCambios, ContextoDeLosCambios } from './contexto'

// La hoja dice si tiene cambios sin guardar mientras está montada (al irse, ya no los hay). En el commit, como los aportes al «⋯»: lo que se abre tras hidratar ya lo sabe.
export function useAnunciarCambios(hayCambios: boolean): void {
  const anunciar = useContext(ContextoDeAnunciarCambios)
  useLayoutEffect(() => {
    if (anunciar === null) {
      return
    }
    anunciar(hayCambios)
    return () => {
      anunciar(false)
    }
  }, [anunciar, hayCambios])
}

// Si la hoja de la guardada tiene cambios sin guardar; fuera de una guardada, no.
export const useHayCambiosEnLaGuardada = (): boolean => useContext(ContextoDeLosCambios)
