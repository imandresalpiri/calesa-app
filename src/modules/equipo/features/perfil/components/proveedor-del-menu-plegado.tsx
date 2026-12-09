'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { cookieDelMenuPlegado } from '@/shared/lib/menu-plegado'
import { ContextoDelMenuPlegado, type MenuPlegado } from '../hooks/use-menu-plegado'
import { useGuardarElUltimo } from '@/shared/ui/use-guardar-el-ultimo'

type Props = {
  // Lo que dejó la persona (leído en el servidor: la barra se dibuja ya como la dejó). null = nunca eligió: desplegado.
  inicial: boolean | null
  // Guarda la preferencia; verdadero si quedó guardada.
  alGuardar: (plegado: boolean) => Promise<boolean>
  children: ReactNode
}

// Pliega y despliega el menú lateral al instante y guarda cada cambio (`useGuardarElUltimo`: un solo guardado en vuelo y, sin conexión, el último valor se guarda al volver la red).
export function ProveedorDelMenuPlegado({ inicial, alGuardar, children }: Props) {
  const [plegado, setPlegado] = useState(inicial === true)
  const { guardar } = useGuardarElUltimo(alGuardar)

  // La copia para la cáscara de carga: la del servidor manda, también en un dispositivo nuevo.
  useEffect(() => {
    document.cookie = cookieDelMenuPlegado(plegado)
  }, [plegado])

  const alternar = useCallback(() => {
    setPlegado(!plegado)
    guardar(!plegado)
  }, [plegado, guardar])

  const valor = useMemo<MenuPlegado>(() => ({ plegado, alternar }), [plegado, alternar])
  return <ContextoDelMenuPlegado value={valor}>{children}</ContextoDelMenuPlegado>
}
