'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGuardarElUltimo } from '@/shared/ui/use-guardar-el-ultimo'
import { ContextoDelNombreDeSaludo } from '../hooks/use-nombre-de-saludo'

// Lo que se espera sin teclear antes de guardar: un pedido por pausa, no uno por letra.
const ESPERA_ANTES_DE_GUARDAR_EL_SALUDO = 500

type Props = {
  // Lo que dejó la persona, leído en el servidor. null = sin elegir.
  inicial: string | null
  // Guarda la preferencia; verdadero si quedó guardada.
  alGuardar: (nombre: string | null) => Promise<boolean>
  children: ReactNode
}

// El nombre de saludo de la persona (`saludo.nombre`): lo escribe la tarjeta de `/perfil` y lo muestra la barra, que están en lugares
// distintos del marco. La espera vive acá: salir de `/perfil` no pierde lo escrito; recargar o cerrar con algo sin guardar, pregunta.
export function ProveedorDelSaludo({ inicial, alGuardar, children }: Props) {
  const [elegido, setElegido] = useState(inicial)
  const { guardar, sinGuardar } = useGuardarElUltimo(alGuardar)
  const [esperando, setEsperando] = useState(false)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(
    () => () => {
      clearTimeout(espera.current)
    },
    [],
  )

  const elegir = useCallback(
    (nombre: string | null) => {
      setElegido(nombre)
      clearTimeout(espera.current)
      setEsperando(true)
      espera.current = setTimeout(() => {
        setEsperando(false)
        guardar(nombre)
      }, ESPERA_ANTES_DE_GUARDAR_EL_SALUDO)
    },
    [guardar],
  )

  const porGuardar = esperando || sinGuardar
  useEffect(() => {
    if (!porGuardar) {
      return
    }
    const preguntar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault()
    }
    window.addEventListener('beforeunload', preguntar)
    return () => {
      window.removeEventListener('beforeunload', preguntar)
    }
  }, [porGuardar])

  const valor = useMemo(() => ({ elegido, elegir }), [elegido, elegir])
  return <ContextoDelNombreDeSaludo value={valor}>{children}</ContextoDelNombreDeSaludo>
}
