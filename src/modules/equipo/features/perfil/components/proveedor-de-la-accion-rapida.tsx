'use client'

import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { ClaveDeNuevo } from '@/shared/lib/claves-de-nuevo'
import { ContextoDeLaAccionRapida, type AccionRapidaGuardada } from '../hooks/use-accion-rapida'
import { useGuardarElUltimo } from '@/shared/ui/use-guardar-el-ultimo'

type Props = {
  // Lo que dejó la persona (leído en el servidor: el botón se dibuja ya como lo dejó). null = nunca eligió.
  inicial: ClaveDeNuevo | null
  // Guarda la preferencia; verdadero si quedó guardada.
  alGuardar: (clave: ClaveDeNuevo) => Promise<boolean>
  children: ReactNode
}

// La acción rápida de la persona (`menu.accion_rapida`, docs/GLOSARIO.md › «Acción rápida»): cambia al instante en el botón del menú y en el modal, y se guarda
// como el menú plegado (`useGuardarElUltimo`). La comparten el botón de arriba del menú y el modal, que se montan en lugares distintos del marco.
export function ProveedorDeLaAccionRapida({ inicial, alGuardar, children }: Props) {
  const [guardada, setGuardada] = useState(inicial)
  const { guardar, sinGuardar } = useGuardarElUltimo(alGuardar)

  const elegir = useCallback(
    (clave: ClaveDeNuevo) => {
      setGuardada(clave)
      guardar(clave)
    },
    [guardar],
  )

  const valor = useMemo<AccionRapidaGuardada>(
    () => ({ guardada, elegir, sinGuardar }),
    [guardada, elegir, sinGuardar],
  )
  return <ContextoDeLaAccionRapida value={valor}>{children}</ContextoDeLaAccionRapida>
}
