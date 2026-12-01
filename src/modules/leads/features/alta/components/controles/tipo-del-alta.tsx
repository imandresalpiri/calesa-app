'use client'

import { Opciones } from '@/shared/ui/opciones'
import { CLAVE_DEL_ALTA, type ContextoDeAlta } from '../../../../entities/alta'

type Props = {
  tipos: ContextoDeAlta['tipos']
  valor: string
  alCambiar: (valor: string) => void
  error: string | undefined
  deshabilitado: boolean
  // La muestra del acomodo lleva el suyo: el del alta (`lead-tipo`) es el que enfoca el campo que abre activo.
  id?: string
}

// El tipo de lead en segmentos; los nombres salen de la base. Si lo elegido se desactivó mientras se escribía, no queda nada marcado y guardar
// pide elegir. Lo dibujan el alta y la muestra del acomodo.
export function TipoDelAlta({
  tipos,
  valor,
  alCambiar,
  error,
  deshabilitado,
  id = `lead-${CLAVE_DEL_ALTA.tipo}`,
}: Props) {
  return (
    <Opciones
      etiqueta="Tipo"
      id={id}
      opciones={tipos.map((t) => ({ valor: t.id, etiqueta: t.nombre }))}
      valor={tipos.some((t) => t.id === valor) ? valor : null}
      alCambiar={alCambiar}
      error={error}
      deshabilitado={deshabilitado}
    />
  )
}
