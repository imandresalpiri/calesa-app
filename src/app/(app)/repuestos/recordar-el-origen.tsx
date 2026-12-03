'use client'

import { useEffect } from 'react'
import { CLAVE_DEL_ULTIMO_ORIGEN_DE_REPUESTOS, guardarPreferencia } from '@/modules/equipo/client'

// Guarda el «Último origen» de Repuestos (`repuestos.ultimo_origen`). Sin red, nada visible: la próxima vez que la persona elija esa pestaña se vuelve a intentar.
export function recordarElOrigen(clave: string): void {
  void guardarPreferencia({ clave: CLAVE_DEL_ULTIMO_ORIGEN_DE_REPUESTOS, valor: clave }).catch(
    () => undefined,
  )
}

// Cuando la persona eligió por URL una pestaña que no era ya la última: una escritura chica tras dibujar; el prefetch no la dispara (no monta componentes).
export function RecordarElOrigen({ clave }: { clave: string }) {
  useEffect(() => {
    recordarElOrigen(clave)
  }, [clave])
  return null
}
